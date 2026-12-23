/* V56: Azubi-Bereich – Rollen Azubi/Ausbilder und Berichtsheft (Ausbildungsnachweis).
   Eigenständige Zusatzdatei. Supabase: app_training_roles, app_azubi_reports, app_azubi_* Funktionen.
   Azubis: Berichtsheft schreiben, unterschreiben, abgeben; Monteurbericht ist ausgeblendet.
   Ausbilder (und Admin): Berichtshefte prüfen, zurückgeben, unterschreiben, als PDF drucken. */
(function () {
  'use strict';
  if (window.__mvAzubi) return;
  window.__mvAzubi = true;

  const ROLE = { azubi: false, ausbilder: false, start: null, loadedFor: null };
  const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const KINDS = { betrieb: 'Betrieb', schule: 'Berufsschule', urlaub: 'Urlaub', krank: 'Krank', feiertag: 'Feiertag', frei: 'Frei' };
  const STATUS = { entwurf: 'Entwurf', abgegeben: 'Abgegeben', zurueck: 'Zurückgegeben', unterschrieben: 'Unterschrieben' };
  const STCLS = { entwurf: '', abgegeben: 'wait', zurueck: 'back', unterschrieben: 'done' };
  let view = { mode: 'list', week: null, owner: null, ownerName: '', data: null, row: null, dirty: false };
  let saveTimer = null, saving = false, trainerTab = 'offen', lastBadge = 0;

  const esc = x => (typeof escapeHtml === 'function' ? escapeHtml(String(x ?? '')) : String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const toast = (m, k) => { if (typeof v38Toast === 'function') v38Toast(m, { kind: k || 'ok' }); else alert(m); };
  const user = () => (typeof currentUserProfile !== 'undefined' ? currentUserProfile : null);
  const admin = () => typeof isAdmin !== 'undefined' && !!isAdmin;
  const canReview = () => ROLE.ausbilder || admin();
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const monday = s => { const d = new Date((s || iso(new Date())) + 'T12:00:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
  const shift = (w, n) => { const d = new Date(w + 'T12:00:00'); d.setDate(d.getDate() + 7 * n); return iso(d); };
  const kw = w => (typeof tsKw === 'function' ? tsKw(w) : '');
  const range = w => (typeof tsWeekRange === 'function' ? tsWeekRange(w) : w);
  const dayDate = (w, i) => { const d = new Date(w + 'T12:00:00'); d.setDate(d.getDate() + i); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`; };
  const num = v => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const fmt = n => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function trainingYear(start, week) {
    if (!start) return '';
    const a = new Date(start + 'T12:00:00'), b = new Date((week || iso(new Date())) + 'T12:00:00');
    const m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) - (b.getDate() < a.getDate() ? 1 : 0);
    return m < 0 ? 1 : Math.floor(m / 12) + 1;
  }
  function emptyData() {
    return { days: DAYS.map((_, i) => ({ kind: i < 5 ? 'betrieb' : 'frei', text: '', hours: '' })), unterweisung: '', schule: '' };
  }
  function normData(d) {
    const e = emptyData();
    if (!d || typeof d !== 'object') return e;
    const days = Array.isArray(d.days) ? d.days : [];
    e.days = e.days.map((x, i) => ({ kind: KINDS[days[i]?.kind] ? days[i].kind : x.kind, text: String(days[i]?.text || ''), hours: String(days[i]?.hours ?? '') }));
    e.unterweisung = String(d.unterweisung || ''); e.schule = String(d.schule || '');
    ['name', 'pnr', 'year'].forEach(k => { if (d[k] != null) e[k] = d[k]; });
    return e;
  }
  const total = d => d.days.reduce((s, x) => s + num(x.hours), 0);
  const written = d => d.days.filter((x, i) => i < 5 && (x.text.trim() || !['betrieb', 'schule'].includes(x.kind))).length;

  /* ---------- Styles ---------- */
  const st = document.createElement('style');
  st.textContent = `
html.mv-azubi [data-more-key="bericht"],html.mv-azubi [data-desk="bericht"],html.mv-azubi [data-dest="bericht"],
html.mv-azubi [data-v52="bericht"],html.mv-azubi [data-widget="bericht"],html.mv-azubi [data-widget="eigeneberichte"],
html.mv-azubi .home-tile[onclick*="openMontagebericht"]{display:none!important}
#berichtsheft .az-head{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap;margin-bottom:14px}
#berichtsheft .az-head h1{margin:0;font-size:24px}#berichtsheft .az-head p{margin:4px 0 0;color:var(--muted,#9daec5)}
.az-list{display:grid;gap:8px}.az-row{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:13px 14px;border:1px solid #30445e;border-radius:12px;background:rgba(20,38,61,.55);color:inherit;font:inherit;cursor:pointer}
.az-row b{display:block}.az-row small{color:#9daec5}.az-row .az-grow{flex:1;min-width:0}.az-row .az-h{font-weight:700;color:#add4ff;white-space:nowrap}
.az-pill{display:inline-block;padding:3px 9px;border-radius:99px;font-size:12px;font-weight:700;background:#24364f;color:#c3d6ee;white-space:nowrap}
.az-pill.wait{background:#3b3315;color:#ffd666}.az-pill.back{background:#3d1d22;color:#ff9a9a}.az-pill.done{background:#163a26;color:#7ee2a1}
.az-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.az-tabs button{border:1px solid #344b68;background:#14263d;color:#c3d6ee;border-radius:99px;padding:7px 13px;font:inherit;font-weight:600;cursor:pointer}.az-tabs button.on{background:#2563eb;border-color:#2563eb;color:#fff}
.az-day{border:1px solid #30445e;border-radius:12px;padding:12px;margin:0 0 10px;background:rgba(20,38,61,.45)}
.az-day h3{margin:0 0 8px;font-size:15px;display:flex;justify-content:space-between;gap:8px}.az-day h3 small{color:#9daec5;font-weight:500}
.az-grid{display:grid;grid-template-columns:1fr 130px;gap:8px}.az-grid label,.az-block label{display:block;font-size:12px;font-weight:600;color:#9daec5;margin:0 0 4px}
.az-grid select,.az-day textarea,.az-block textarea{width:100%;box-sizing:border-box}.az-day textarea,.az-block textarea{min-height:64px;resize:vertical}
.az-block{margin:14px 0}.az-note{padding:11px 13px;border-radius:12px;margin:0 0 12px;background:#3d1d22;border:1px solid #7a2e38;color:#ffd0d0}
.az-note.ok{background:#163a26;border-color:#2c6b45;color:#c9f5d8}.az-actions{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}
.az-read .az-day p{margin:0;white-space:pre-wrap}.az-sigs{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}.az-sigs div{border:1px solid #30445e;border-radius:12px;padding:10px;min-height:70px}
.az-sigs img{max-width:100%;max-height:70px;background:#fff;border-radius:6px;padding:3px}.az-sigs small{display:block;color:#9daec5}
.az-sum{font-weight:700;color:#add4ff}.az-empty{color:#9daec5;padding:10px 0}
#azSignCanvas{width:100%;height:auto;background:#fff;border-radius:10px;touch-action:none;display:block;margin:8px 0}
@media(max-width:420px){.az-grid{grid-template-columns:1fr 110px}.az-sigs{grid-template-columns:1fr}}`;
  document.head.append(st);

  /* ---------- Rollen laden ---------- */
  async function loadRole() {
    const u = user();
    if (!u) { ROLE.azubi = ROLE.ausbilder = false; ROLE.loadedFor = null; applyRole(); return; }
    if (ROLE.loadedFor === u.user_id) return;
    ROLE.loadedFor = u.user_id;
    try {
      const r = await supabase('app_training_roles?select=is_azubi,is_ausbilder,training_start&user_id=eq.' + encodeURIComponent(u.user_id));
      ROLE.azubi = !!r?.[0]?.is_azubi; ROLE.ausbilder = !!r?.[0]?.is_ausbilder; ROLE.start = r?.[0]?.training_start || null;
    } catch (e) { ROLE.loadedFor = null; console.warn('Ausbildungsrolle:', e.message); }
    applyRole();
  }
  async function refreshBadge() {
    const els = document.querySelectorAll('[data-az-badge]');
    if (!canReview()) { els.forEach(e => e.hidden = true); return; }
    try {
      const rows = await rpc('app_azubi_list', {});
      const n = (rows || []).reduce((s, r) => s + (r.offen || 0), 0);
      els.forEach(e => { e.textContent = n; e.hidden = !n; });
    } catch (_) {}
  }
  function syncLinks() {
    document.documentElement.classList.toggle('mv-azubi', ROLE.azubi);
    const show = ROLE.azubi || canReview();
    document.querySelectorAll('[data-az-link]').forEach(b => { if (b.hidden === show) b.hidden = !show; const s = b.querySelector('span'), t = ROLE.azubi ? 'Berichtsheft' : 'Berichtshefte'; if (s && s.textContent !== t) s.textContent = t; });
    return show;
  }
  function applyRole() {
    injectNav();
    const show = syncLinks();
    if (!show && typeof currentAppPage !== 'undefined' && currentAppPage === 'berichtsheft' && typeof navigateApp === 'function') navigateApp('startseite');
    lastBadge = Date.now(); refreshBadge();
  }

  /* ---------- Menü, Seite, Navigation ---------- */
  const ICON = '<svg class="v38-ic" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h6M8 11h6"/></svg>';
  function injectNav() {
    const more = document.querySelector('[data-more-key="stundenzettel"]');
    if (more && !document.getElementById('azMoreLink')) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'azMoreLink'; b.hidden = true; b.dataset.azLink = '1'; b.dataset.moreKey = 'berichtsheft';
      b.innerHTML = ICON + '<span>Berichtsheft</span><b class="v38-badge" data-az-badge hidden></b>';
      b.onclick = () => { try { closeAppMore(); } catch (_) {} navigateApp('berichtsheft'); };
      more.after(b);
    }
    const desk = document.querySelector('.desk31-link[data-desk="stundenzettel"]');
    if (desk && !document.getElementById('azDeskLink')) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'azDeskLink'; b.className = 'desk31-link'; b.hidden = true; b.dataset.azLink = '1'; b.dataset.desk = 'berichtsheft';
      b.innerHTML = ICON.replace(/20/g, '18') + '<span>Berichtsheft</span><b class="v38-badge" data-az-badge hidden></b>';
      b.onclick = () => (typeof desk31Navigate === 'function' ? desk31Navigate('berichtsheft') : navigateApp('berichtsheft'));
      desk.after(b);
    }
    if (!document.getElementById('berichtsheft')) {
      const ref = document.getElementById('stundenzettel');
      if (ref) { const s = document.createElement('section'); s.id = 'berichtsheft'; s.style.display = 'none'; ref.after(s); }
    }
  }
  function wrapGlobals() {
    if (typeof window.navigateApp === 'function' && !window.navigateApp.__az) {
      const nav = window.navigateApp;
      const w = function (tab, ...a) {
        if (tab === 'berichtsheft' && !(ROLE.azubi || canReview())) return;
        if (typeof currentAppPage !== 'undefined' && currentAppPage === 'berichtsheft' && tab !== 'berichtsheft' && view.dirty) saveNow();
        const r = nav.call(this, tab, ...a);
        if (tab === 'berichtsheft') { view = { mode: 'list', week: null, owner: null, ownerName: '', data: null, row: null, dirty: false }; render(); }
        return r;
      };
      w.__az = true; w.__er = nav.__er; window.navigateApp = w;
    }
    if (typeof window.openMontagebericht === 'function' && !window.openMontagebericht.__az) {
      const open = window.openMontagebericht;
      const w = function (...a) {
        if (ROLE.azubi) { toast('Monteurberichte sind für Azubis noch nicht freigegeben.', 'err'); return; }
        return open.apply(this, a);
      };
      w.__az = true; window.openMontagebericht = w;
    }
  }
  window.azIsAzubi = () => ROLE.azubi;
  window.azCanReview = () => canReview();
  window.azSignature = t => signature(t);
  window.azClean = t => clean(t);
  /* V56c: Azubi hat immer nur die Tätigkeit „Ausbildung“ – neuer Stundenzettel kommt fertig ausgefüllt */
  window.azFillTimesheet = function (data) {
    if (!ROLE.azubi || !data || !Array.isArray(data.days)) return false;
    const empty = data.days.every(d => !d.from && !d.to && (d.entries || []).every(e => !String(e.work || '').trim() && !String(e.hours || '').trim() && !e.siteId && !e.templateId));
    if (!empty) return false;
    const base = typeof tsNewEntry === 'function' ? tsNewEntry() : {};
    data.days.forEach((d, i) => {
      if (i > 4) return;
      d.from = '07:00'; d.to = i === 4 ? '13:15' : '16:15';
      d.entries = [{ ...base, kind: 'custom', work: 'Ausbildung', hours: i === 4 ? '6' : '8.5' }];
    });
    return true;
  };

  /* ---------- Daten ---------- */
  async function fetchReport(owner, week) {
    const r = await supabase('app_azubi_reports?select=*&user_id=eq.' + encodeURIComponent(owner) + '&week_start=eq.' + week);
    return r?.[0] || null;
  }
  async function fromTimesheet(week) {
    const u = user();
    const r = await supabase('weekly_timesheets?select=data&user_id=eq.' + encodeURIComponent(u.user_id) + '&week_start=eq.' + week);
    const days = r?.[0]?.data?.days;
    if (!Array.isArray(days)) return null;
    return days.map(d => {
      const st = d?.status;
      const kind = st === 'krank' ? 'krank' : st === 'urlaub' ? 'urlaub' : st === 'feiertag' ? 'feiertag' : null;
      return { kind, text: '', hours: '' };
    });
  }

  /* ---------- Rendern ---------- */
  function root() { injectNav(); return document.getElementById('berichtsheft'); }
  function pill(s) { return `<span class="az-pill ${STCLS[s] || ''}">${esc(STATUS[s] || 'Noch nicht begonnen')}</span>`; }
  async function render() {
    const el = root(); if (!el) return;
    if (view.mode === 'edit' || view.mode === 'read') return renderReport();
    el.innerHTML = '<div class="card"><p class="az-empty">Lade …</p></div>';
    try {
      if (ROLE.azubi) await renderAzubiList(el);
      else if (canReview()) await renderTrainer(el);
      else el.innerHTML = '<div class="card"><p class="az-empty">Kein Zugriff.</p></div>';
    } catch (e) { el.innerHTML = `<div class="card"><p class="az-empty">Konnte nicht geladen werden: ${esc(e.message)}</p></div>`; }
  }
  function mini(data, week) {
    const short = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], today = iso(new Date());
    return `<div class="tz-mini">${short.map((n, i) => { const d = data?.days?.[i] || {}; const h = String(d.text || '').trim() ? 1 : 0;
      const dt = new Date(week + 'T12:00:00'); dt.setDate(dt.getDate() + i);
      const lab = ({ schule: 'BS', urlaub: 'U', krank: 'K', feiertag: 'F' }[d.kind]) || (h ? '✓' : '–');
      return `<div class="${['tz-miniday', h || ['schule', 'urlaub', 'krank', 'feiertag'].includes(d.kind) ? 'has' : '', iso(dt) === today ? 'today' : '', i > 4 ? 'we' : ''].join(' ')}"><span>${n}</span><b>${lab}</b></div>`; }).join('')}</div>`;
  }
  /* V56b: wie beim Stundenzettel – jede Woche wird automatisch eine neue Seite angelegt */
  async function ensureWeek(week) {
    if (ROLE.start && monday(ROLE.start) > week) return null;
    let data = emptyData();
    const ts = await fromTimesheet(week).catch(() => null); if (ts) data = mergeTs(data, ts, false);
    const u = user();
    await rpc('app_azubi_save', { p_week: week, p_data: { ...data, name: u?.name || '', pnr: u?.personnel_number || '', year: trainingYear(ROLE.start, week) } });
    return true;
  }
  async function renderAzubiList(el) {
    const u = user(), cur = monday(), prev = shift(cur, -1);
    const q = () => supabase('app_azubi_reports?select=week_start,status,updated_at,trainer_note,data&user_id=eq.' + encodeURIComponent(u.user_id) + '&order=week_start.desc&limit=300');
    let rows = await q() || [];
    if (!rows.some(r => r.week_start === cur)) { try { if (await ensureWeek(cur)) rows = await q() || []; } catch (e) { console.warn('Berichtsheft-Woche anlegen:', e.message); } }
    const curRow = rows.find(r => r.week_start === cur), old = rows.filter(r => r.week_start !== cur);
    const prevMissing = !rows.some(r => r.week_start === prev) && !(ROLE.start && monday(ROLE.start) > prev);
    const open = old.filter(r => ['entwurf', 'zurueck'].includes(r.status)).length;
    const yr = trainingYear(ROLE.start);
    const curData = normData(curRow?.data);
    el.innerHTML = `<div class="tz-pagehead"><div><h1>Mein Berichtsheft</h1><p>${yr ? yr + '. Ausbildungsjahr · ' : ''}Eine Woche, eine Seite.</p></div></div>
      ${open ? `<div class="az-note">${open} ${open === 1 ? 'ältere Woche ist' : 'ältere Wochen sind'} noch nicht abgegeben.</div>` : ''}
      <section class="tz-current" aria-label="Aktuelle Woche">
       <div class="tz-current-top"><div><span class="tz-eyebrow">Aktuelle Woche</span><h2>KW ${kw(cur)} · ${cur.slice(0, 4)}</h2><span class="tz-sub">${esc(range(cur))}</span></div>
       <div class="tz-current-hours"><strong>${written(curData)}/5</strong><span>Tage</span>${curRow ? pill(curRow.status) : ''}</div></div>
       ${mini(curData, cur)}
       <div class="tz-actions"><button class="btn primary" type="button" data-week="${cur}">Woche öffnen</button>${prevMissing ? `<button class="btn" type="button" data-week="${prev}">KW ${kw(prev)} nachtragen</button>` : ''}</div>
      </section>
      <section class="tz-list" aria-label="Vergangene Wochen"><h3>Vergangene Wochen</h3>
       ${old.length ? old.map(r => `<div class="tz-row"><button type="button" class="tz-rowmain" data-week="${r.week_start}"><span class="tz-rowtxt"><strong>KW ${kw(r.week_start)} · ${r.week_start.slice(0, 4)}</strong><small>${esc(range(r.week_start))}${r.status === 'zurueck' && r.trainer_note ? ' · Rückfrage' : ''}</small></span>${pill(r.status)}<span class="tz-rowhours">${written(normData(r.data))}/5 Tage</span>${typeof tzIcon === 'function' ? tzIcon('chev') : '›'}</button></div>`).join('') : '<p class="tz-empty">Hier erscheinen deine früheren Wochen.</p>'}
      </section>
      <p class="tz-foot">Jeden Montag wird automatisch eine neue Seite angelegt und mit deinem Stundenzettel vorausgefüllt.</p>`;
    el.querySelectorAll('[data-week]').forEach(b => b.onclick = () => openReport(u.user_id, u.name, b.dataset.week));
  }
  async function renderTrainer(el) {
    const people = await rpc('app_azubi_list', {}) || [];
    const offen = people.reduce((s, p) => s + (p.offen || 0), 0);
    let body = '';
    if (!people.length) body = '<p class="az-empty">Noch keine Azubis angelegt. Der Admin markiert Azubis unter Profil &amp; Verwaltung → Mitarbeiter → 🎓 Ausbildung.</p>';
    else if (trainerTab === 'offen') {
      const rows = await supabase('app_azubi_reports?select=user_id,week_start,status,submitted_at&status=eq.abgegeben&order=submitted_at.asc&limit=200') || [];
      const name = id => people.find(p => p.user_id === id)?.name || 'Azubi';
      body = rows.length ? `<div class="az-list">${rows.map(r => `<button type="button" class="az-row" data-owner="${r.user_id}" data-week="${r.week_start}"><span class="az-grow"><b>${esc(name(r.user_id))}</b><small>KW ${kw(r.week_start)} · ${esc(range(r.week_start))}</small></span>${pill(r.status)}</button>`).join('')}</div>`
        : '<p class="az-empty">✓ Keine offenen Berichtshefte.</p>';
      el.dataset.names = JSON.stringify(Object.fromEntries(people.map(p => [p.user_id, p.name])));
    } else {
      body = `<div class="az-list">${people.map(p => `<button type="button" class="az-row" data-person="${p.user_id}"><span class="az-grow"><b>${esc(p.name)}</b><small>${p.personnel_number ? 'Pers.-Nr. ' + esc(p.personnel_number) + ' · ' : ''}${p.training_start ? trainingYear(p.training_start) + '. Ausbildungsjahr' : 'Ausbildungsbeginn fehlt'}</small></span>${p.offen ? `<span class="az-pill wait">${p.offen} offen</span>` : ''}${p.zurueck ? `<span class="az-pill back">${p.zurueck} zurück</span>` : ''}<span class="az-pill done">${p.unterschrieben} ✓</span></button>`).join('')}</div>`;
    }
    el.innerHTML = `<div class="card"><div class="az-head"><div><h1>Berichtshefte</h1><p>Ausbildungsnachweise der Azubis prüfen und unterschreiben</p></div></div>
      <div class="az-tabs"><button type="button" data-tab="offen" class="${trainerTab === 'offen' ? 'on' : ''}">Zu prüfen ${offen ? '(' + offen + ')' : ''}</button><button type="button" data-tab="azubis" class="${trainerTab === 'azubis' ? 'on' : ''}">Azubis (${people.length})</button></div>${body}</div>`;
    el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { trainerTab = b.dataset.tab; render(); });
    el.querySelectorAll('[data-owner]').forEach(b => b.onclick = () => openReport(b.dataset.owner, people.find(p => p.user_id === b.dataset.owner)?.name || '', b.dataset.week));
    el.querySelectorAll('[data-person]').forEach(b => b.onclick = () => renderPerson(el, people.find(p => p.user_id === b.dataset.person)));
  }
  async function renderPerson(el, p) {
    el.innerHTML = '<div class="card"><p class="az-empty">Lade …</p></div>';
    const rows = await supabase('app_azubi_reports?select=week_start,status,submitted_at,data&user_id=eq.' + encodeURIComponent(p.user_id) + '&status=neq.entwurf&order=week_start.desc&limit=200') || [];
    el.innerHTML = `<div class="card"><div class="az-head"><div><h1>${esc(p.name)}</h1><p>${p.training_start ? trainingYear(p.training_start) + '. Ausbildungsjahr · ' : ''}Abgegebene Berichtshefte</p></div><button type="button" class="btn" data-back>‹ Zurück</button></div>
      ${rows.length ? `<div class="az-list">${rows.map(r => `<button type="button" class="az-row" data-week="${r.week_start}"><span class="az-grow"><b>KW ${kw(r.week_start)} · ${r.week_start.slice(0, 4)}</b><small>${esc(range(r.week_start))}</small></span>${pill(r.status)}</button>`).join('')}</div>` : '<p class="az-empty">Noch nichts abgegeben.</p>'}</div>`;
    el.querySelector('[data-back]').onclick = () => { trainerTab = 'azubis'; render(); };
    el.querySelectorAll('[data-week]').forEach(b => b.onclick = () => openReport(p.user_id, p.name, b.dataset.week, p));
  }

  async function openReport(owner, ownerName, week, person) {
    const el = root(); el.innerHTML = '<div class="card"><p class="az-empty">Lade …</p></div>';
    try {
      const row = await fetchReport(owner, week);
      const mine = user()?.user_id === owner && ROLE.azubi;
      const editable = mine && (!row || ['entwurf', 'zurueck'].includes(row.status));
      let data = normData(row?.data);
      let filled = false;
      if (editable) { const ts = await fromTimesheet(week).catch(() => null); if (ts) { const before = JSON.stringify(data.days); data = mergeTs(data, ts, false); filled = before !== JSON.stringify(data.days); } }
      view = { mode: editable ? 'edit' : 'read', week, owner, ownerName, data, row, dirty: filled || (editable && !row), person };
      renderReport(); if (view.dirty) queueSave();
    } catch (e) { el.innerHTML = `<div class="card"><p class="az-empty">Konnte nicht geladen werden: ${esc(e.message)}</p></div>`; }
  }
  function mergeTs(data, ts, overwrite) {
    data.days = data.days.map((d, i) => {
      const t = ts[i]; if (!t || !t.kind) return d;
      if (!overwrite && d.text.trim()) return d;
      return { ...d, kind: t.kind };
    });
    return data;
  }
  function hourOpts(v) {
    const cur = v === '' || v == null ? null : num(v);
    const vals = Array.from({ length: 49 }, (_, i) => i / 4);
    if (cur != null && !vals.includes(cur)) { vals.push(cur); vals.sort((a, b) => a - b); }
    return '<option value="">–</option>' + vals.map(h => `<option value="${h}"${cur === h ? ' selected' : ''}>${fmt(h)} Std.</option>`).join('');
  }
  function renderReport() {
    const el = root(); const { week, data, row } = view;
    const edit = view.mode === 'edit';
    const mine = user()?.user_id === view.owner;
    const yr = trainingYear(mine ? ROLE.start : view.person?.training_start, week);
    const showDay = (d, i) => i < 5 || d.text.trim() || d.kind !== 'frei';
    let note = '';
    if (row?.status === 'zurueck' && row.trainer_note) note = `<div class="az-note"><b>Rückfrage von ${esc(row.trainer_name || 'Ausbilder')}:</b><br>${esc(row.trainer_note)}</div>`;
    else if (row?.status === 'unterschrieben') note = `<div class="az-note ok">✓ Unterschrieben von ${esc(row.trainer_name || 'Ausbilder')} am ${new Date(row.signed_at).toLocaleDateString('de-DE')}${row.trainer_note ? '<br>' + esc(row.trainer_note) : ''}</div>`;
    else if (row?.status === 'abgegeben') note = `<div class="az-note ok" style="background:#3b3315;border-color:#6b5a1e;color:#ffe9a8">Abgegeben am ${new Date(row.submitted_at).toLocaleDateString('de-DE')} – wartet auf den Ausbilder.</div>`;
    const daysHtml = data.days.map((d, i) => {
      if (!edit && !showDay(d, i)) return '';
      if (!edit) return `<div class="az-day"><h3>${DAYS[i]} <small>${dayDate(week, i)} · ${esc(KINDS[d.kind])}</small></h3><p>${esc(d.text) || '<span class="az-empty">–</span>'}</p></div>`;
      return `<div class="az-day"${i >= 5 && !showDay(d, i) ? ' data-weekend hidden' : ''}><h3>${DAYS[i]} <small>${dayDate(week, i)}</small></h3>
        <div><label style="display:block;font-size:12px;font-weight:600;color:#9daec5;margin:0 0 4px">Art</label><select data-d="${i}" data-f="kind" style="width:100%">${Object.entries(KINDS).map(([k, l]) => `<option value="${k}"${d.kind === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
        <label style="display:block;font-size:12px;font-weight:600;color:#9daec5;margin:8px 0 4px">${d.kind === 'schule' ? 'Fächer / Themen in der Schule' : 'Was hast du gemacht?'}</label><textarea data-d="${i}" data-f="text" placeholder="z. B. Leitungen verlegt, Steckdosen gesetzt, Verteiler mit angeschlossen …">${esc(d.text)}</textarea></div>`;
    }).join('');
    const block = (k, label, ph) => edit
      ? `<div class="az-block"><label>${label}</label><textarea data-f="${k}" placeholder="${ph}">${esc(data[k])}</textarea></div>`
      : `<div class="az-block"><label>${label}</label><div class="az-day"><p>${esc(data[k]) || '<span class="az-empty">–</span>'}</p></div></div>`;
    const sigs = !edit ? `<div class="az-sigs"><div><small>Azubi</small>${row?.azubi_signature ? `<img src="${esc(row.azubi_signature)}" alt="Unterschrift Azubi">` : '–'}</div><div><small>Ausbilder${row?.trainer_name ? ' · ' + esc(row.trainer_name) : ''}</small>${row?.trainer_signature ? `<img src="${esc(row.trainer_signature)}" alt="Unterschrift Ausbilder">` : '–'}</div></div>` : '';
    let actions = '';
    if (edit) actions = `<button type="button" class="btn" data-a="weekend">Wochenende anzeigen</button><button type="button" class="btn" data-a="save">Speichern</button><button type="button" class="btn primary" data-a="submit">✍ Unterschreiben &amp; abgeben</button>`;
    else {
      if (canReview() && !mine && row?.status === 'abgegeben') actions += '<button type="button" class="btn primary" data-a="sign">✍ Unterschreiben</button>';
      if (canReview() && !mine && ['abgegeben', 'unterschrieben'].includes(row?.status)) actions += '<button type="button" class="btn" data-a="return">↩ Zurückgeben</button>';
      if (row && row.status !== 'entwurf') actions += '<button type="button" class="btn" data-a="pdf">🖨 PDF</button>';
    }
    el.innerHTML = `<div class="card ${edit ? '' : 'az-read'}"><div class="az-head"><div><h1>${mine ? 'Berichtsheft' : esc(view.ownerName || 'Berichtsheft')} · KW ${kw(week)}</h1><p>${esc(range(week))}${yr ? ' · ' + yr + '. Ausbildungsjahr' : ''}</p></div><button type="button" class="btn" data-a="back">‹ Übersicht</button></div>
      ${note}${daysHtml}
      ${block('unterweisung', 'Unterweisungen, betrieblicher Unterricht, Schulungen', 'z. B. Sicherheitsunterweisung, Messgeräte-Schulung …')}
      ${block('schule', 'Themen des Berufsschulunterrichts', 'z. B. Lernfeld 5: Energieversorgung …')}
      ${sigs}<div class="az-actions">${actions}</div>${edit ? '<p class="az-empty" id="azSaveState">Wird automatisch gespeichert.</p>' : ''}</div>`;
    el.querySelectorAll('[data-f]').forEach(x => {
      const ev = x.tagName === 'TEXTAREA' ? 'input' : 'change';
      x.addEventListener(ev, () => {
        const i = x.dataset.d, f = x.dataset.f;
        if (i != null) view.data.days[+i][f] = x.value; else view.data[f] = x.value;
        view.dirty = true;
        if (f === 'kind') renderReport(); queueSave();
      });
    });
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => action(b.dataset.a));
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function queueSave() { clearTimeout(saveTimer); const s = document.getElementById('azSaveState'); if (s) s.textContent = 'Änderungen …'; saveTimer = setTimeout(saveNow, 1500); }
  async function saveNow(quiet) {
    clearTimeout(saveTimer);
    if (!view.dirty || view.mode !== 'edit' || saving) return true;
    saving = true; const s = document.getElementById('azSaveState');
    try {
      const d = { ...view.data, name: user()?.name || '', pnr: user()?.personnel_number || '', year: trainingYear(ROLE.start, view.week) };
      await rpc('app_azubi_save', { p_week: view.week, p_data: d });
      view.dirty = false; if (s) s.textContent = '✓ Gespeichert ' + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      return true;
    } catch (e) { if (s) s.textContent = '⚠ Nicht gespeichert: ' + e.message; if (!quiet) toast('Speichern fehlgeschlagen: ' + e.message, 'err'); return false; }
    finally { saving = false; }
  }
  async function action(a) {
    if (a === 'back') { if (view.dirty) await saveNow(true); view.mode = 'list'; return render(); }
    if (a === 'save') { view.dirty = true; return saveNow(); }
    if (a === 'weekend') { document.querySelectorAll('#berichtsheft [data-weekend]').forEach(x => x.hidden = false); return; }
    if (a === 'ts') {
      const ts = await fromTimesheet(view.week).catch(() => null);
      if (!ts) return toast('Für diese Woche gibt es keinen Stundenzettel.', 'err');
      const has = view.data.days.some(d => d.text.trim() || num(d.hours));
      const over = has ? await v38Confirm('Bereits ausgefüllte Tage mit dem Stundenzettel überschreiben?\n„Abbrechen“ füllt nur leere Tage.', { ok: 'Überschreiben' }) : false;
      view.data = mergeTs(view.data, ts, over); view.dirty = true; renderReport(); queueSave(); return toast('Aus dem Stundenzettel übernommen.');
    }
    if (a === 'submit') {
      const empty = view.data.days.slice(0, 5).filter(d => ['betrieb', 'schule'].includes(d.kind) && !d.text.trim()).length;
      if (empty && !await v38Confirm(`${empty} ${empty === 1 ? 'Arbeits-/Schultag hat' : 'Arbeits-/Schultage haben'} noch keinen Text. Trotzdem abgeben?`, { ok: 'Trotzdem abgeben' })) return;
      const sig = await signature('Deine Unterschrift (Azubi)'); if (!sig) return;
      try {
        const d = { ...view.data, name: user()?.name || '', pnr: user()?.personnel_number || '', year: trainingYear(ROLE.start, view.week) };
        await rpc('app_azubi_submit', { p_week: view.week, p_data: d, p_signature: sig });
        view.dirty = false; toast('Berichtsheft KW ' + kw(view.week) + ' abgegeben.'); return openReport(view.owner, view.ownerName, view.week);
      } catch (e) { return toast('Abgabe fehlgeschlagen: ' + e.message, 'err'); }
    }
    if (a === 'sign') {
      const sig = await signature('Unterschrift Ausbilder'); if (!sig) return;
      try { await rpc('app_azubi_review', { p_user: view.owner, p_week: view.week, p_action: 'sign', p_note: '', p_signature: sig }); toast('Berichtsheft unterschrieben.'); refreshBadge(); return openReport(view.owner, view.ownerName, view.week, view.person); }
      catch (e) { return toast('Unterschreiben fehlgeschlagen: ' + e.message, 'err'); }
    }
    if (a === 'return') {
      const note = await v38Prompt('Was soll der Azubi ändern oder ergänzen?', ''); if (note === null) return;
      if (!note.trim()) return toast('Bitte einen Grund angeben.', 'err');
      try { await rpc('app_azubi_review', { p_user: view.owner, p_week: view.week, p_action: 'return', p_note: note, p_signature: null }); toast('Zurückgegeben.'); refreshBadge(); return openReport(view.owner, view.ownerName, view.week, view.person); }
      catch (e) { return toast('Zurückgeben fehlgeschlagen: ' + e.message, 'err'); }
    }
    if (a === 'pdf') return pdf();
  }

  function signature(title) {
    return new Promise(resolve => {
      const el = v34Modal(title, '<p>Mit dem Finger im weißen Feld unterschreiben.</p><canvas id="azSignCanvas" width="900" height="300"></canvas><div class="v34modalactions"><button class="btn" data-clear>Neu zeichnen</button><button class="btn primary" data-ok>Unterschrift übernehmen</button></div>');
      const c = el.querySelector('canvas'), ctx = c.getContext('2d'); ctx.strokeStyle = '#103a74'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      let down = false, ink = false, done = false;
      const pt = x => { const r = c.getBoundingClientRect(); return [(x.clientX - r.left) * c.width / r.width, (x.clientY - r.top) * c.height / r.height]; };
      c.onpointerdown = x => { down = true; c.setPointerCapture(x.pointerId); ctx.beginPath(); ctx.moveTo(...pt(x)); };
      c.onpointermove = x => { if (down) { ctx.lineTo(...pt(x)); ctx.stroke(); ink = true; } };
      c.onpointerup = c.onpointercancel = () => down = false;
      el.querySelector('[data-clear]').onclick = () => { ctx.clearRect(0, 0, c.width, c.height); ink = false; };
      el.querySelector('[data-ok]').onclick = () => { if (!ink) return toast('Bitte unterschreiben.', 'err'); done = true; const url = c.toDataURL('image/png'); el.remove(); resolve(url); };
      const obs = new MutationObserver(() => { if (!document.body.contains(el)) { obs.disconnect(); if (!done) resolve(null); } });
      obs.observe(document.body, { childList: true, subtree: true });
    });
  }

  /* ---------- PDF ---------- */
  const WIN = new Set('–—„“”‘’€…•'.split(''));
  const clean = t => String(t || '').replace(/\r/g, '').split('').map(ch => (ch === '\n' || (ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) <= 255) || WIN.has(ch) ? ch : '?')).join('');
  async function pdf() {
    const { row, week, data } = view;
    try {
      const L = await tsLoadPdfLib();
      /* V60: offizielle Vorlage „Ausbildungsnachweis“ – Texte in die Zeilen eintragen (wie beim Stundenzettel) */
      const res = await fetch('./ausbildungsnachweis_vorlage.pdf');
      if (!res.ok) throw new Error('Die Vorlage ausbildungsnachweis_vorlage.pdf fehlt.');
      const doc = await L.PDFDocument.load(await res.arrayBuffer());
      const page = doc.getPages()[0];
      const f = await doc.embedFont(L.StandardFonts.Helvetica), fb = await doc.embedFont(L.StandardFonts.HelveticaBold);
      const PH = page.getHeight(), ink = L.rgb(.05, .12, .35);
      /* Koordinaten an der Original-Vorlage vermessen (A4, Ursprung oben links → in PDF umgerechnet) */
      const put = (t, x, top, size, font, maxW, align) => {
        let str = clean(t).replace(/\n/g, ' ').trim(); if (!str) return;
        let sz = size; const fo = font || f;
        while (maxW && sz > 6 && fo.widthOfTextAtSize(str, sz) > maxW) sz -= 0.25;
        if (maxW && fo.widthOfTextAtSize(str, sz) > maxW) { while (str.length > 1 && fo.widthOfTextAtSize(str + '…', sz) > maxW) str = str.slice(0, -1); str += '…'; }
        const w = fo.widthOfTextAtSize(str, sz);
        page.drawText(str, { x: align === 'center' ? x - w / 2 : x, y: PH - top, size: sz, font: fo, color: ink });
      };
      const wrap = (text, size, width) => {
        const out = [];
        clean(text).split('\n').forEach(par => {
          let cur = '';
          par.split(/\s+/).filter(Boolean).forEach(w => { const t = cur ? cur + ' ' + w : w; if (f.widthOfTextAtSize(t, size) > width && cur) { out.push(cur); cur = w; } else cur = t; });
          if (cur) out.push(cur);
        });
        return out;
      };
      const ddmm = (w, i) => { const d = new Date(w + 'T12:00:00'); d.setDate(d.getDate() + i); return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }); };
      const yr = data.year || trainingYear(view.person?.training_start || ROLE.start, week);
      /* Kopf */
      put(data.name || view.ownerName || '', 204, 181.4, 9.5, fb, 345);
      put(yr ? yr + '.' : '', 204, 194.5, 9.5, f, 64);
      put(data.abteilung || 'E-Werkstatt', 386, 194.5, 9.5, f, 165);
      put(ddmm(week, 0), 204, 207.6, 9.5, f, 64);
      put(ddmm(week, 5), 304, 207.6, 9.5, f, 245);
      /* Tage Montag–Samstag: je 5 Zeilen, Stunden rechts */
      const TOP = [248.8, 322.0, 395.2, 468.4, 541.7, 614.9], ROW = 14.64, TX = 143.5, TW = 357;
      const extra = [];
      if (String(data.unterweisung || '').trim()) extra.push('Unterweisung/Schulung: ' + data.unterweisung.trim());
      if (String(data.schule || '').trim()) extra.push('Berufsschule: ' + data.schule.trim());
      const lineSets = data.days.slice(0, 6).map((d, i) => {
        const label = d.kind && d.kind !== 'betrieb' && d.kind !== 'frei' ? KINDS[d.kind] : '';
        let txt = String(d.text || '').trim();
        if (label && d.kind !== 'schule') txt = label + (txt ? ': ' + txt : '');
        else if (d.kind === 'schule') txt = 'Berufsschule' + (txt ? ': ' + txt : '');
        return txt;
      });
      /* Unterweisung/Schule-Texte: in den Samstag, wenn der frei ist – sonst ans Ende der Woche */
      if (extra.length) {
        if (!lineSets[5]) lineSets[5] = extra.join('\n');
        else lineSets[4] = (lineSets[4] ? lineSets[4] + '\n' : '') + extra.join('\n');
      }
      lineSets.forEach((txt, i) => {
        if (txt) {
          let size = 9, lines = wrap(txt, size, TW);
          while (lines.length > 5 && size > 6.5) { size -= 0.5; lines = wrap(txt, size, TW); }
          if (lines.length > 5) { lines = lines.slice(0, 5); lines[4] = lines[4].replace(/.{0,2}$/, '') + '…'; }
          lines.forEach((l, k) => page.drawText(l, { x: TX, y: PH - (TOP[i] + k * ROW + 10.4), size, font: f, color: ink }));
        }
        const h = num(data.days[i]?.hours);
        if (h) put(fmt(h), 530.8, TOP[i] + 36.6 + 3.2, 10, fb, 44, 'center');
      });
      /* Unterschriften */
      const sig = async (url, x, when) => {
        if (when) put(new Date(when).toLocaleDateString('de-DE'), x + 2, 758.5, 8, f, 60);
        if (url) { try { const img = await doc.embedPng(url); const s = Math.min(95 / img.width, 34 / img.height); page.drawImage(img, { x: x + 52, y: PH - 760, width: img.width * s, height: img.height * s }); } catch (_) {} }
      };
      await sig(row?.azubi_signature, 73.7, row?.submitted_at);
      await sig(row?.trainer_signature, 405.4, row?.signed_at);
      if (row?.trainer_name) put(row.trainer_name, 480.5, 781, 7.5, f, 150, 'center');
      const bytes = await doc.save();
      const name = `Ausbildungsnachweis_${clean(data.name || view.ownerName || 'Azubi').replace(/[^A-Za-z0-9ÄÖÜäöüß_-]+/g, '_')}_KW${kw(week)}_${week.slice(0, 4)}.pdf`;
      const blob = new Blob([bytes], { type: 'application/pdf' }), file = new File([blob], name, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); } catch (e) { if (e.name !== 'AbortError') throw e; } }
      else { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 120000); }
    } catch (e) { toast('PDF fehlgeschlagen: ' + e.message, 'err'); }
  }


  /* ---------- Admin: Rollen vergeben ---------- */
  window.azSetRole = async function (uid) {
    if (!admin()) return;
    let cur = {};
    try { cur = (await supabase('app_training_roles?select=is_azubi,is_ausbilder,training_start&user_id=eq.' + encodeURIComponent(uid)))?.[0] || {}; } catch (_) {}
    const role = cur.is_azubi ? 'azubi' : cur.is_ausbilder ? 'ausbilder' : 'keine';
    const el = v34Modal('🎓 Ausbildung', `<p>Azubis bekommen das Berichtsheft (Monteurbericht ausgeblendet). Ausbilder prüfen und unterschreiben die Berichtshefte.</p>
      <div style="display:grid;gap:8px;margin:12px 0">${[['keine', 'Keine Ausbildungsrolle'], ['azubi', 'Azubi'], ['ausbilder', 'Ausbilder']].map(([k, l]) => `<label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="radio" name="azRole" value="${k}"${role === k ? ' checked' : ''}> ${l}</label>`).join('')}</div>
      <div id="azStartWrap"><label for="azStart">Ausbildungsbeginn</label><input id="azStart" type="date" value="${esc(cur.training_start || '')}"></div>
      <div class="v34modalactions"><button class="btn primary" data-ok>Speichern</button></div>`);
    const wrap = el.querySelector('#azStartWrap'), sync = () => { wrap.hidden = el.querySelector('input[name=azRole]:checked')?.value !== 'azubi'; };
    el.querySelectorAll('input[name=azRole]').forEach(r => r.onchange = sync); sync();
    el.querySelector('[data-ok]').onclick = async () => {
      const v = el.querySelector('input[name=azRole]:checked')?.value || 'keine', start = el.querySelector('#azStart').value || null;
      try {
        await rpc('app_admin_set_training', { target_user: uid, p_azubi: v === 'azubi', p_ausbilder: v === 'ausbilder', p_start: v === 'azubi' ? start : null });
        el.remove(); toast('Ausbildungsrolle gespeichert.');
        if (uid === user()?.user_id) { ROLE.loadedFor = null; loadRole(); }
        if (typeof loadEmployeeAccounts === 'function') loadEmployeeAccounts();
      } catch (e) { toast('Speichern fehlgeschlagen: ' + e.message, 'err'); }
    };
  };
  async function markAccountList() {
    if (!admin()) return;
    const list = document.getElementById('accountList'); if (!list || list.dataset.azMarked === list.innerHTML.length + '') return;
    try {
      const rows = await supabase('app_training_roles?select=user_id,is_azubi,is_ausbilder,training_start');
      (rows || []).forEach(r => {
        const b = list.querySelector(`[onclick="azSetRole('${r.user_id}')"]`); if (!b) return;
        const lab = r.is_azubi ? '🎓 Azubi' + (r.training_start ? ' · ' + trainingYear(r.training_start) + '. Jahr' : '') : r.is_ausbilder ? '🎓 Ausbilder' : '';
        const info = b.closest('.account-list-row')?.querySelector('.muted'); if (!info) return;
        info.querySelector('.az-role')?.remove(); if (lab) { const s = document.createElement('span'); s.className = 'az-role'; s.textContent = ' · ' + lab; info.append(s); }
      });
      list.dataset.azMarked = list.innerHTML.length + '';
    } catch (_) {}
  }

  /* ---------- Taktgeber ---------- */
  const tick = () => {
    wrapGlobals(); injectNav(); syncLinks();
    if ((user()?.user_id || null) !== ROLE.loadedFor) loadRole();
    if (canReview() && Date.now() - lastBadge > 60000) { lastBadge = Date.now(); refreshBadge(); }
    markAccountList();
  };
  if (typeof v52Every === 'function') v52Every(tick, 1500); else setInterval(tick, 1500);
  window.addEventListener('load', tick);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && view.dirty) saveNow(true); });
})();
