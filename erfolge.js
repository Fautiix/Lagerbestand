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
  let target = null, lastCtx = null, tab = 'inv', lastPeople = [];


  /* V59: Pixel-Grafiken statt Emojis (pixel.js) */
  const PXMAP = { schluessel: 'schluessel', stempel: 'stempelkarte', blau: 'blauerzettel', notiz: 'notizblock', puenktlich: 'wecker', serie4: 'medaille_bronze', frueh: 'sonnenaufgang', wochenende: 'schild', serie12: 'medaille_silber', schreiber: 'feder', marathon: 'stiefel', nacht: 'laterne', baustellen: 'karte', serie26: 'medaille_gold', weihnacht: 'muetze', serie52: 'krone', p_schnecke: 'schnecke', p_katze: 'katze', p_biber: 'biber', p_eule: 'eule', p_drache: 'drache', holz: 'holzkiste', gold: 'goldtruhe', splitter: 'geschenk' };
  const TSWAP = { common: 'ywYg', uncommon: 'ylYL', rare: 'ycYb', epic: 'ypYP', legendary: 'yoYO' };
  function ICON(o, s) {
    s = s || 3; if (!window.PX) return o.icon || '';
    if (o.type === 'Titel') return PX.img('schild_titel', s, TSWAP[o.rarity]);
    if (o.type === 'Rahmen') return `<span class="er-frame" style="--f:${o.frame};width:${16 * s}px;height:${16 * s}px"></span>`;
    const n = PXMAP[o.id]; return n ? PX.img(n, s) : (o.icon || '');
  }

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


  /* ---------- V57b: Lootboxen (Test) ---------- */
  // Kisten verdient man durch Abgaben; Inhalt ist fest ausgewürfelt (gleiche Kiste = gleicher Inhalt).
  // Geöffnete Kisten, Splitter und Ausrüstung liegen im Test nur auf diesem Gerät.
  const LOOT = [
    { id: 't_fleiss', type: 'Titel', name: 'der Fleißige', icon: '🏷️', rarity: 'common' },
    { id: 't_kaffee', type: 'Titel', name: 'Kaffeeholer', icon: '☕', rarity: 'common' },
    { id: 't_kabel', type: 'Titel', name: 'Kabelträger', icon: '🧵', rarity: 'common' },
    { id: 'p_schnecke', type: 'Begleiter', name: 'Baustellen-Schnecke', icon: '🐌', rarity: 'common' },
    { id: 'f_holz', type: 'Rahmen', name: 'Holzrahmen', icon: '🟫', rarity: 'common', frame: '#8b5a2b' },
    { id: 't_schraube', type: 'Titel', name: 'Schraubenkönig', icon: '🔩', rarity: 'uncommon' },
    { id: 't_luester', type: 'Titel', name: 'Lüsterklemmen-Lord', icon: '🔌', rarity: 'uncommon' },
    { id: 'p_katze', type: 'Begleiter', name: 'Werkstattkatze', icon: '🐈', rarity: 'uncommon' },
    { id: 'f_bronze', type: 'Rahmen', name: 'Bronzerahmen', icon: '🥉', rarity: 'uncommon', frame: '#cd7f32' },
    { id: 't_verteiler', type: 'Titel', name: 'Herr der Verteiler', icon: '⚡', rarity: 'rare' },
    { id: 't_fluester', type: 'Titel', name: 'Kabelflüsterer', icon: '🪢', rarity: 'rare' },
    { id: 'p_biber', type: 'Begleiter', name: 'Biber Bob', icon: '🦫', rarity: 'rare' },
    { id: 'f_silber', type: 'Rahmen', name: 'Silberrahmen', icon: '🥈', rarity: 'rare', frame: '#c0c0c0' },
    { id: 't_salat', type: 'Titel', name: 'Bezwinger des Kabelsalats', icon: '🥗', rarity: 'epic' },
    { id: 'p_eule', type: 'Begleiter', name: 'Nachteule', icon: '🦉', rarity: 'epic' },
    { id: 'f_gold', type: 'Rahmen', name: 'Goldrahmen', icon: '🥇', rarity: 'epic', frame: '#ffd100' },
    { id: 't_legende', type: 'Titel', name: 'Elektrolegende', icon: '🌩️', rarity: 'legendary' },
    { id: 'p_drache', type: 'Begleiter', name: 'Mini-Drache Ampere', icon: '🐉', rarity: 'legendary' },
    { id: 'f_regenbogen', type: 'Rahmen', name: 'Regenbogenrahmen', icon: '🌈', rarity: 'legendary', frame: 'conic-gradient(#ff0040,#ff8000,#ffd100,#1eff00,#0070dd,#a335ee,#ff0040)' }
  ];
  const BOX = {
    holz: { name: 'Holzkiste', icon: '📦', w: { common: 60, uncommon: 28, rare: 10, epic: 1.8, legendary: .2 } },
    gold: { name: 'Goldene Truhe', icon: '🧰', w: { uncommon: 45, rare: 35, epic: 16, legendary: 4 } },
    splitter: { name: 'Splitterkiste', icon: '🎁', w: { common: 50, uncommon: 32, rare: 14, epic: 3.5, legendary: .5 } }
  };
  const SHARDS = { common: 1, uncommon: 2, rare: 5, epic: 10, legendary: 25 }, CRAFT = 20;
  const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function roll(uid, box) {
    const r = rng(hash(uid + '|' + box.id)), w = BOX[box.kind].w;
    const sum = Object.values(w).reduce((a, b) => a + b, 0); let x = r() * sum, rar = 'common';
    for (const [k, v] of Object.entries(w)) { if ((x -= v) < 0) { rar = k; break; } }
    const pool = LOOT.filter(l => l.rarity === rar); return pool[Math.floor(r() * pool.length)];
  }
  const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (_) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const st8 = uid => lsGet('mv-loot-' + uid, { opened: [], crafted: 0, spent: 0, eq: {} });
  function boxes(ctx, uid) {
    const list = [], subs = ctx.sheets.filter(s => s.submitted_at).sort((a, b) => a.week_start.localeCompare(b.week_start));
    let run = 0, prev = null;
    subs.forEach(s => {
      list.push({ id: 'w' + s.week_start, kind: 'holz', why: 'Stundenzettel KW ' + (typeof tsKw === 'function' ? tsKw(s.week_start) : s.week_start) + ' abgegeben', at: s.submitted_at });
      run = prev && iso(addDays(prev, 7)) === s.week_start ? run + 1 : 1; prev = s.week_start;
      if (run % 4 === 0) list.push({ id: 'g' + s.week_start, kind: 'gold', why: run + ' Wochen in Folge abgegeben', at: s.submitted_at });
    });
    const state = st8(uid);
    for (let i = 0; i < state.crafted; i++) list.push({ id: 'c' + i, kind: 'splitter', why: 'Aus ' + CRAFT + ' Splittern gebaut', at: null });
    return list;
  }
  function inventory(ctx, uid) {
    const state = st8(uid), all = boxes(ctx, uid), owned = new Map(); let shards = 0;
    all.filter(b => state.opened.includes(b.id)).forEach(b => { const it = roll(uid, b); if (owned.has(it.id)) shards += SHARDS[it.rarity]; else owned.set(it.id, it); });
    return { state, all, closed: all.filter(b => !state.opened.includes(b.id)), owned, shards: shards - state.spent };
  }
  function avatar(uid, inv) {
    const eq = inv.state.eq, f = LOOT.find(l => l.id === eq.frame), t = LOOT.find(l => l.id === eq.title), pet = LOOT.find(l => l.id === eq.pet);
    const name = (lastPeople.find(p => p.user_id === uid)?.name) || me()?.name || '';
    const ini = name.trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
    return `<div class="lb-me"><span class="lb-av" style="background:${f ? f.frame : '#3a4a60'}"><b>${esc(ini)}</b></span><div><div class="lb-name">${esc(name)}${t ? ` <span style="color:${RAR[t.rarity].color}">&lt;${esc(t.name)}&gt;</span>` : ''}</div><small class="muted">${pet ? ICON(pet, 2) + ' ' + esc(pet.name) + ' begleitet dich' : 'Noch kein Begleiter'}</small></div></div>`;
  }
  function renderLoot(el, ctx, uid) {
    const inv = inventory(ctx, uid), own = uid === me()?.user_id;
    const counts = Object.keys(BOX).map(k => [k, inv.closed.filter(b => b.kind === k).length]).filter(x => x[1]);
    el.querySelector('#erBody').innerHTML = `${avatar(uid, inv)}
      <div class="lb-row"><div><b>${inv.closed.length}</b> ungeöffnete ${inv.closed.length === 1 ? 'Kiste' : 'Kisten'} · <b>${inv.shards}</b> 💠 Splitter</div>
      ${own ? `<button type="button" class="btn small" id="lbCraft"${inv.shards >= CRAFT ? '' : ' disabled'}>🎁 Kiste bauen (${CRAFT} 💠)</button>` : ''}</div>
      ${inv.closed.length ? `<div class="lb-boxes">${counts.map(([k, n]) => `<button type="button" class="lb-box lb-${k}" data-kind="${k}"${own ? '' : ' disabled'}><span>${ICON({ id: k }, 4)}</span><b>${BOX[k].name}</b><small>${n}× · ${own ? 'Tippen zum Öffnen' : 'nur der Besitzer kann öffnen'}</small></button>`).join('')}</div>`
        : '<p class="muted">Keine Kisten mehr. Neue gibt es für jeden abgegebenen Stundenzettel – und alle 4 Wochen in Folge eine Goldene Truhe.</p>'}
      <h3 style="margin:18px 0 8px">Sammlung ${inv.owned.size} / ${LOOT.length}</h3>
      ${['Titel', 'Begleiter', 'Rahmen'].map(type => `<div class="lb-type"><small>${type}</small><div class="er-grid">${LOOT.filter(l => l.type === type).map(l => { const has = inv.owned.has(l.id), on = Object.values(inv.state.eq).includes(l.id);
        return `<button type="button" class="er-slot${has ? ' got' : ''}${on ? ' lb-on' : ''}" style="--rc:${RAR[l.rarity].color}" data-loot="${l.id}" title="${esc(has ? l.name : '???')}">${has ? ICON(l, 3) : '<span class="er-q">?</span>'}</button>`; }).join('')}</div></div>`).join('')}
      <div id="erTip"><p class="muted">Tippe auf ein gesammeltes Teil, um es anzulegen.</p></div>
      <p class="muted" style="font-size:12px;margin-top:12px">Test: Geöffnete Kisten und Ausrüstung werden nur auf diesem Gerät gespeichert. Doppelte Teile werden zu 💠 Splittern.</p>`;
    el.querySelectorAll('.lb-box').forEach(b => b.onclick = () => openBox(el, ctx, uid, b.dataset.kind));
    const cr = el.querySelector('#lbCraft'); if (cr) cr.onclick = () => { const s = st8(uid); s.spent += CRAFT; s.crafted += 1; lsSet('mv-loot-' + uid, s); renderLoot(el, ctx, uid); };
    el.querySelectorAll('[data-loot]').forEach(b => b.onclick = () => {
      const l = LOOT.find(x => x.id === b.dataset.loot), has = inv.owned.has(l.id), slot = { Titel: 'title', Begleiter: 'pet', Rahmen: 'frame' }[l.type];
      const tipEl = el.querySelector('#erTip');
      tipEl.innerHTML = `<div class="er-tip"><div class="n" style="color:${RAR[l.rarity].color}">${has ? esc(l.name) : '???'}</div><div class="w">${l.type}</div><div class="w" style="color:${RAR[l.rarity].color}">${RAR[l.rarity].name}</div>${has ? `<div class="g">Benutzen: ${inv.state.eq[slot] === l.id ? 'Ablegen' : 'Anlegen'}</div>` : '<div class="d">Noch nicht gefunden – vielleicht in der nächsten Kiste.</div>'}</div>`;
      if (has && own) { const s = st8(uid); s.eq[slot] = s.eq[slot] === l.id ? null : l.id; lsSet('mv-loot-' + uid, s); el.querySelector('.lb-me').outerHTML = avatar(uid, inventory(ctx, uid)); el.querySelectorAll('[data-loot]').forEach(x => x.classList.toggle('lb-on', Object.values(s.eq).includes(x.dataset.loot))); }
    });
  }
  function openBox(el, ctx, uid, kind) {
    const inv = inventory(ctx, uid), box = inv.closed.find(b => b.kind === kind); if (!box) return;
    const it = roll(uid, box), dup = inv.owned.has(it.id), r = RAR[it.rarity];
    const s = st8(uid); s.opened.push(box.id); lsSet('mv-loot-' + uid, s);
    const ov = document.createElement('div'); ov.className = 'lb-open'; ov.style.setProperty('--rc', r.color);
    ov.innerHTML = `<div class="lb-stage"><div class="lb-chest">${ICON({ id: kind }, 7)}</div><div class="lb-why">${esc(box.why)}</div></div>`;
    document.body.append(ov);
    try { navigator.vibrate?.([20, 60, 20, 60, 20]); } catch (_) {}
    setTimeout(() => {
      ov.querySelector('.lb-stage').innerHTML = `<div class="lb-burst"></div><div class="lb-item">${ICON(it, 7)}</div><div class="lb-rar" style="color:${r.color}">${r.name} · ${it.type}</div><div class="lb-iname" style="color:${r.color}">[${esc(it.name)}]</div>
        <div class="lb-dup">${dup ? 'Schon vorhanden → +' + SHARDS[it.rarity] + ' 💠 Splitter' : '✨ Neu in deiner Sammlung!'}</div><button type="button" class="btn primary" style="margin-top:16px">Weiter</button>`;
      try { navigator.vibrate?.(['epic', 'legendary'].includes(it.rarity) ? [80, 50, 160] : 50); } catch (_) {}
      ov.querySelector('button').onclick = () => { ov.remove(); renderLoot(el, ctx, uid); };
    }, 1400);
  }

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
.er-sel{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 12px}.er-sel select{min-width:200px;width:auto}
.er-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}.er-tabs button{border:1px solid #344b68;background:#14263d;color:#c3d6ee;border-radius:99px;padding:7px 14px;font:inherit;font-weight:700;cursor:pointer}.er-tabs button.on{background:#a335ee;border-color:#a335ee;color:#fff}
.lb-me{display:flex;gap:12px;align-items:center;margin:0 0 14px}.lb-av{width:56px;height:56px;border-radius:50%;padding:4px;display:grid;place-items:center;flex:none}.lb-av b{width:100%;height:100%;border-radius:50%;background:#14263d;display:grid;place-items:center;font-size:18px}
.lb-name{font:700 17px Georgia,serif}.lb-row{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 12px}
.lb-boxes{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.lb-box{display:flex;flex-direction:column;align-items:center;gap:4px;padding:16px 10px;border-radius:14px;border:2px solid #6b5a1e;background:radial-gradient(circle at 50% 30%,#3b3315,#14100a);color:#ffe9a8;font:inherit;cursor:pointer}
.lb-box span{font-size:44px;animation:lbBob 2.4s ease-in-out infinite}.lb-box small{color:#c9b57a}.lb-box.lb-gold{border-color:#ffd100;box-shadow:0 0 18px -4px #ffd100}.lb-box.lb-splitter{border-color:#a335ee;background:radial-gradient(circle at 50% 30%,#2e1840,#120a1a);color:#e0b8ff}
.lb-type{margin:0 0 10px}.lb-type>small{display:block;color:#9daec5;font-weight:700;margin:0 0 6px}.er-slot.lb-on{outline:3px solid #ffd100;outline-offset:2px}
.lb-open{position:fixed;inset:0;z-index:9500;background:radial-gradient(circle at 50% 40%,rgba(30,20,50,.9),rgba(0,0,0,.94));display:grid;place-items:center;text-align:center;padding:20px}
.lb-stage{position:relative;display:flex;flex-direction:column;align-items:center}.lb-chest{font-size:110px;animation:lbShake .18s linear infinite;filter:drop-shadow(0 0 30px #ffd10088)}.lb-why{color:#c9b57a;margin-top:8px}
.lb-burst{position:absolute;top:-40px;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,var(--rc) 0%,transparent 65%);opacity:.55;animation:lbBurst 1.2s ease-out both}
.lb-item{position:relative;font-size:110px;animation:lbPop .6s cubic-bezier(.2,1.6,.4,1) both;filter:drop-shadow(0 0 26px var(--rc))}.lb-rar{font:700 13px system-ui;letter-spacing:.12em;text-transform:uppercase;margin-top:6px}
.lb-iname{font:700 24px Georgia,serif;text-shadow:0 2px 10px #000}.lb-dup{color:#c3d6ee;margin-top:8px}
@keyframes lbShake{0%{transform:rotate(-6deg)}50%{transform:rotate(6deg) scale(1.04)}100%{transform:rotate(-6deg)}}
@keyframes lbBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@keyframes lbPop{0%{transform:scale(.2) rotate(-20deg);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes lbBurst{0%{transform:scale(.2);opacity:.9}100%{transform:scale(1.4);opacity:.35}}
#testbereich,#testbereich .card{font-family:ui-monospace,'SF Mono',Menlo,Consolas,monospace}
#testbereich .card{background:#18203a;border:0;border-radius:0;box-shadow:inset 0 0 0 3px #0b0d18,inset 0 0 0 6px #3a4468;clip-path:polygon(0 6px,6px 6px,6px 0,calc(100% - 6px) 0,calc(100% - 6px) 6px,100% 6px,100% calc(100% - 6px),calc(100% - 6px) calc(100% - 6px),calc(100% - 6px) 100%,6px 100%,6px calc(100% - 6px),0 calc(100% - 6px));padding:16px 14px}
#testbereich .er-head h1{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.er-badge{border-radius:0!important;font-family:ui-monospace,monospace}
.er-tabs button{border-radius:0!important;border:0!important;background:#18203a!important;color:#c3d6ee!important;box-shadow:inset 0 0 0 2px #3a4468;font:700 12px ui-monospace,monospace!important;text-transform:uppercase;padding:9px 11px!important}
.er-tabs button.on{background:#b35de0!important;color:#fff!important;box-shadow:inset 0 0 0 2px #e0b8ff}
.er-bar{border-radius:0!important;box-shadow:inset 0 0 0 2px #3a4468;padding:2px;box-sizing:content-box}.er-bar i{background:repeating-linear-gradient(90deg,#b35de0 0 6px,#f5832a 6px 8px)!important}
.er-slot{border-radius:0!important;border:0!important;background:#10162a!important;box-shadow:inset 0 0 0 3px #2a3354!important;clip-path:polygon(0 4px,4px 4px,4px 0,calc(100% - 4px) 0,calc(100% - 4px) 4px,100% 4px,100% calc(100% - 4px),calc(100% - 4px) calc(100% - 4px),calc(100% - 4px) 100%,4px 100%,4px calc(100% - 4px),0 calc(100% - 4px))}
.er-slot.got{box-shadow:inset 0 0 0 3px var(--rc),inset 0 0 0 6px #14141f!important;background:#18203a!important}
.er-slot .px{width:70%;height:auto;image-rendering:pixelated}.er-slot.lb-on{outline:3px solid #ffe45c;outline-offset:-3px}
.er-tip{border-radius:0!important;font-family:ui-monospace,monospace!important;box-shadow:inset 0 0 0 3px #6b7a99,0 10px 30px #000a!important;border:0!important}
.er-loot .i .px{width:80px;height:auto}.lb-item .px,.lb-chest .px{width:112px;height:auto;image-rendering:pixelated}
.lb-box{border-radius:0!important;clip-path:polygon(0 6px,6px 6px,6px 0,calc(100% - 6px) 0,calc(100% - 6px) 6px,100% 6px,100% calc(100% - 6px),calc(100% - 6px) calc(100% - 6px),calc(100% - 6px) 100%,6px 100%,6px calc(100% - 6px),0 calc(100% - 6px));font-family:ui-monospace,monospace}
.lb-box span .px{width:64px;height:auto}
.lb-av{border-radius:0!important;clip-path:polygon(0 6px,6px 6px,6px 0,calc(100% - 6px) 0,calc(100% - 6px) 6px,100% 6px,100% calc(100% - 6px),calc(100% - 6px) calc(100% - 6px),calc(100% - 6px) 100%,6px 100%,6px calc(100% - 6px),0 calc(100% - 6px))}.lb-av b{border-radius:0!important}
.lb-name{font-family:ui-monospace,monospace!important}
.er-loot .n,.er-loot .t,.lb-iname,.lb-rar{font-family:ui-monospace,'SF Mono',Menlo,monospace!important}
.er-frame{display:inline-block;background:var(--f);box-shadow:inset 0 0 0 4px #14141f,inset 0 0 0 8px #0000,inset 0 0 0 10px #14141f;-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);padding:10px;box-sizing:border-box;vertical-align:middle}
.lb-open{background:#0b0f1e!important}.lb-burst{border-radius:0!important;clip-path:polygon(50% 0,60% 35%,100% 50%,60% 65%,50% 100%,40% 65%,0 50%,40% 35%)}`;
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
    el.classList.add('pxui'); el.innerHTML = '<div class="card"><p class="muted">Lade …</p></div>';
    let people = [];
    try { people = await supabase('app_user_profiles?select=user_id,name&is_active=eq.true&order=name.asc'); } catch (_) {}
    lastPeople = people || [];
    const ctx = await load(uid); lastCtx = ctx;
    const items = evaluate(ctx), got = items.filter(i => i.got).length;
    const own = uid === me()?.user_id;
    el.innerHTML = `<div class="card"><div class="er-head"><div><h1>${window.PX ? PX.text('SPIELWIESE', { s: 3 }) : '🎮 Spielwiese'} <span class="er-badge">TESTBEREICH</span></h1>
      <p>Erfolge, Lootboxen, Sammelkarten &amp; Spiele – nur du als Admin siehst das.</p></div></div>
      <div class="er-sel"><label for="erWho" class="muted">Ansehen als</label><select id="erWho">${(people.length ? people : [{ user_id: uid, name: me()?.name }]).map(p => `<option value="${p.user_id}"${p.user_id === uid ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
      ${own && tab === 'inv' ? '<button type="button" class="btn small" id="erReset">Beute-Animation erneut zeigen</button>' : ''}</div>
      <div class="er-tabs">${[['inv', '🏆 Erfolge'], ['loot', '📦 Lootboxen'], ...(window.mvFunTabs || []).map(t => [t.id, t.label])].map(([k, l]) => `<button type="button" data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div id="erBody"><div><b>${got} / ${items.length}</b> Items gesammelt</div><div class="er-bar"><i style="width:${Math.round(got / items.length * 100)}%"></i></div>
      <div class="er-grid">${items.map((it, i) => `<button type="button" class="er-slot${it.got ? ' got' : ''}" style="--rc:${RAR[it.rarity].color}" data-i="${i}" aria-label="${esc(it.secret && !it.got ? 'Geheimes Item' : it.name)}">${it.secret && !it.got ? '<span class="er-q">?</span>' : ICON(it, 3)}${!it.got && it.need > 1 ? `<small>${it.have}/${it.need}</small>` : ''}</button>`).join('')}</div>
      <div id="erTip">${tip(items.find(i => i.got) || items[0])}</div>
      <p class="muted" style="margin-top:14px;font-size:12px">Hinweis: Wird aus vorhandenen Daten berechnet, deshalb gibt es auch rückwirkend Items. Bei anderen Mitarbeitern zählen nur abgegebene Stundenzettel.</p></div></div>`;
    el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
    el.querySelector('#erWho').onchange = e => { target = e.target.value; render(); };
    if (tab === 'loot') { renderLoot(el, ctx, uid); return; }
    const ext = (window.mvFunTabs || []).find(t => t.id === tab);
    if (ext) { ext.render(el.querySelector('#erBody'), { ctx, uid, own, got: items.filter(i => i.got).length }); return; }
    el.querySelectorAll('.er-slot').forEach(b => b.onclick = () => { document.getElementById('erTip').innerHTML = tip(items[+b.dataset.i]); });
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
      d.innerHTML = `<div class="i">${ICON(it, 5)}</div><div class="t">Beute erhalten!</div><div class="n">[${esc(it.name)}]</div>`;
      document.body.append(d); requestAnimationFrame(() => d.classList.add('on'));
      try { navigator.vibrate?.(it.rarity === 'legendary' ? [60, 40, 120] : 40); } catch (_) {}
      setTimeout(() => { d.classList.remove('on'); setTimeout(() => d.remove(), 400); }, 1900);
    }, 300 + k * 2300));
  }

  /* ---------- Menü & Navigation (nur Admin) ---------- */
  const NAVICON = '<svg class="v38-ic" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 15h9"/></svg>';
  function inject() {
    const more = document.querySelector('[data-more-key="statistik"]') || document.querySelector('[data-more-key="stundenzettel"]');
    if (more && !document.getElementById('erMoreLink')) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'erMoreLink'; b.hidden = true; b.dataset.erLink = '1'; b.dataset.moreKey = 'testbereich';
      b.innerHTML = NAVICON + '<span>Testbereich</span>'; b.onclick = () => { try { closeAppMore(); } catch (_) {} navigateApp('testbereich'); }; more.after(b);
    }
    const desk = document.querySelector('.desk31-link[data-desk="statistik"]') || document.querySelector('.desk31-link[data-desk="stundenzettel"]');
    if (desk && !document.getElementById('erDeskLink')) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'erDeskLink'; b.className = 'desk31-link'; b.hidden = true; b.dataset.erLink = '1'; b.dataset.desk = 'testbereich';
      b.innerHTML = NAVICON.replace(/20/g, '18') + '<span>Testbereich</span>'; b.onclick = () => (typeof desk31Navigate === 'function' ? desk31Navigate('testbereich') : navigateApp('testbereich')); desk.after(b);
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
