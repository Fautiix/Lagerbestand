-- V56: Azubi-Bereich – Rollen Azubi/Ausbilder und Berichtsheft (Ausbildungsnachweis)
-- Nur additive Änderungen, bestehende Tabellen bleiben unverändert.

create table if not exists public.app_training_roles(
 user_id uuid primary key references auth.users(id) on delete cascade,
 is_azubi boolean not null default false,
 is_ausbilder boolean not null default false,
 training_start date,
 updated_at timestamptz not null default now(),
 check (not (is_azubi and is_ausbilder))
);
alter table public.app_training_roles enable row level security;

create or replace function public.app_is_trainer() returns boolean
 language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.app_training_roles t
  join public.app_user_profiles p on p.user_id=t.user_id
  where t.user_id=auth.uid() and t.is_ausbilder and p.is_active);
$$;

create or replace function public.app_is_azubi(p_user uuid default auth.uid()) returns boolean
 language sql stable security definer set search_path='' as $$
 select p_user is not null and exists(select 1 from public.app_training_roles t
  join public.app_user_profiles p on p.user_id=t.user_id
  where t.user_id=p_user and t.is_azubi and p.is_active);
$$;

drop policy if exists v56_training_read on public.app_training_roles;
create policy v56_training_read on public.app_training_roles for select to authenticated
 using (user_id=(select auth.uid()) or (select public.app_is_admin()) or (select public.app_is_trainer()));

create table if not exists public.app_azubi_reports(
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 week_start date not null check (extract(isodow from week_start)=1),
 data jsonb not null default '{}'::jsonb,
 status text not null default 'entwurf' check (status in ('entwurf','abgegeben','zurueck','unterschrieben')),
 azubi_signature text,
 submitted_at timestamptz,
 trainer_id uuid references auth.users(id),
 trainer_name text,
 trainer_signature text,
 trainer_note text,
 signed_at timestamptz,
 updated_at timestamptz not null default now(),
 unique(user_id, week_start)
);
alter table public.app_azubi_reports enable row level security;
create index if not exists app_azubi_reports_status_idx on public.app_azubi_reports(status);

drop policy if exists v56_azubi_read on public.app_azubi_reports;
create policy v56_azubi_read on public.app_azubi_reports for select to authenticated
 using (user_id=(select auth.uid()) or (select public.app_is_admin())
  or ((select public.app_is_trainer()) and status<>'entwurf'));
-- Schreiben nur über die Funktionen unten (keine Insert/Update/Delete-Policies).

-- Azubi: Entwurf speichern
create or replace function public.app_azubi_save(p_week date, p_data jsonb) returns json
 language plpgsql security definer set search_path='' as $$
declare r public.app_azubi_reports;
begin
 if not public.app_is_azubi(auth.uid()) then raise exception 'Nur Azubis haben ein Berichtsheft'; end if;
 if extract(isodow from p_week)<>1 then raise exception 'Ungültige Woche'; end if;
 if length(coalesce(p_data,'{}'::jsonb)::text)>200000 then raise exception 'Berichtsheft zu groß'; end if;
 select * into r from public.app_azubi_reports where user_id=auth.uid() and week_start=p_week;
 if found and r.status in ('abgegeben','unterschrieben') then raise exception 'Diese Woche ist bereits abgegeben'; end if;
 insert into public.app_azubi_reports(user_id,week_start,data) values(auth.uid(),p_week,coalesce(p_data,'{}'::jsonb))
 on conflict(user_id,week_start) do update set data=excluded.data, updated_at=now()
 returning * into r;
 return json_build_object('status',r.status,'updated_at',r.updated_at);
end $$;

-- Azubi: unterschreiben und abgeben
create or replace function public.app_azubi_submit(p_week date, p_data jsonb, p_signature text) returns json
 language plpgsql security definer set search_path='' as $$
declare r public.app_azubi_reports;
begin
 if not public.app_is_azubi(auth.uid()) then raise exception 'Nur Azubis haben ein Berichtsheft'; end if;
 if extract(isodow from p_week)<>1 then raise exception 'Ungültige Woche'; end if;
 if p_signature is null or p_signature not like 'data:image/png;base64,%' or length(p_signature)>400000 then raise exception 'Unterschrift fehlt'; end if;
 if length(coalesce(p_data,'{}'::jsonb)::text)>200000 then raise exception 'Berichtsheft zu groß'; end if;
 select * into r from public.app_azubi_reports where user_id=auth.uid() and week_start=p_week;
 if found and r.status in ('abgegeben','unterschrieben') then raise exception 'Diese Woche ist bereits abgegeben'; end if;
 insert into public.app_azubi_reports(user_id,week_start,data,status,azubi_signature,submitted_at)
  values(auth.uid(),p_week,coalesce(p_data,'{}'::jsonb),'abgegeben',p_signature,now())
 on conflict(user_id,week_start) do update set data=excluded.data,status='abgegeben',
  azubi_signature=excluded.azubi_signature,submitted_at=now(),updated_at=now()
 returning * into r;
 return json_build_object('status',r.status,'submitted_at',r.submitted_at);
end $$;

-- Ausbilder/Admin: unterschreiben oder zurückgeben
create or replace function public.app_azubi_review(p_user uuid, p_week date, p_action text, p_note text, p_signature text) returns json
 language plpgsql security definer set search_path='' as $$
declare r public.app_azubi_reports; v_name text;
begin
 if not (public.app_is_trainer() or public.app_is_admin(auth.uid())) then raise exception 'Nur Ausbilder dürfen Berichtshefte prüfen'; end if;
 select * into r from public.app_azubi_reports where user_id=p_user and week_start=p_week for update;
 if not found then raise exception 'Berichtsheft nicht gefunden'; end if;
 select name into v_name from public.app_user_profiles where user_id=auth.uid();
 if p_action='sign' then
  if r.status<>'abgegeben' then raise exception 'Nur abgegebene Berichtshefte können unterschrieben werden'; end if;
  if p_signature is null or p_signature not like 'data:image/png;base64,%' or length(p_signature)>400000 then raise exception 'Unterschrift fehlt'; end if;
  update public.app_azubi_reports set status='unterschrieben',trainer_id=auth.uid(),trainer_name=v_name,
   trainer_signature=p_signature,trainer_note=nullif(trim(coalesce(p_note,'')),''),signed_at=now(),updated_at=now()
   where id=r.id returning * into r;
 elsif p_action='return' then
  if r.status not in ('abgegeben','unterschrieben') then raise exception 'Dieses Berichtsheft ist nicht abgegeben'; end if;
  if nullif(trim(coalesce(p_note,'')),'') is null then raise exception 'Bitte einen Grund angeben'; end if;
  update public.app_azubi_reports set status='zurueck',trainer_id=auth.uid(),trainer_name=v_name,
   trainer_signature=null,signed_at=null,trainer_note=trim(p_note),updated_at=now()
   where id=r.id returning * into r;
 else raise exception 'Unbekannte Aktion'; end if;
 return json_build_object('status',r.status,'updated_at',r.updated_at);
end $$;

-- Ausbilder/Admin: Liste der Azubis mit Zählern
create or replace function public.app_azubi_list() returns table(user_id uuid, name text, personnel_number text, training_start date, offen int, zurueck int, unterschrieben int)
 language plpgsql stable security definer set search_path='' as $$
begin
 if not (public.app_is_trainer() or public.app_is_admin(auth.uid())) then raise exception 'Keine Berechtigung'; end if;
 return query select t.user_id, p.name, p.personnel_number, t.training_start,
  (select count(*)::int from public.app_azubi_reports a where a.user_id=t.user_id and a.status='abgegeben'),
  (select count(*)::int from public.app_azubi_reports a where a.user_id=t.user_id and a.status='zurueck'),
  (select count(*)::int from public.app_azubi_reports a where a.user_id=t.user_id and a.status='unterschrieben')
  from public.app_training_roles t join public.app_user_profiles p on p.user_id=t.user_id
  where t.is_azubi and p.is_active order by p.name;
end $$;

-- Admin: Rollen setzen
create or replace function public.app_admin_set_training(target_user uuid, p_azubi boolean, p_ausbilder boolean, p_start date) returns void
 language plpgsql security definer set search_path='' as $$
begin
 if not public.app_is_admin(auth.uid()) then raise exception 'Nur Administratoren können Ausbildungsrollen vergeben'; end if;
 if coalesce(p_azubi,false) and coalesce(p_ausbilder,false) then raise exception 'Azubi und Ausbilder gleichzeitig geht nicht'; end if;
 if not exists(select 1 from public.app_user_profiles where user_id=target_user) then raise exception 'Mitarbeiter nicht vorhanden'; end if;
 insert into public.app_training_roles(user_id,is_azubi,is_ausbilder,training_start,updated_at)
  values(target_user,coalesce(p_azubi,false),coalesce(p_ausbilder,false),case when p_azubi then p_start end,now())
 on conflict(user_id) do update set is_azubi=excluded.is_azubi,is_ausbilder=excluded.is_ausbilder,
  training_start=excluded.training_start,updated_at=now();
end $$;

revoke all on function public.app_is_trainer() from public, anon;
revoke all on function public.app_is_azubi(uuid) from public, anon;
revoke all on function public.app_azubi_save(date,jsonb) from public, anon;
revoke all on function public.app_azubi_submit(date,jsonb,text) from public, anon;
revoke all on function public.app_azubi_review(uuid,date,text,text,text) from public, anon;
revoke all on function public.app_azubi_list() from public, anon;
revoke all on function public.app_admin_set_training(uuid,boolean,boolean,date) from public, anon;
grant execute on function public.app_is_trainer(), public.app_is_azubi(uuid), public.app_azubi_save(date,jsonb),
 public.app_azubi_submit(date,jsonb,text), public.app_azubi_review(uuid,date,text,text,text),
 public.app_azubi_list(), public.app_admin_set_training(uuid,boolean,boolean,date) to authenticated;
revoke all on public.app_training_roles, public.app_azubi_reports from anon;
