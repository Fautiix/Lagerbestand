/* V61: Azubi-Überstunden – Azubi trägt Überstunden ein, der jeweilige Monteur unterschreibt in seiner App (pro Eintrag).
   Ausbilder/Admin sehen alle Einträge und drucken je Azubi und Monat ein PDF.
   Supabase: app_azubi_overtime (nur über app_ot_* Funktionen erreichbar). */
(function () {
  'use strict';
  if (window.__mvAzOt) return;
  window.__mvAzOt = true;

  const PAGE = 'azubiot';
  const ST = { offen: ['Wartet auf Unterschrift', 'wait'], unterschrieben: ['Unterschrieben', 'done'], abgelehnt: ['Abgelehnt', 'back'] };
  const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const DOW = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  let rows = [], monteure = null, pending = 0, lastPoll = 0, loadedFor = null, toasted = false;
  let filter = { user: '', month: '' };

  const esc = x => (typeof escapeHtml === 'function' ? escapeHtml(String(x ?? '')) : String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const toast = (m, k) => { if (typeof v38Toast === 'function') v38Toast(m, { kind: k || 'ok' }); else alert(m); };
  const me = () => (typeof currentUserProfile !== 'undefined' && currentUserProfile ? currentUserProfile.user_id : null);
  const isAzubi = () => typeof window.azIsAzubi === 'function' && window.azIsAzubi();
  const canAll = () => typeof window.azCanReview === 'function' && window.azCanReview();
  const fmt = n => Number(n || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dLabel = s => { const d = new Date(s + 'T12:00:00'); return `${DOW[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`; };
  const mLabel = m => { const [y, mo] = m.split('-'); return `${MONTHS[+mo - 1]} ${y}`; };
  const toMin = t => { const m = /^(\d\d):(\d\d)$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
  const times = sel => { let o = '<option value="">–</option>'; for (let m = 0; m < 24 * 60; m += 15) { const t = `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; o += `<option${t === sel ? ' selected' : ''}>${t}</option>`; } return o; };
  const hourOpts = v => { const cur = v === '' || v == null ? null : Number(v); let o = '<option value="">–</option>'; for (let i = 1; i <= 48; i++) { const h = i / 4; o += `<option value="${h}"${cur === h ? ' selected' : ''}>${fmt(h)} Std.</option>`; } return o; };
  const pill = s => `<span class="ot-pill ${ST[s]?.[1] || ''}">${esc(ST[s]?.[0] || s)}</span>`;

  /* ---------- Styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
#${PAGE} .ot-head{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap;margin-bottom:12px}
#${PAGE} .ot-head h1{margin:0;font-size:24px}#${PAGE} .ot-head p{margin:4px 0 0;color:#9daec5;font-size:14px}
#${PAGE} h2{font-size:16px;margin:18px 0 8px}
#${PAGE} .ot-row{border:1px solid #2a3a52;border-radius:12px;padding:10px 12px;margin:8px 0;background:#121c2b}
#${PAGE} .ot-top{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap}
#${PAGE} .ot-top b{font-size:15px}#${PAGE} .ot-h{font-size:18px;font-weight:800;color:#ffd666}
#${PAGE} .ot-meta{color:#9daec5;font-size:13px;margin-top:3px}#${PAGE} .ot-txt{margin:6px 0 0;white-space:pre-wrap;font-size:14px}
#${PAGE} .ot-note{margin-top:6px;font-size:13px;color:#ff9a9a}#${PAGE} .ot-sig{max-height:42px;background:#fff;border-radius:6px;margin-top:6px;display:block}
#${PAGE} .ot-act{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
#${PAGE} .ot-sum{display:flex;gap:10px;flex-wrap:wrap;margin:4px 0 6px;font-size:13px;color:#9daec5}#${PAGE} .ot-sum b{color:#e8f0fb}
#${PAGE} .ot-filter{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0}#${PAGE} .ot-filter select{flex:1;min-width:150px}
#${PAGE} .ot-empty{color:#8a9bb3;font-size:14px;padding:6px 0}
.ot-pill{display:inline-block;padding:3px 9px;border-radius:99px;font-size:12px;font-weight:700;background:#24364f;color:#c3d6ee;white-space:nowrap}
.ot-pill.wait{background:#3b3315;color:#ffd666}.ot-pill.back{background:#3d1d22;color:#ff9a9a}.ot-pill.done{background:#163a26;color:#7ee2a1}
.ot-form label{display:block;font-size:12px;font-weight:600;color:#9daec5;margin:10px 0 4px}.ot-form select,.ot-form input,.ot-form textarea{width:100%;box-sizing:border-box}
.ot-form textarea{min-height:80px}.ot-form .ot-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
`;
  document.head.append(css);

  /* ---------- Navigation ---------- */
  const ICON = '<svg class="v38-ic" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>';
  function injectNav() {
    const anchorMore = document.getElementById('azMoreLink') || document.querySelector('[data-more-key="stundenzettel"]');
    if (anchorMore && !document.getElementById('otMoreLink')) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'otMoreLink'; b.hidden = true; b.dataset.otLink = '1'; b.dataset.moreKey = PAGE;
      b.innerHTML = ICON + '<span>Azubi-Überstunden</span><b class="v38-badge" data-ot-badge hidden></b>';
      b.onclick = () => { try { closeAppMore(); } catch (_) {} navigateApp(PAGE); };
      anchorMore.after(b);
    }
    const anchorDesk = document.getElementById('azDeskLink') || document.querySelector('.desk31-link[data-desk="stundenzettel"]');
    if (anchorDesk && !document.getElementById('otDeskLink')) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'otDeskLink'; b.className = 'desk31-link'; b.hidden = true; b.dataset.otLink = '1'; b.dataset.desk = PAGE;
      b.innerHTML = ICON.replace(/20/g, '18') + '<span>Azubi-Überstunden</span><b class="v38-badge" data-ot-badge hidden></b>';
      b.onclick = () => (typeof desk31Navigate === 'function' ? desk31Navigate(PAGE) : navigateApp(PAGE));
      anchorDesk.after(b);
    }
    if (!document.getElementById(PAGE)) {
      const ref = document.getElementById('berichtsheft') || document.getElementById('stundenzettel');
      if (ref) { const s = document.createElement('section'); s.id = PAGE; s.style.display = 'none'; ref.after(s); }
    }
  }
  const visible = () => !!me() && (isAzubi() || canAll() || pending > 0 || rows.some(r => r.monteur_id === me()));
  function syncLinks() {
    const show = visible();
    document.querySelectorAll('[data-ot-link]').forEach(b => { if (b.hidden === show) b.hidden = !show; const s = b.querySelector('span'), t = isAzubi() ? 'Überstunden' : 'Azubi-Überstunden'; if (s && s.textContent !== t) s.textContent = t; });
    document.querySelectorAll('[data-ot-badge]').forEach(e => { e.textContent = pending; e.hidden = !pending; });
  }
  async function poll() {
    if (!me()) return;
    try { pending = (await rpc('app_ot_pending', {})) || 0; } catch (_) { return; }
    if (pending && !toasted) { toasted = true; toast(`✍ ${pending} Azubi-Überstunden warten auf deine Unterschrift.`); }
    syncLinks();
  }
  function wrapNav() {
    if (typeof window.navigateApp !== 'function' || window.navigateApp.__ot) return;
    const nav = window.navigateApp;
    const w = function (tab, ...a) {
      if (tab === PAGE && !visible()) return;
      const r = nav.call(this, tab, ...a);
      if (tab === PAGE) load();
      return r;
    };
    Object.keys(nav).forEach(k => { try { w[k] = nav[k]; } catch (_) {} });
    w.__ot = true; window.navigateApp = w;
  }

  /* ---------- Daten ---------- */
  async function load() {
    const el = document.getElementById(PAGE); if (!el) return;
    if (!rows.length) el.innerHTML = '<div class="card"><p class="ot-empty">Lade …</p></div>';
    try {
      const r = await rpc('app_ot_list', {});
      rows = Array.isArray(r) ? r : [];
      pending = rows.filter(x => x.monteur_id === me() && x.status === 'offen').length;
      syncLinks(); render();
    } catch (e) { el.innerHTML = `<div class="card"><p class="ot-empty">Konnte nicht geladen werden: ${esc(e.message)}</p></div>`; }
  }
  async function getMonteure() {
    if (monteure) return monteure;
    try { monteure = await rpc('app_ot_monteure', {}) || []; } catch (e) { monteure = null; throw e; }
    return monteure;
  }

  /* ---------- Rendern ---------- */
  function rowHtml(r, mode) {
    const time = r.time_from && r.time_to ? ` · ${r.time_from}–${r.time_to} Uhr` : '';
    const who = mode === 'sign' || mode === 'all' ? `<b>${esc(r.user_name || 'Azubi')}</b> · ` : '';
    let act = '';
    if (mode === 'own' && r.status !== 'unterschrieben') act = `<div class="ot-act"><button class="btn" data-edit="${r.id}">✎ Bearbeiten</button><button class="btn" data-del="${r.id}">🗑 Löschen</button></div>`;
    if (mode === 'sign' && r.status === 'offen') act = `<div class="ot-act"><button class="btn primary" data-sign="${r.id}">✍ Unterschreiben</button><button class="btn" data-reject="${r.id}">Ablehnen</button></div>`;
    if (mode === 'all' && typeof isAdmin !== 'undefined' && isAdmin) act = `<div class="ot-act"><button class="btn" data-del="${r.id}">🗑 Löschen</button></div>`;
    return `<div class="ot-row"><div class="ot-top"><div>${who}<b>${dLabel(r.work_date)}</b></div><span class="ot-h">+${fmt(r.hours)} Std.</span></div>
      <div class="ot-meta">${pill(r.status)}${time} · Monteur: ${esc(r.monteur_name || '–')}${r.signed_at ? ' · am ' + new Date(r.signed_at).toLocaleDateString('de-DE') : ''}</div>
      <p class="ot-txt">${esc(r.reason)}</p>
      ${r.status === 'abgelehnt' && r.note ? `<div class="ot-note">Abgelehnt: ${esc(r.note)}</div>` : ''}
      ${r.signature ? `<img class="ot-sig" src="${esc(r.signature)}" alt="Unterschrift Monteur">` : ''}${act}</div>`;
  }
  function sums(list) {
    const s = st => list.filter(r => r.status === st).reduce((a, r) => a + Number(r.hours || 0), 0);
    return `<div class="ot-sum"><span>Unterschrieben: <b>${fmt(s('unterschrieben'))} Std.</b></span><span>Offen: <b>${fmt(s('offen'))} Std.</b></span>${s('abgelehnt') ? `<span>Abgelehnt: <b>${fmt(s('abgelehnt'))} Std.</b></span>` : ''}</div>`;
  }
  function byMonth(list, mode, pdfUser) {
    const groups = {};
    list.forEach(r => { (groups[r.work_date.slice(0, 7)] ||= []).push(r); });
    const keys = Object.keys(groups).sort().reverse();
    if (!keys.length) return '<p class="ot-empty">Noch keine Einträge.</p>';
    return keys.map(m => `<h2>${mLabel(m)}</h2>${sums(groups[m])}${pdfUser ? `<div class="ot-act" style="margin:0 0 6px"><button class="btn" data-pdf="${pdfUser}|${m}">🖨 PDF ${mLabel(m)}</button></div>` : ''}${groups[m].map(r => rowHtml(r, mode)).join('')}`).join('');
  }
  function render() {
    const el = document.getElementById(PAGE); if (!el) return;
    const uid = me();
    const toSign = rows.filter(r => r.monteur_id === uid && r.status === 'offen');
    const signedByMe = rows.filter(r => r.monteur_id === uid && r.status !== 'offen').slice(0, 10);
    let html = '';
    if (isAzubi()) {
      const own = rows.filter(r => r.user_id === uid);
      html += `<div class="card"><div class="ot-head"><div><h1>Meine Überstunden</h1><p>Eintragen und vom Monteur unterschreiben lassen</p></div><button class="btn primary" data-new>＋ Überstunden eintragen</button></div>${byMonth(own, 'own', uid)}</div>`;
    }
    if (toSign.length || (!isAzubi() && !canAll())) {
      html += `<div class="card"><div class="ot-head"><div><h1>Zum Unterschreiben</h1><p>Überstunden deiner Azubis bestätigen</p></div></div>${toSign.length ? toSign.map(r => rowHtml(r, 'sign')).join('') : '<p class="ot-empty">Nichts offen. 👍</p>'}
        ${signedByMe.length ? '<h2>Zuletzt erledigt</h2>' + signedByMe.map(r => rowHtml(r, 'done')).join('') : ''}</div>`;
    }
    if (canAll()) {
      const others = rows.filter(r => r.user_id !== uid);
      const users = [...new Map(others.map(r => [r.user_id, r.user_name || 'Azubi'])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
      if (filter.user && !users.some(u => u[0] === filter.user)) filter.user = '';
      if (!filter.user && users.length) filter.user = users[0][0];
      const list = others.filter(r => r.user_id === filter.user);
      html += `<div class="card"><div class="ot-head"><div><h1>Azubi-Überstunden</h1><p>Alle Einträge der Azubis</p></div></div>
        ${users.length ? `<div class="ot-filter"><select data-fuser>${users.map(([id, n]) => `<option value="${id}"${id === filter.user ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>${byMonth(list, 'all', filter.user)}` : '<p class="ot-empty">Noch keine Einträge von Azubis.</p>'}</div>`;
    }
    el.innerHTML = html || '<div class="card"><p class="ot-empty">Keine Einträge.</p></div>';
    wire(el);
  }
  function wire(el) {
    el.querySelector('[data-new]')?.addEventListener('click', () => edit(null));
    el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => edit(rows.find(r => r.id === b.dataset.edit)));
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => del(b.dataset.del));
    el.querySelectorAll('[data-sign]').forEach(b => b.onclick = () => sign(b.dataset.sign));
    el.querySelectorAll('[data-reject]').forEach(b => b.onclick = () => reject(b.dataset.reject));
    el.querySelectorAll('[data-pdf]').forEach(b => b.onclick = () => { const [u, m] = b.dataset.pdf.split('|'); pdf(u, m); });
    const fu = el.querySelector('[data-fuser]'); if (fu) fu.onchange = () => { filter.user = fu.value; render(); };
  }

  /* ---------- Aktionen ---------- */
  async function edit(r) {
    let list;
    try { list = await getMonteure(); } catch (e) { return toast('Monteure konnten nicht geladen werden: ' + e.message, 'err'); }
    const last = rows.find(x => x.user_id === me() && x.monteur_id)?.monteur_id || '';
    const sel = r?.monteur_id || last;
    const el = v34Modal(r ? 'Überstunden bearbeiten' : 'Überstunden eintragen', `<div class="ot-form">
      <label>Datum</label><input type="date" data-f="date" value="${r?.work_date || iso(new Date())}" max="${iso(new Date(Date.now() + 864e5))}">
      <div class="ot-two"><div><label>Von</label><select data-f="from">${times(r?.time_from || '')}</select></div><div><label>Bis</label><select data-f="to">${times(r?.time_to || '')}</select></div></div>
      <label>Überstunden</label><select data-f="hours">${hourOpts(r?.hours ?? '')}</select>
      <label>Monteur, der unterschreibt</label><select data-f="monteur"><option value="">– bitte wählen –</option>${list.map(m => `<option value="${m.user_id}"${m.user_id === sel ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select>
      <label>Was wurde gemacht? / Baustelle</label><textarea data-f="reason" placeholder="z. B. Baustelle PPMS – Verteiler fertig angeschlossen">${esc(r?.reason || '')}</textarea>
      <div class="v34modalactions"><button class="btn primary" data-ok>${r ? 'Speichern' : 'Eintragen & zum Unterschreiben senden'}</button></div></div>`);
    const f = k => el.querySelector(`[data-f="${k}"]`);
    const calc = () => { const a = toMin(f('from').value), b = toMin(f('to').value); if (a != null && b != null && b > a) { const h = Math.round((b - a) / 15) / 4; if (h <= 12) f('hours').value = String(h); } };
    f('from').onchange = calc; f('to').onchange = calc;
    el.querySelector('[data-ok]').onclick = async e => {
      const btn = e.currentTarget; btn.disabled = true;
      try {
        await rpc('app_ot_save', { p_id: r?.id || null, p_date: f('date').value || null, p_from: f('from').value || null, p_to: f('to').value || null, p_hours: f('hours').value ? Number(f('hours').value) : null, p_reason: f('reason').value, p_monteur: f('monteur').value || null });
        el.remove(); toast(r ? 'Gespeichert – wartet wieder auf Unterschrift.' : 'Eingetragen – der Monteur sieht es jetzt in seiner App.'); load();
      } catch (err) { btn.disabled = false; toast(err.message, 'err'); }
    };
  }
  async function del(id) {
    if (!confirm('Diesen Eintrag löschen?')) return;
    try { await rpc('app_ot_delete', { p_id: id }); toast('Gelöscht.'); load(); } catch (e) { toast(e.message, 'err'); }
  }
  async function sign(id) {
    const r = rows.find(x => x.id === id); if (!r) return;
    const url = await window.azSignature(`Überstunden ${r.user_name || ''} · ${dLabel(r.work_date)} · ${fmt(r.hours)} Std.`);
    if (!url) return;
    try { await rpc('app_ot_sign', { p_id: id, p_action: 'sign', p_signature: url, p_note: null }); toast('Unterschrieben.'); load(); } catch (e) { toast(e.message, 'err'); }
  }
  function reject(id) {
    const el = v34Modal('Überstunden ablehnen', '<div class="ot-form"><label>Grund (sieht der Azubi)</label><textarea data-n placeholder="z. B. Stunden stimmen nicht, nur 1 Std. länger"></textarea><div class="v34modalactions"><button class="btn primary" data-ok>Ablehnen</button></div></div>');
    el.querySelector('[data-ok]').onclick = async () => {
      try { await rpc('app_ot_sign', { p_id: id, p_action: 'reject', p_signature: null, p_note: el.querySelector('[data-n]').value }); el.remove(); toast('Abgelehnt.'); load(); } catch (e) { toast(e.message, 'err'); }
    };
  }

  /* ---------- PDF ---------- */
  async function pdf(uid, month) {
    const list = rows.filter(r => r.user_id === uid && r.work_date.startsWith(month) && r.status !== 'abgelehnt').sort((a, b) => a.work_date.localeCompare(b.work_date));
    if (!list.length) return toast('Keine Einträge in diesem Monat.', 'err');
    const clean = t => (typeof window.azClean === 'function' ? window.azClean(t) : String(t || '').replace(/[–—]/g, '-').replace(/[^\x20-\xff\n]/g, '?'));
    try {
      const L = await tsLoadPdfLib();
      const doc = await L.PDFDocument.create();
      const f = await doc.embedFont(L.StandardFonts.Helvetica), fb = await doc.embedFont(L.StandardFonts.HelveticaBold);
      const W = 595, H = 842, M = 40, black = L.rgb(0, 0, 0), grey = L.rgb(.4, .4, .4), line = L.rgb(.7, .7, .7);
      const COL = [{ t: 'Datum', w: 72 }, { t: 'Von–Bis', w: 62 }, { t: 'Std.', w: 36 }, { t: 'Tätigkeit / Baustelle', w: 170 }, { t: 'Monteur', w: 78 }, { t: 'Unterschrift', w: 97 }];
      let page, y;
      const wrap = (text, size, width) => { const out = []; clean(text).split('\n').forEach(p => { let cur = ''; p.split(/\s+/).filter(Boolean).forEach(w => { const t = cur ? cur + ' ' + w : w; if (f.widthOfTextAtSize(t, size) > width && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); }); return out.length ? out : ['']; };
      const head = () => {
        page = doc.addPage([W, H]); y = H - M;
        page.drawText('Überstundennachweis Auszubildende/r', { x: M, y, size: 16, font: fb }); y -= 22;
        page.drawText(clean(`Name: ${list[0].user_name || ''}`), { x: M, y, size: 10.5, font: f }); page.drawText(clean(`Monat: ${mLabel(month)}`), { x: W - M - 150, y, size: 10.5, font: f }); y -= 22;
        let x = M; COL.forEach(c => { page.drawText(clean(c.t), { x: x + 3, y, size: 8.5, font: fb, color: grey }); x += c.w; }); y -= 6;
        page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: .8, color: black });
      };
      head();
      for (const r of list) {
        const reason = wrap(r.reason, 8.5, COL[3].w - 6), mon = wrap(r.monteur_name || '', 8.5, COL[4].w - 6);
        const h = Math.max(34, Math.max(reason.length, mon.length) * 10.5 + 12);
        if (y - h < M + 70) head();
        const top = y - 12; let x = M;
        const cell = (txt, i, font) => { [].concat(txt).forEach((l, k) => page.drawText(clean(l), { x: x + 3, y: top - k * 10.5, size: 8.5, font: font || f })); x += COL[i].w; };
        cell(dLabel(r.work_date), 0); cell(r.time_from && r.time_to ? `${r.time_from}–${r.time_to}` : '–', 1); cell(fmt(r.hours), 2, fb); cell(reason, 3); cell(mon, 4);
        if (r.signature) { try { const img = await doc.embedPng(r.signature); const s = Math.min((COL[5].w - 6) / img.width, (h - 8) / img.height); page.drawImage(img, { x: x + 3, y: y - h + 4, width: img.width * s, height: img.height * s }); } catch (_) {} }
        else page.drawText('offen', { x: x + 3, y: top, size: 8.5, font: f, color: grey });
        y -= h; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: .5, color: line });
      }
      const sum = st => list.filter(r => r.status === st).reduce((a, r) => a + Number(r.hours || 0), 0);
      y -= 18; page.drawText(clean(`Summe unterschrieben: ${fmt(sum('unterschrieben'))} Std.`), { x: M, y, size: 11, font: fb });
      if (sum('offen')) { y -= 14; page.drawText(clean(`Noch nicht unterschrieben: ${fmt(sum('offen'))} Std.`), { x: M, y, size: 9.5, font: f, color: grey }); }
      y -= 50; [[M, 'Datum, Unterschrift Auszubildende/r'], [W - M - 220, 'Datum, Unterschrift Ausbilder/in']].forEach(([x, t]) => {
        page.drawLine({ start: { x, y }, end: { x: x + 220, y }, thickness: .8, color: black }); page.drawText(clean(t), { x, y: y - 12, size: 8.5, font: f, color: grey });
      });
      const bytes = await doc.save();
      const name = `Ueberstunden_${clean(list[0].user_name || 'Azubi').replace(/[^A-Za-z0-9ÄÖÜäöüß_-]+/g, '_')}_${month}.pdf`;
      const blob = new Blob([bytes], { type: 'application/pdf' }), file = new File([blob], name, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); } catch (e) { if (e.name !== 'AbortError') throw e; } }
      else { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 120000); }
    } catch (e) { toast('PDF fehlgeschlagen: ' + e.message, 'err'); }
  }

  /* ---------- Taktgeber ---------- */
  const tick = () => {
    wrapNav(); injectNav();
    const uid = me();
    if (uid !== loadedFor) { loadedFor = uid; rows = []; pending = 0; toasted = false; monteure = null; lastPoll = 0; }
    if (uid && Date.now() - lastPoll > 60000) { lastPoll = Date.now(); poll(); }
    syncLinks();
  };
  if (typeof v52Every === 'function') v52Every(tick, 1500); else setInterval(tick, 1500);
  window.addEventListener('load', tick);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') lastPoll = 0; });
})();
