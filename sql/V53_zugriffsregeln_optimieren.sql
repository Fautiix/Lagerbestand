-- V53: Zugriffsregeln (RLS) optimieren – gleiche Rechte, schneller und ohne doppelte Regeln.
-- Ausführen: Supabase → SQL Editor → Inhalt einfügen → Run.
-- Alles läuft in EINER Transaktion: Schlägt etwas fehl, bleibt alles wie vorher.
-- Danach Claude Bescheid geben – er vergleicht, ob jede Rolle noch genau dasselbe sieht.

begin;

do $$ declare t text; begin
 foreach t in array array['employees','materials','report_hour_templates','site_stock','sites','stock_movements','vehicles'] loop
  execute format('drop policy if exists %I on public.%I', case when t in ('vehicles','report_hour_templates') then 'v36_admin_write_'||t else 'v35_admin_write_'||t end, t);
  execute format('drop policy if exists %I on public.%I', 'v36_read_'||t, t);
  execute format('create policy v53_read on public.%I for select to authenticated using ((select public.app_has_access()) or (select public.app_is_admin()))', t);
  execute format('create policy v53_admin_ins on public.%I for insert to authenticated with check ((select public.app_is_admin()))', t);
  execute format('create policy v53_admin_upd on public.%I for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()))', t);
  execute format('create policy v53_admin_del on public.%I for delete to authenticated using ((select public.app_is_admin()))', t);
 end loop; end $$;

drop policy if exists v36_admin_write_report_full_templates on public.report_full_templates;
drop policy if exists v36_read_report_full_templates on public.report_full_templates;
create policy v53_read on public.report_full_templates for select to authenticated using ((active and (select public.app_has_access())) or (select public.app_is_admin()));
create policy v53_admin_ins on public.report_full_templates for insert to authenticated with check ((select public.app_is_admin()));
create policy v53_admin_upd on public.report_full_templates for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));
create policy v53_admin_del on public.report_full_templates for delete to authenticated using ((select public.app_is_admin()));

drop policy if exists v36_admin_write_timesheet_work_templates on public.timesheet_work_templates;
drop policy if exists v52_meister_write_timesheet_work_templates on public.timesheet_work_templates;
drop policy if exists v36_read_timesheet_work_templates on public.timesheet_work_templates;
create policy v53_read on public.timesheet_work_templates for select to authenticated using ((select public.app_has_access()) or (select public.app_is_admin()) or (select public.app_is_reviewer()));
create policy v53_write_ins on public.timesheet_work_templates for insert to authenticated with check ((select public.app_is_admin()) or (select public.app_is_reviewer()));
create policy v53_write_upd on public.timesheet_work_templates for update to authenticated using ((select public.app_is_admin()) or (select public.app_is_reviewer())) with check ((select public.app_is_admin()) or (select public.app_is_reviewer()));
create policy v53_write_del on public.timesheet_work_templates for delete to authenticated using ((select public.app_is_admin()) or (select public.app_is_reviewer()));

drop policy if exists app_profile_read on public.app_user_profiles;
drop policy if exists v30_profile_reviewer_read on public.app_user_profiles;
create policy v53_profile_read on public.app_user_profiles for select to authenticated using (user_id = (select auth.uid()) or (select public.app_is_admin()) or (select public.app_is_reviewer()));

drop policy if exists own_role_read on public.app_user_roles;
create policy own_role_read on public.app_user_roles for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists v34_own_preferences on public.app_workspace_preferences;
create policy v34_own_preferences on public.app_workspace_preferences for all to authenticated using (user_id = (select auth.uid()) and (select public.app_has_access())) with check (user_id = (select auth.uid()) and (select public.app_has_access()));

drop policy if exists timesheets_own_select on public.weekly_timesheets;
drop policy if exists v30_week_read on public.weekly_timesheets;
drop policy if exists timesheets_own_update on public.weekly_timesheets;
drop policy if exists v30_week_update on public.weekly_timesheets;
drop policy if exists timesheets_own_insert on public.weekly_timesheets;
create policy v53_week_read on public.weekly_timesheets for select to authenticated using (user_id = (select auth.uid()) or ((select public.app_is_reviewer()) and submitted_at is not null));
create policy v53_week_insert on public.weekly_timesheets for insert to authenticated with check (user_id = (select auth.uid()) and (select public.app_has_access()));
create policy v53_week_update on public.weekly_timesheets for update to authenticated using ((user_id = (select auth.uid()) and (select public.app_has_access())) or ((select public.app_is_reviewer()) and submitted_at is not null)) with check ((user_id = (select auth.uid()) and (select public.app_has_access())) or (select public.app_is_reviewer()));

drop policy if exists v30_report_insert on public.app_montage_reports;
drop policy if exists v30_report_read on public.app_montage_reports;
drop policy if exists v30_report_update on public.app_montage_reports;
create policy v30_report_insert on public.app_montage_reports for insert to authenticated with check (owner_user_id = (select auth.uid()) and (select public.app_has_access()));
create policy v30_report_read on public.app_montage_reports for select to authenticated using (owner_user_id = (select auth.uid()) or (select public.app_is_reviewer()));
create policy v30_report_update on public.app_montage_reports for update to authenticated using ((owner_user_id = (select auth.uid()) and (select public.app_has_access())) or (select public.app_is_reviewer())) with check ((owner_user_id = (select auth.uid()) and (select public.app_has_access())) or (select public.app_is_reviewer()));
drop policy if exists v30_audit_read on public.app_report_audit;
create policy v30_audit_read on public.app_report_audit for select to authenticated using (owner_user_id = (select auth.uid()) or (select public.app_is_reviewer()));

drop policy if exists app_notes_insert on public.work_notes;
create policy app_notes_insert on public.work_notes for insert to authenticated with check ((select public.app_has_access()) and author_user_id = (select auth.uid()));
drop policy if exists v50_reorders_insert on public.material_reorders;
create policy v50_reorders_insert on public.material_reorders for insert to authenticated with check ((select public.app_has_access()) and employee_user_id = (select auth.uid()) and status='offen' and ordered_at is null and ordered_by is null);
drop policy if exists v50_reorders_update on public.material_reorders;
create policy v50_reorders_update on public.material_reorders for update to authenticated using ((select public.app_is_reviewer()) or (select public.app_is_admin((select auth.uid())))) with check ((select public.app_is_reviewer()) or (select public.app_is_admin((select auth.uid()))));

commit;
