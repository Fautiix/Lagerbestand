/* V57: Erfolge / Items im WoW-Stil – TESTBEREICH, nur für Admins sichtbar.
   Keine eigenen Tabellen: alles wird aus vorhandenen Daten berechnet (Konto, Stundenzettel,
   Monteurberichte, Notizen). Ganz entfernen: die Zeile mit erfolge.js aus index.html löschen. */
(function () {
  'use strict';
  if (window.__mvErfolge) return;
  window.__mvErfolge = true;

  const RAR = {
    common: { name: 'Gewöhnlich', color: '#ffffff' },
    uncommon: { name: 'Selten', color: '#1eff00' },
    rare: { name: 'Rar', color: '#0070dd' },
    epic: { name: 'Episch', color: '#a335ee' },
    legendary: { name: 'Legendär', color: '#ff8000' }
  };
  const esc = x => (typeof escapeHtml === 'function' ? escapeHtml(String(x ?? '')) : String(x ?? ''));
  const admin = () => typeof isAdmin !== 'undefined' && !!isAdmin;
  const me = () => (typeof currentUserProfile !== 'undefined' ? currentUserProfile : null);
  const num = v => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const addDays = (w, n) => { const d = new Date(w + 'T12:00:00'); d.setDate(d.getDate() + n); return d; };
  const tmin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
  const date = d => d ? new Date(d).toLocaleDateString('de-DE') : '';
  let target = null, lastCtx = null;

  /* ---------- Items ---------- */
  // check(ctx) → { at: Datum|null, have, need }  (at = erhalten am)
  function streakAt(ctx, n) {
    const subs = ctx.sheets.filter(s => s.submitted_at).map(s => s.week_start).sort();
    let run = 0, best = 0, prev = null;
    for (const w of subs) {
      run = prev && iso(addDays(prev, 7)) === w ? run + 1 : 1; prev = w; best = Math.max(best, run);
      if (run >= n) return { at: ctx.sheets.find(s => s.week_start === w).submitted_at, have: n, need: n };
    }
    return { at: null, have: best, need: n };
  }
  function countAt(list, n, dateKey) {
    const s = [...list].sort((a, b) => String(a[dateKey]).localeCompare(String(b[dateKey])));
    return { at: s.length >= n ? s[n - 1][dateKey] : null, have: Math.min(s.length, n), need: n };
  }
  function dayFind(ctx, fn) {
    for (const s of ctx.sheets) (s.data?.days || []).forEach((d, i) => { if (!ctx._f && fn(d, i, s)) ctx._f = iso(addDays(s.week_start, i)); });
    const at = ctx._f || null; ctx._f = null; return { at, have: at ? 1 : 0, need: 1 };
  }
  const ITEMS = [
    { id: 'schluessel', icon: '🗝️', name: 'Schlüssel zum Lager', rarity: 'common', flavor: 'Jede große Reise beginnt mit dem ersten Login.', desc: 'Melde dich zum ersten Mal an.', check: c => ({ at: c.profile?.created_at || null, have: 1, need: 1 }) },
    { id: 'stempel', icon: '🕒', name: 'Stempelkarte des Neulings', rarity: 'common', flavor: 'Noch riecht sie nach frischer Tinte.', desc: 'Gib deinen ersten Stundenzettel ab.', check: c => countAt(c.sheets.filter(s => s.submitted_at), 1, 'submitted_at') },
    { id: 'blau', icon: '📄', name: 'Der Blaue Zettel', rarity: 'common', flavor: 'Blau ist die Farbe der Pflicht.', desc: 'Schreibe deinen ersten Monteurbericht.', check: c => countAt(c.reports, 1, 'created_at') },
    { id: 'notiz', icon: '📝', name: 'Kritzelblock', rarity: 'common', flavor: 'Wer schreibt, der bleibt.', desc: 'Schreibe deine erste Notiz.', check: c => countAt(c.notes, 1, 'created_at') },
    { id: 'puenktlich', icon: '⏰', name: 'Uhr der Pünktlichkeit', rarity: 'uncommon', flavor: 'Tickt nie zu spät.', desc: 'Gib einen Stundenzettel noch in derselben Woche (bis Sonntag) ab.', check: c => { const s = c.sheets.filter(x => x.submitted_at && new Date(x.submitted_at) <= addDays(x.week_start, 7)).sort((a, b) => a.submitted_at.localeCompare(b.submitted_at)); return { at: s[0]?.submitted_at || null, have: s.length ? 1 : 0, need: 1 }; } },
    { id: 'serie4', icon: '🥉', name: 'Bronzene Stempelkette', rarity: 'uncommon', flavor: 'Vier Glieder, fest geschmiedet.', desc: '4 Wochen in Folge den Stundenzettel abgeben.', check: c => streakAt(c, 4) },
    { id: 'frueh', icon: '🌅', name: 'Morgentau-Amulett', rarity: 'uncommon', flavor: 'Der frühe Monteur fängt den Kabelkanal.', desc: 'Fange an einem Tag vor 06:30 Uhr an.', check: c => dayFind(c, d => { const m = tmin(d.from); return m != null && m < 390; }) },
    { id: 'wochenende', icon: '🛡️', name: 'Schild des Wochenendkriegers', rarity: 'uncommon', flavor: 'Samstag? Nie gehört.', desc: 'Arbeite an einem Samstag oder Sonntag.', check: c => dayFind(c, (d, i) => i > 4 && (d.entries || []).some(e => num(e.hours) > 0)) },
    { id: 'serie12', icon: '🥈', name: 'Silberne Stempelkette', rarity: 'rare', flavor: 'Ein Vierteljahr ohne Lücke.', desc: '12 Wochen in Folge den Stundenzettel abgeben.', check: c => streakAt(c, 12) },
    { id: 'schreiber', icon: '🪶', name: 'Feder des Chronisten', rarity: 'rare', flavor: 'Hat mehr Berichte gesehen als mancher Bauleiter.', desc: 'Schreibe 25 Monteurberichte.', check: c => countAt(c.reports, 25, 'created_at') },
    { id: 'marathon', icon: '🏃', name: 'Stiefel des Marathons', rarity: 'rare', flavor: 'Die Woche hatte gefühlt acht Tage.', desc: 'Komme in einer Woche auf über 50 Stunden.', check: c => { const s = c.sheets.find(x => (x.data?.days || []).reduce((t, d) => t + (d.entries || []).reduce((u, e) => u + num(e.hours), 0), 0) > 50); return { at: s ? (s.submitted_at || iso(addDays(s.week_start, 6))) : null, have: s ? 1 : 0, need: 1 }; } },
    { id: 'nacht', icon: '🌙', name: 'Laterne der Spätschicht', rarity: 'rare', flavor: 'Als alle schon zu Hause waren …', desc: 'Arbeite an einem Tag bis nach 20:00 Uhr.', check: c => dayFind(c, d => { const m = tmin(d.to); return m != null && m > 1200; }) },
    { id: 'baustellen', icon: '🗺️', name: 'Karte des Weltenbummlers', rarity: 'epic', flavor: 'Kein Bauzaun ist ihm fremd.', desc: 'Arbeite auf 10 verschiedenen Baustellen.', check: c => { const seen = new Map(); c.sheets.forEach(s => (s.data?.days || []).forEach((d, i) => (d.entries || []).forEach(e => { if (e.kind === 'site' && e.siteId && !seen.has(String(e.siteId))) seen.set(String(e.siteId), iso(addDays(s.week_start, i))); }))); const l = [...seen.values()].sort(); return { at: l.length >= 10 ? l[9] : null, have: Math.min(l.length, 10), need: 10 }; } },
    { id: 'serie26', icon: '🥇', name: 'Goldene Stempelkette', rarity: 'epic', flavor: 'Ein halbes Jahr. Respekt.', desc: '26 Wochen in Folge den Stundenzettel abgeben.', check: c => streakAt(c, 26) },
    { id: 'weihnacht', icon: '🎄', name: 'Mütze des Weihnachtselfen', rarity: 'epic', flavor: 'Selbst der Weihnachtsmann gibt seinen Zettel ab.', desc: 'Gib einen Stundenzettel aus KW 51 oder 52 ab.', secret: true, check: c => { const s = c.sheets.filter(x => x.submitted_at && typeof tsKw === 'function' && [51, 52].includes(tsKw(x.week_start))).sort((a, b) => a.submitted_at.localeCompare(b.submitted_at)); return { at: s[0]?.submitted_at || null, have: s.length ? 1 : 0, need: 1 }; } },
    { id: 'serie52', icon: '👑', name: 'Krone des Unaufhaltsamen', rarity: 'legendary', flavor: '52 Wochen. Kein einziges Mal vergessen. Legenden erzählen davon.', desc: '52 Wochen in Folge den Stundenzettel abgeben.', check: c => streakAt(c, 52) }
  ];

  /* ---------- Styles ---------- */
  const st = document.createElement('style');
  st.textContent = `
#testbereich .er-head{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap;margin-bottom:12px}
#testbereich .er-head h1{margin:0;font-size:24px}#testbereich .er-head p{margin:4px 0 0;color:#9daec5}
.er-badge{display:inline-block;background:#4a2d0b;color:#ffb35c;border:1px solid #ff8000;border-radius:99px;padding:2px 9px;font-size:11px;font-weight:800;letter-spacing:.04em}
.er-bar{height:10px;background:#1b2a3f;border-radius:99px;overflow:hidden;margin:6px 0 14px}.er-bar i{display:block;height:100%;background:linear-gradient(90deg,#a335ee,#ff8000)}
.er-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:9px}
.er-slot{position:relative;aspect-ratio:1;border-radius:10px;border:2px solid #3a4a60;background:radial-gradient(circle at 30% 25%,#2b3d57,#101a29);display:grid;place-items:center;font-size:30px;cursor:pointer;padding:0;color:inherit}
.er-slot.got{box-shadow:0 0 12px -2px var(--rc),inset 0 0 14px -6px var(--rc);border-color:var(--rc)}
.er-slot:not(.got){filter:grayscale(1);opacity:.38}.er-slot .er-q{font-size:24px;color:#8090a8}
.er-slot small{position:absolute;bottom:2px;right:5px;font-size:10px;color:#c3d6ee;filter:none}
.er-tip{background:linear-gradient(180deg,#0b1226,#060a16);border:1px solid #6b7a99;border-radius:8px;padding:12px 14px;font-family:Georgia,'Times New Roman',serif;line-height:1.35;max-width:340px;margin:12px auto 0;box-shadow:0 10px 40px #000a}
.er-tip .n{font-size:17px;font-weight:700}.er-tip .w{color:#fff;font-size:13px}.er-tip .g{color:#1eff00;font-size:13px}.er-tip .f{color:#ffd100;font-size:13px;margin-top:6px}.er-tip .d{color:#9daec5;font-size:12px;margin-top:6px}
.er-loot{position:fixed;left:50%;top:18%;transform:translateX(-50%) scale(.6);opacity:0;z-index:9000;pointer-events:none;text-align:center;transition:.35s cubic-bezier(.2,1.4,.4,1)}
.er-loot.on{transform:translateX(-50%) scale(1);opacity:1}
.er-loot .i{font-size:64px;filter:drop-shadow(0 0 18px var(--rc))}.er-loot .t{font:700 13px/1.2 system-ui;color:#ffd100;letter-spacing:.12em;text-transform:uppercase;text-shadow:0 2px 6px #000}
.er-loot .n{font:700 20px Georgia,serif;color:var(--rc);text-shadow:0 2px 8px #000}
.er-sel{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 12px}.er-sel select{min-width:200px;width:auto}`;
  document.head.append(st);

  /* ---------- Daten ---------- */
  async function load(uid) {
    const q = p => supabase(p).catch(() => []);
    const [prof, sheets, reports, notes] = await Promise.all([
      q('app_user_profiles?select=user_id,name,created_at&user_id=eq.' + encodeURIComponent(uid)),
      q('weekly_timesheets?select=week_start,submitted_at,review_status,data&user_id=eq.' + encodeURIComponent(uid) + '&order=week_start.asc&limit=500'),
      q('app_montage_reports?select=report_id,created_at,review_status&owner_user_id=eq.' + encodeURIComponent(uid) + '&limit=2000'),
      q('work_notes?select=id,created_at&author_user_id=eq.' + encodeURIComponent(uid) + '&limit=2000')
    ]);
    return { profile: prof?.[0] || null, sheets: sheets || [], reports: reports || [], notes: notes || [] };
  }
  const evaluate = ctx => ITEMS.map(it => { let r; try { r = it.check(ctx); } catch (_) { r = { at: null, have: 0, need: 1 }; } return { ...it, ...r, got: !!r.at }; });

  /* ---------- Anzeige ---------- */
  function tip(it) {
    const r = RAR[it.rarity];
    const hidden = it.secret && !it.got;
    return `<div class="er-tip"><div class="n" style="color:${r.color}">${hidden ? '???' : esc(it.name)}</div>
      <div class="w">Einzigartig</div><div class="w">Gebunden beim Aufheben</div><div class="w" style="color:${r.color}">${r.name}</div>
      ${hidden ? '<div class="g">Geheimer Erfolg – finde es selbst heraus.</div>' : `<div class="g">Benutzen: ${esc(it.desc)}</div>`}
      ${hidden ? '' : `<div class="f">„${esc(it.flavor)}“</div>`}
      <div class="d">${it.got ? 'Erhalten am ' + date(it.at) : (it.need > 1 ? `Fortschritt: ${it.have} / ${it.need}` : 'Noch nicht erhalten')}</div></div>`;
  }
  async function render() {
    const el = document.getElementById('testbereich'); if (!el) return;
    if (!admin()) { el.innerHTML = '<div class="card"><p class="muted">Nur für Admins.</p></div>'; return; }
    const uid = target || me()?.user_id; if (!uid) return;
    el.innerHTML = '<div class="card"><p class="muted">Lade Inventar …</p></div>';
    let people = [];
    try { people = await supabase('app_user_profiles?select=user_id,name&is_active=eq.true&order=name.asc'); } catch (_) {}
    const ctx = await load(uid); lastCtx = ctx;
    const items = evaluate(ctx), got = items.filter(i => i.got).length;
    const own = uid === me()?.user_id;
    el.innerHTML = `<div class="card"><div class="er-head"><div><h1>🎒 Inventar <span class="er-badge">TESTBEREICH</span></h1>
      <p>Einzigartige Items für Stundenzettel, Berichte &amp; Co. – nur du als Admin siehst das.</p></div></div>
      <div class="er-sel"><label for="erWho" class="muted">Ansehen als</label><select id="erWho">${(people.length ? people : [{ user_id: uid, name: me()?.name }]).map(p => `<option value="${p.user_id}"${p.user_id === uid ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
      ${own ? '<button type="button" class="btn small" id="erReset">Beute-Animation erneut zeigen</button>' : ''}</div>
      <div><b>${got} / ${items.length}</b> Items gesammelt</div><div class="er-bar"><i style="width:${Math.round(got / items.length * 100)}%"></i></div>
      <div class="er-grid">${items.map((it, i) => `<button type="button" class="er-slot${it.got ? ' got' : ''}" style="--rc:${RAR[it.rarity].color}" data-i="${i}" aria-label="${esc(it.secret && !it.got ? 'Geheimes Item' : it.name)}">${it.secret && !it.got ? '<span class="er-q">?</span>' : it.icon}${!it.got && it.need > 1 ? `<small>${it.have}/${it.need}</small>` : ''}</button>`).join('')}</div>
      <div id="erTip">${tip(items.find(i => i.got) || items[0])}</div>
      <p class="muted" style="margin-top:14px;font-size:12px">Hinweis: Wird aus vorhandenen Daten berechnet, deshalb gibt es auch rückwirkend Items. Bei anderen Mitarbeitern zählen nur abgegebene Stundenzettel.</p></div>`;
    el.querySelectorAll('.er-slot').forEach(b => b.onclick = () => { document.getElementById('erTip').innerHTML = tip(items[+b.dataset.i]); });
    el.querySelector('#erWho').onchange = e => { target = e.target.value; render(); };
    const rs = el.querySelector('#erReset'); if (rs) rs.onclick = () => { try { localStorage.removeItem('mv-erfolge-seen-' + uid); } catch (_) {} loot(items, uid); };
    if (own) loot(items, uid);
  }
  function loot(items, uid) {
    const key = 'mv-erfolge-seen-' + uid;
    let seen = []; try { seen = JSON.parse(localStorage.getItem(key) || '[]'); } catch (_) {}
    const fresh = items.filter(i => i.got && !seen.includes(i.id));
    try { localStorage.setItem(key, JSON.stringify(items.filter(i => i.got).map(i => i.id))); } catch (_) {}
    const order = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
    fresh.sort((a, b) => order.indexOf(a.rarity) - order.indexOf(b.rarity)).slice(0, 4).forEach((it, k) => setTimeout(() => {
      const d = document.createElement('div'); d.className = 'er-loot'; d.style.setProperty('--rc', RAR[it.rarity].color);
      d.innerHTML = `<div class="i">${it.icon}</div><div class="t">Beute erhalten!</div><div class="n">[${esc(it.name)}]</div>`;
      document.body.append(d); requestAnimationFrame(() => d.classList.add('on'));
      try { navigator.vibrate?.(it.rarity === 'legendary' ? [60, 40, 120] : 40); } catch (_) {}
      setTimeout(() => { d.classList.remove('on'); setTimeout(() => d.remove(), 400); }, 1900);
    }, 300 + k * 2300));
  }

  /* ---------- Menü & Navigation (nur Admin) ---------- */
  const ICON = '<svg class="v38-ic" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 15h9"/></svg>';
  function inject() {
    const more = document.querySelector('[data-more-key="statistik"]') || document.querySelector('[data-more-key="stundenzettel"]');
    if (more && !document.getElementById('erMoreLink')) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'erMoreLink'; b.hidden = true; b.dataset.erLink = '1'; b.dataset.moreKey = 'testbereich';
      b.innerHTML = ICON + '<span>Testbereich</span>'; b.onclick = () => { try { closeAppMore(); } catch (_) {} navigateApp('testbereich'); }; more.after(b);
    }
    const desk = document.querySelector('.desk31-link[data-desk="statistik"]') || document.querySelector('.desk31-link[data-desk="stundenzettel"]');
    if (desk && !document.getElementById('erDeskLink')) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'erDeskLink'; b.className = 'desk31-link'; b.hidden = true; b.dataset.erLink = '1'; b.dataset.desk = 'testbereich';
      b.innerHTML = ICON.replace(/20/g, '18') + '<span>Testbereich</span>'; b.onclick = () => (typeof desk31Navigate === 'function' ? desk31Navigate('testbereich') : navigateApp('testbereich')); desk.after(b);
    }
    if (!document.getElementById('testbereich')) { const ref = document.getElementById('stundenzettel'); if (ref) { const s = document.createElement('section'); s.id = 'testbereich'; s.style.display = 'none'; ref.after(s); } }
    const show = admin();
    document.querySelectorAll('[data-er-link]').forEach(b => { if (b.hidden === show) b.hidden = !show; });
    if (typeof window.navigateApp === 'function' && !window.navigateApp.__er) {
      const nav = window.navigateApp;
      const w = function (tab, ...a) { if (tab === 'testbereich' && !admin()) return; const r = nav.call(this, tab, ...a); if (tab === 'testbereich') { target = null; render(); } return r; };
      w.__er = true; w.__az = nav.__az; window.navigateApp = w;
    }
  }
  if (typeof v52Every === 'function') v52Every(inject, 1500); else setInterval(inject, 1500);
  window.addEventListener('load', inject);
})();
