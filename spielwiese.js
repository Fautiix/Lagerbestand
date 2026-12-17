/* V59: Spielwiese im Testbereich (nur Admin) – komplett im Pixel-Look.
   Reiter: 🃏 Strom-Attax Sammelkarten (Album, Päckchen, Duell) · 🕹️ Spiele (Blitz-Blöcke = Tetris, Kabelschlange = Snake) · 🛒 Shop.
   ⚡ Funken kommen aus echter Arbeit (abgegebene Stundenzettel, Monteurberichte, Erfolge) + Tagesbonus, Duelle, Spiele (mit Tageslimit).
   Grafiken: pixel.js (handgezeichnete Sprites + Pixel-Schrift). Spielstand im Test nur auf diesem Gerät (localStorage). */
(function () {
  'use strict';
  if (window.__mvFun2) return;
  window.__mvFun2 = true;

  /* ---------- Hilfen ---------- */
  const esc = x => (typeof escapeHtml === 'function' ? escapeHtml(String(x ?? '')) : String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const toast = (m, k) => { if (typeof v38Toast === 'function') v38Toast(m, { kind: k || 'ok' }); else alert(m); };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rand = n => Math.floor(Math.random() * n);
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => iso(new Date());
  const wpick = w => { const e = Object.entries(w); let x = Math.random() * e.reduce((s, [, v]) => s + v, 0); for (const [k, v] of e) { if ((x -= v) < 0) return k; } return e[0][0]; };
  const vib = p => { try { navigator.vibrate?.(p); } catch (_) {} };
  const PXi = (n, s, sw, cls) => (window.PX ? PX.img(n, s, sw, cls) : '');
  const PXt = (t, o) => (window.PX ? PX.text(t, o) : esc(t));
  const RC = { common: '#f4f6fa', uncommon: '#52c75e', rare: '#59b8ff', epic: '#b35de0', legendary: '#f5832a' };

  /* ---------- Strom-Attax Sammelkarten ---------- */
  // Name|Kategorie|Seltenheit|Angriff|Abwehr|Sprite|Spruch
  const CARDS = `Schraubendreher VDE|W|b|42|58|schraubendreher|Isoliert bis 1000 V – und bis er das erste Mal als Meißel herhalten muss.
Abisolierzange|W|b|55|40|abisolierzange|Nimmt genau so viel Isolierung wie sie soll. Meistens.
Seitenschneider|W|b|62|35|seitenschneider|Schneidet alles. Auch das Kabel, das noch gebraucht wurde.
Kombizange|W|b|50|50|kombizange|Kann alles ein bisschen.
Zollstock|W|b|30|45|zollstock|Bricht immer am selben Glied.
Wasserwaage|W|b|35|55|wasserwaage|Die Blase lügt nie.
Akkuschrauber|W|b|60|45|akkuschrauber|Akku leer? Natürlich. Es ist Freitag.
Bohrhammer|W|g|78|52|bohrhammer|Der Nachbar freut sich.
Duspol|W|g|60|74|duspol|Zweipolig prüfen – die einzige Wahrheit auf der Baustelle.
Phasenprüfer|W|b|38|30|phasenpruefer|Auch „Lügenstift“ genannt. Aus gutem Grund.
Multimeter|W|g|70|70|multimeter|Misst alles außer der Geduld des Kunden.
Isolationsmessgerät|W|l|82|80|isomess|500 V Prüfspannung. Respekt.
Crimpzange|W|b|52|48|crimpzange|Klick. Sitzt.
Kabeleinzugsband|W|b|46|52|einzugsband|Wenn es durchkommt, ist der Tag gerettet.
Schlitzfräse|W|g|80|50|schlitzfraese|Staub für die ganze Etage.
Stirnlampe|W|b|40|44|stirnlampe|Für Verteiler im dunkelsten Keller.
Wärmebildkamera|W|l|76|86|waermebild|Findet jede lose Klemme.
Installationstester|W|l|84|84|installtester|Schleife, RCD, Isolation – alles in einem.
Lüsterklemme|B|b|35|40|luesterklemme|Old School. Hält ewig – oder auch nicht.
Wago-Klemme|B|b|48|56|wago|Reinstecken, fertig. Eine Revolution.
Schuko-Steckdose|B|b|45|50|schuko|Deutschlands liebstes Loch in der Wand.
Lichtschalter|B|b|40|42|lichtschalter|An. Aus. An. Aus.
Kreuzschalter|B|g|58|66|kreuzschalter|Wer ihn verdrahtet hat, kennt den Weg.
Stromstoßschalter|B|b|50|46|stromstoss|Klack … klack.
LS-Schalter B16|B|g|66|72|ls|Fliegt raus, wenn’s zu viel wird.
FI-Schalter 30 mA|B|l|74|92|fi|Lebensretter. Punkt.
Schütz|B|g|72|60|schuetz|Zieht mit einem satten Klonk an.
Bewegungsmelder|B|b|44|38|bewegungsmelder|Geht immer aus, wenn man still sitzt.
LED-Panel|B|b|52|40|ledpanel|Hell, flach, kalt.
Zählerschrank|B|g|64|80|zaehlerschrank|Hier beginnt alles.
Überspannungsschutz|B|l|70|90|ueberspannung|Blitz? Nicht mit mir.
CEE-Stecker 32 A|B|g|76|62|cee|Der Rote. Für die schweren Fälle.
Abzweigdose|B|b|38|52|abzweigdose|Innen sieht es aus wie Spaghetti.
Trafo|B|l|86|74|trafo|Macht aus viel wenig. Oder andersrum.
NYM-J 3×1,5|L|b|45|55|nym3|Das Brot-und-Butter-Kabel.
NYM-J 5×2,5|L|b|55|55|nym5|Für den Herd. Lässt sich kaum biegen.
NYY-J 5×16|L|g|74|70|nyy|Liegt in der Erde und denkt nach.
H07RN-F Gummileitung|L|g|62|72|gummi|Unverwüstlich. Fast.
Cat.7 Datenkabel|L|b|48|46|cat7|Schneller als jede WLAN-Ausrede.
Potentialausgleich|L|g|56|82|pa|Grün-gelb hält alles zusammen.
Kabeltrommel 50 m|L|b|40|60|kabeltrommel|Immer verknotet. Immer.
Erdkabel|L|l|78|84|erdkabel|Wurde schon dreimal vom Bagger gefunden.
Der Azubi|P|b|36|34|azubi|Holt Kaffee, lernt alles – und wird mal Meister.
Der Monteur|P|g|70|64|monteur|Die Lösung im Kopf, den Seitenschneider in der Tasche.
Die Monteurin|P|g|72|66|monteurin|Verlegt sauberer als jeder Plan.
Der Polier|P|g|66|76|polier|Unterschreibt den blauen Zettel. Irgendwann.
Der Bauleiter|P|l|80|78|bauleiter|Der Termin war gestern.
Die Prüferin|P|l|78|88|prueferin|Findet jeden fehlenden Schutzleiter.
Der E-Meister|P|x|92|90|emeister|Hat alles schon gesehen. Zweimal.
Der Kunde|P|b|55|30|kunde|„Kann man das nicht schnell noch …?“
Der Großhändler|P|b|42|58|haendler|Hat alles auf Lager – außer dem einen Teil.
Schmelzsicherung|X|l|80|82|schmelzsicherung|Die Ur-Sicherung. Einmal und nie wieder.
Tesla-Spule|X|x|99|70|tesla|Blitze im Wohnzimmer. Herrlich.
Edison-Glühbirne|X|x|80|88|edison|Die Erste ihrer Art.
Der goldene Schraubendreher|X|x|90|92|goldschraubendreher|Verliehen für 1000 fehlerfreie Klemmstellen.
Volta-Säule|X|x|86|86|volta|Die Urmutter aller Batterien.
Faradayscher Käfig|X|x|70|99|faraday|Drinnen ist man sicher. Immer.
Ohmsches Gesetz|X|x|95|85|ohm|U = R · I. Mehr muss man nicht wissen.`.split('\n').map((l, i) => { const [n, c, r, a, d, sp, f] = l.split('|'); return { no: i + 1, id: 'c' + (i + 1), n, c, r, a: +a, d: +d, sp, f }; });
  const CCAT = { W: ['Werkzeug', '#b9781a'], B: ['Bauteil', '#2a64c4'], L: ['Leitung', '#1d8a52'], P: ['Profi', '#b8392d'], X: ['Legende', '#7a33b8'] };
  const CRAR = { b: ['Basis', 'common'], g: ['Glanz', 'rare'], l: ['Limitiert', 'epic'], x: ['Legende', 'legendary'] };
  const SELL = { b: 10, g: 30, l: 80, x: 200 };
  const ovr = c => Math.round((c.a + c.d) / 2);
  const no3 = c => '#' + String(c.no).padStart(3, '0');

  /* ---------- Spielstand ---------- */
  let U = null, S = null, C = null, GOT = 0, BODY = null, CUR = 'cards', cardFilter = 'all';
  const GAME_CAP = 50;
  function loadState(uid) {
    let s = null; try { s = JSON.parse(localStorage.getItem('mv-fun-' + uid) || 'null'); } catch (_) {}
    const d = { spent: 0, bonus: 0, daily: null, streak: 0, cards: {}, packs: 0, welcome: false, duel: { d: null, n: 0 }, games: { d: null, earned: 0 }, hi: { tetris: 0, snake: 0 }, stats: { cw: 0, cl: 0, packs: 0, plays: 0 } };
    s = Object.assign(d, s || {});
    ['mons', 'team', 'seen', 'badges', 'energy', 'binder', 'drinks', 'xpUsed'].forEach(k => delete s[k]); // Voltlinge verworfen
    s.hi = Object.assign({ tetris: 0, snake: 0 }, s.hi || {}); s.stats = Object.assign(d.stats, s.stats || {});
    s.games = s.games || { d: null, earned: 0 };
    if (!s.welcome) { s.welcome = true; s.packs += 3; }
    return s;
  }
  const save = () => { try { localStorage.setItem('mv-fun-' + U, JSON.stringify(S)); } catch (_) {} };
  function wallet() { const sub = C.sheets.filter(s => s.submitted_at).length, rep = C.reports.length; return { funken: sub * 100 + rep * 25 + GOT * 50 + S.bonus - S.spent, sub, rep }; }
  function pay(n) { if (wallet().funken < n) { toast('Nicht genug ⚡ Funken.', 'err'); return false; } S.spent += n; save(); return true; }
  function daily() {
    if (S.daily === today()) return;
    const y = iso(new Date(Date.now() - 864e5)); S.streak = S.daily === y ? S.streak + 1 : 1;
    const add = 20 + Math.min(S.streak - 1, 6) * 5; S.bonus += add; S.daily = today(); save();
    setTimeout(() => toast(`☀️ Tagesbonus +${add} ⚡ · ${S.streak} ${S.streak === 1 ? 'Tag' : 'Tage'} in Folge`), 400);
  }
  function gameReward(value) {
    if (S.games.d !== today()) S.games = { d: today(), earned: 0 };
    const amt = Math.max(0, Math.min(GAME_CAP - S.games.earned, Math.floor(value)));
    S.games.earned += amt; S.bonus += amt; S.stats.plays++; save(); return amt;
  }

  /* ---------- Overlays ---------- */
  function overlay(cls) { const o = document.createElement('div'); o.className = 'fun-ov pxui ' + (cls || ''); document.body.append(o); document.documentElement.classList.add('fun-lock'); return o; }
  function closeOv(o) { o.remove(); if (!document.querySelector('.fun-ov')) document.documentElement.classList.remove('fun-lock'); }
  const redraw = () => { if (BODY && document.body.contains(BODY)) TABS[CUR](); };
  function strip() {
    const w = wallet(); if (S.games.d !== today()) S.games = { d: today(), earned: 0 };
    return `<div class="px-strip">${PXi('funke', 2)}<b>${w.funken}</b><span>Funken</span>${PXi('tetris', 2)}<b>${S.packs}</b><span>Päckchen</span>${PXi('schlange', 2)}<b>${S.games.earned}/${GAME_CAP}</b><span>Spiel-Funken heute</span></div>`;
  }

  /* ---------- Karten-Darstellung ---------- */
  function cardHtml(c, o = {}) {
    const [cn, cc] = CCAT[c.c], [rn, rk] = CRAR[c.r], sm = o.small;
    return `<div class="pc pc-${c.r}${sm ? ' sm' : ''}${o.cls ? ' ' + o.cls : ''}" style="--cc:${cc};--rc:${RC[rk]}" ${o.attr || ''}>
      <div class="pc-top">${PXt(no3(c), { s: sm ? 1 : 2, c: '#fff' })}<span>${rn}</span></div>
      <div class="pc-art">${PXi(c.sp, sm ? 3 : 5)}</div>
      <div class="pc-name">${esc(c.n)}</div>${sm ? '' : `<div class="pc-cat">${cn}</div>`}
      <div class="pc-stats"><span><small>ANG</small>${PXt(String(c.a), { s: sm ? 2 : 3, c: '#ffe45c' })}</span><span class="ov">${PXt(String(ovr(c)), { s: sm ? 1 : 2, c: '#14141f', sh: '' })}</span><span><small>ABW</small>${PXt(String(c.d), { s: sm ? 2 : 3, c: '#bdf3ff' })}</span></div>
      ${o.count > 1 ? `<span class="pc-cnt">×${o.count}</span>` : ''}${o.isNew ? `<span class="pc-new">${PXt('NEU', { s: 1, c: '#fff' })}</span>` : ''}</div>`;
  }
  const backHtml = () => `<div class="pc pc-back">${PXi('funke', 4)}${PXt('STROM', { s: 2, c: '#ffe45c' })}${PXt('ATTAX', { s: 2, c: '#ffe45c' })}</div>`;
  const miniCard = (c, cls, attr) => `<div class="pmini ${cls || ''}" style="--cc:${CCAT[c.c][1]};--rc:${RC[CRAR[c.r][1]]}" ${attr || ''}>${PXi(c.sp, 2)}<b>${esc(c.n)}</b><div>${PXt(String(c.a), { s: 1, c: '#ffe45c' })}${PXt(String(c.d), { s: 1, c: '#bdf3ff' })}</div></div>`;

  /* ---------- Reiter: Karten ---------- */
  function renderCards() {
    const own = CARDS.filter(c => S.cards[c.id] > 0).length;
    BODY.innerHTML = `${strip()}
      <div class="px-acts"><button type="button" class="pxbtn gold" data-open${S.packs > 0 ? '' : ' disabled'}>Päckchen öffnen (${S.packs})</button><button type="button" class="pxbtn" data-duel${own >= 5 ? '' : ' disabled'}>Karten-Duell</button></div>
      <div class="px-h">${PXt('SAMMELALBUM', { s: 2 })}<span>${own} / ${CARDS.length}</span></div><div class="px-bar"><i style="width:${own / CARDS.length * 100}%"></i></div>
      <div class="px-chips">${[['all', 'Alle'], ...Object.entries(CCAT).map(([k, [n]]) => [k, n])].map(([k, n]) => `<button type="button" data-f="${k}" class="${cardFilter === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="pc-album">${CARDS.filter(c => cardFilter === 'all' || c.c === cardFilter).map(c => S.cards[c.id] ? cardHtml(c, { small: true, count: S.cards[c.id], attr: `data-c="${c.id}"` }) : `<div class="pc sm pc-miss">${PXt(no3(c), { s: 1, c: '#5a6788', sh: '' })}${PXt('?', { s: 4, c: '#3a4468', sh: '' })}</div>`).join('')}</div>
      <p class="px-help">Päckchen gibt es im Shop. Doppelte Karten verkaufst du für ⚡ Funken. Im Duell trifft ein Angriff, wenn ANG größer ist als ABW der Abwehrkarte.</p>`;
    BODY.querySelector('[data-open]').onclick = openPack;
    BODY.querySelector('[data-duel]').onclick = duel;
    BODY.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { cardFilter = b.dataset.f; renderCards(); });
    BODY.querySelectorAll('[data-c]').forEach(b => b.onclick = () => cardDetail(b.dataset.c));
  }
  function rollPack() { const out = []; for (let i = 0; i < 5; i++) { const r = wpick(i < 4 ? { b: 78, g: 19, l: 3 } : { g: 68, l: 25, x: 7 }); const pool = CARDS.filter(c => c.r === r); out.push(pool[rand(pool.length)]); } return out; }
  async function openPack() {
    if (S.packs < 1) return;
    S.packs--; const cards = rollPack(), fresh = new Set();
    cards.forEach(c => { if (!S.cards[c.id] && !fresh.has(c.id)) fresh.add(c.id); S.cards[c.id] = (S.cards[c.id] || 0) + 1; });
    S.stats.packs++; save();
    const o = overlay('pc-ov');
    o.innerHTML = `<div class="pc-pack" data-tear><div class="pc-packin">${PXi('funke', 6)}${PXt('STROM-ATTAX', { s: 3, c: '#14141f', sh: '#ffffff' })}${PXt('SAISON 1 · 5 KARTEN', { s: 1, c: '#14141f', sh: '' })}</div><p>${PXt('ANTIPPEN ZUM AUFREISSEN', { s: 1, c: '#bdf3ff', sh: '' })}</p></div>`;
    await new Promise(r => o.querySelector('[data-tear]').onclick = r); vib(40);
    o.querySelector('.pc-pack').classList.add('tear'); await sleep(550);
    o.innerHTML = `<div class="pc-reveal">${cards.map((c, i) => `<div class="pc-flip" data-i="${i}"><div class="pc-inner"><div class="pc-face back">${backHtml()}</div><div class="pc-face front">${cardHtml(c, { isNew: fresh.has(c.id) })}</div></div></div>`).join('')}</div>
      <p class="px-help center">Tippe die Karten an, um sie umzudrehen.</p><div class="px-acts center"><button type="button" class="pxbtn alt" data-all>Alle aufdecken</button><button type="button" class="pxbtn gold" data-done hidden>Fertig</button></div>`;
    let n = 0;
    const flip = f => { if (f.classList.contains('on')) return; f.classList.add('on'); n++; const c = cards[+f.dataset.i]; if (c.r === 'x' || c.r === 'l') { vib([50, 40, 160]); f.classList.add('wow'); } else vib(15); if (n === cards.length) { o.querySelector('[data-done]').hidden = false; o.querySelector('[data-all]').hidden = true; } };
    o.querySelectorAll('.pc-flip').forEach(f => f.onclick = () => flip(f));
    o.querySelector('[data-all]').onclick = async () => { for (const f of o.querySelectorAll('.pc-flip')) { flip(f); await sleep(260); } };
    o.querySelector('[data-done]').onclick = () => { closeOv(o); redraw(); };
  }
  function cardDetail(id) {
    const c = CARDS.find(x => x.id === id), o = overlay('pc-ov');
    const draw = () => {
      const n = S.cards[id] || 0;
      o.innerHTML = `<div class="pc-detail">${cardHtml(c, { count: n })}<p class="pc-flav">„${esc(c.f)}“</p><p class="px-help center">Im Besitz: ${n}× · Gesamtwert ${ovr(c)}</p>
        <div class="px-acts center">${n > 1 ? `<button type="button" class="pxbtn alt" data-sell>Doppelte verkaufen +${SELL[c.r]} ⚡</button>` : ''}<button type="button" class="pxbtn" data-x>Schließen</button></div></div>`;
      o.querySelector('[data-x]').onclick = () => { closeOv(o); redraw(); };
      const s = o.querySelector('[data-sell]'); if (s) s.onclick = () => { if ((S.cards[id] || 0) < 2) return; S.cards[id]--; S.bonus += SELL[c.r]; save(); toast(`+${SELL[c.r]} ⚡ Funken`); draw(); };
    };
    draw();
  }
  function foeDeck(diff) {
    const mix = { leicht: ['b', 'b', 'b', 'b', 'b'], mittel: ['b', 'b', 'b', 'g', 'g'], schwer: ['g', 'g', 'l', 'l', 'x'] }[diff], used = new Set();
    return mix.map(r => { const pool = CARDS.filter(c => c.r === r && !used.has(c.id)); const c = pool[rand(pool.length)]; used.add(c.id); return c; });
  }
  async function duel() {
    const o = overlay('pc-ov');
    const DIFF = [['leicht', 'Azubi-Truppe', 25, 'azubi'], ['mittel', 'Monteur-Team', 50, 'monteur'], ['schwer', 'Meister-Elf', 100, 'emeister']];
    o.innerHTML = `<div class="px-panel"><button type="button" class="pxbtn alt px-x" data-x>✕</button>${PXt('KARTEN-DUELL', { s: 3 })}
      <p class="px-help">5 Runden. Erst greifst du an, dann der Gegner. Ein Angriff trifft, wenn ANG größer ist als ABW. Jede Karte greift einmal an und wehrt einmal ab – plane gut!</p>
      <div class="du-diff">${DIFF.map(([k, n, r, sp]) => `<button type="button" class="pxbtn alt" data-d="${k}">${PXi(sp, 2)}<span>${n}</span><small>+${r} ⚡</small></button>`).join('')}</div></div>`;
    const diff = await new Promise(r => { o.querySelectorAll('[data-d]').forEach(b => b.onclick = () => r(b.dataset.d)); o.querySelector('[data-x]').onclick = () => r(null); });
    if (!diff) { closeOv(o); return; }
    const owned = CARDS.filter(c => S.cards[c.id]).sort((x, y) => ovr(y) - ovr(x)); const sel = new Set(owned.slice(0, 5).map(c => c.id));
    const go = await new Promise(r => {
      const draw = () => {
        o.innerHTML = `<div class="px-panel"><button type="button" class="pxbtn alt px-x" data-x>✕</button>${PXt('AUFSTELLUNG', { s: 3 })}<p class="px-help">Wähle 5 Karten (${sel.size} / 5). Vorschlag: deine stärksten.</p>
          <div class="pc-album">${owned.map(c => cardHtml(c, { small: true, cls: sel.has(c.id) ? 'sel' : '', attr: `data-c="${c.id}"` })).join('')}</div>
          <div class="px-acts center"><button type="button" class="pxbtn gold" data-go${sel.size === 5 ? '' : ' disabled'}>Duell starten</button></div></div>`;
        o.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const id = b.dataset.c; if (sel.has(id)) sel.delete(id); else if (sel.size < 5) sel.add(id); draw(); });
        o.querySelector('[data-go]').onclick = () => r(true); o.querySelector('[data-x]').onclick = () => r(false);
      };
      draw();
    });
    if (!go) { closeOv(o); return; }
    const mk = c => ({ c, au: false, du: false });
    const me = [...sel].map(id => mk(CARDS.find(c => c.id === id))), foe = foeDeck(diff).map(mk);
    let my = 0, their = 0, round = 1;
    const score = () => `<div class="du-score"><span>DU ${PXt(String(my), { s: 3, c: '#52c75e' })}</span>${PXt(`RUNDE ${Math.min(round, 5)}/5`, { s: 2, c: '#fff' })}<span>${PXt(String(their), { s: 3, c: '#e5414b' })} GEGNER</span></div>`;
    const board = (prompt, incoming, role) => `<div class="du-board">${score()}
      <div class="du-foe">${foe.map(f => `<div class="du-back${f.au && f.du ? ' used' : ''}">${f.au || f.du ? PXi(f.c.sp, 2) : PXi('funke', 2)}</div>`).join('')}</div>
      ${incoming ? `<div class="du-in">${cardHtml(incoming, { small: true })}</div>` : ''}
      <p class="du-prompt">${esc(prompt)}</p>
      <div class="du-hand">${me.map((h, i) => miniCard(h.c, h[role] ? 'used' : '', `data-h="${i}"`)).join('')}</div>
      <p class="px-help center">Ausgegraut = hat schon ${role === 'au' ? 'angegriffen' : 'abgewehrt'}</p></div>`;
    const choose = (prompt, role, incoming) => new Promise(r => { o.innerHTML = board(prompt, incoming, role); o.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { const h = me[+b.dataset.h]; if (!h[role]) r(h); }); });
    const clash = async (att, def, hit, mineAtt) => {
      o.innerHTML = `<div class="du-board">${score()}
        <div class="du-clash"><div>${cardHtml(att, { small: true })}<small>${mineAtt ? 'Dein Angriff' : 'Gegner greift an'}</small></div><span class="du-vs">${PXt(String(att.a), { s: 2, c: '#ffe45c' })}${PXt('VS', { s: 2, c: '#fff' })}${PXt(String(def.d), { s: 2, c: '#bdf3ff' })}</span><div>${cardHtml(def, { small: true })}<small>${mineAtt ? 'Gegner wehrt ab' : 'Deine Abwehr'}</small></div></div>
        <div class="du-result">${PXt(hit ? 'TREFFER!' : 'ABGEWEHRT!', { s: 4, c: (hit === mineAtt) ? '#52c75e' : '#e5414b' })}</div></div>`;
      vib(hit ? [30, 30, 60] : 20); await sleep(1700);
    };
    const aiDefend = att => { const av = foe.filter(f => !f.du); if (diff === 'leicht') return av[rand(av.length)]; const ok = av.filter(f => f.c.d >= att).sort((x, y) => x.c.d - y.c.d); return ok[0] || av.sort((x, y) => x.c.d - y.c.d)[0]; };
    const aiAttack = () => { const av = foe.filter(f => !f.au).sort((x, y) => y.c.a - x.c.a); if (diff === 'leicht') return av[rand(av.length)]; return av[diff === 'mittel' ? rand(Math.min(2, av.length)) : 0]; };
    for (round = 1; round <= 5; round++) {
      const atk = await choose(`Runde ${round}: Wähle deinen Angreifer`, 'au');
      const def = aiDefend(atk.c.a); atk.au = true; def.du = true;
      const h1 = atk.c.a > def.c.d; if (h1) my++; await clash(atk.c, def.c, h1, true);
      const fa = aiAttack(); fa.au = true;
      const md = await choose(`${fa.c.n} greift an (ANG ${fa.c.a}) – wähle deinen Verteidiger`, 'du', fa.c);
      md.du = true; const h2 = fa.c.a > md.c.d; if (h2) their++; await clash(fa.c, md.c, h2, false);
    }
    const win = my > their, draw = my === their, base = DIFF.find(d => d[0] === diff)[2];
    if (S.duel.d !== today()) S.duel = { d: today(), n: 0 };
    const factor = S.duel.n >= 5 ? 0.2 : 1, funken = Math.round(base * factor * (win ? 1 : draw ? 0.3 : 0));
    if (win || draw) S.duel.n++; if (win) S.stats.cw++; else if (!draw) S.stats.cl++;
    S.bonus += funken; save();
    o.innerHTML = `<div class="px-panel center">${PXi(win ? 'krone' : draw ? 'schild' : 'abzweigdose', 6)}${PXt(win ? 'SIEG!' : draw ? 'UNENTSCHIEDEN' : 'NIEDERLAGE', { s: 4, c: win ? '#ffe45c' : '#fff' })}
      <p>${PXt(`${my} : ${their}`, { s: 5, c: '#ffe45c' })}</p>${funken ? `<p class="px-gain">+${funken} ⚡ Funken</p>` : ''}${factor < 1 && (win || draw) ? '<p class="px-help">Ab dem 6. Duell am Tag gibt es weniger Funken.</p>' : ''}
      <p class="px-help">Duell-Bilanz: ${S.stats.cw} ${S.stats.cw === 1 ? 'Sieg' : 'Siege'} · ${S.stats.cl} ${S.stats.cl === 1 ? 'Niederlage' : 'Niederlagen'}</p><button type="button" class="pxbtn gold">Weiter</button></div>`;
    await new Promise(r => o.querySelector('button').onclick = r); closeOv(o); redraw();
  }

  /* ---------- Reiter: Spiele ---------- */
  function renderGames() {
    const left = GAME_CAP - (S.games.d === today() ? S.games.earned : 0);
    BODY.innerHTML = `${strip()}
      <div class="pg-list">
        <div class="px-panel pg-card">${PXi('tetris', 4)}<div>${PXt('BLITZ-BLÖCKE', { s: 2 })}<small>Der Klassiker: Leitungen stapeln, volle Reihen verschwinden. Jede volle Reihe ist eine verlegte Leitung.</small><small>Rekord: <b>${S.hi.tetris}</b></small></div><button type="button" class="pxbtn gold" data-g="tetris">Spielen</button></div>
        <div class="px-panel pg-card">${PXi('schlange', 4)}<div>${PXt('KABELSCHLANGE', { s: 2 })}<small>Snake auf der Baustelle: Sammle Wago-Klemmen, werde länger – aber kein Kurzschluss!</small><small>Rekord: <b>${S.hi.snake}</b></small></div><button type="button" class="pxbtn gold" data-g="snake">Spielen</button></div>
      </div>
      <p class="px-help">Pro Tag gibt es bis zu ${GAME_CAP} ⚡ Funken aus Spielen (heute noch ${left}). Die meisten Funken bringt weiterhin die echte Arbeit.</p>`;
    BODY.querySelector('[data-g="tetris"]').onclick = () => tetris();
    BODY.querySelector('[data-g="snake"]').onclick = () => snake();
  }
  // gemeinsame Spiel-Hülle: Kopfzeile, Spielfeld, Steuerung, Ende-Bildschirm
  function gameShell(title, sprite) {
    const o = overlay('gm-ov');
    o.innerHTML = `<div class="gm"><div class="gm-head"><button type="button" class="pxbtn alt" data-x>✕</button>${PXi(sprite, 2)}${PXt(title, { s: 2 })}<button type="button" class="pxbtn alt" data-p>II</button></div>
      <div class="gm-hud"></div><div class="gm-stage"><canvas class="gm-cv"></canvas><div class="gm-side"></div><div class="gm-msg" hidden></div></div><div class="gm-ctl"></div></div>`;
    return o;
  }
  function endScreen(o, title, score, key, value, again) {
    const best = Math.max(S.hi[key] || 0, score), rec = score > (S.hi[key] || 0) && score > 0; S.hi[key] = best;
    const got = gameReward(value); save();
    const m = o.querySelector('.gm-msg'); m.hidden = false; m.onclick = null;
    m.innerHTML = `<div class="px-panel center">${PXt(title, { s: 3, c: '#e5414b' })}<p>${PXt(String(score), { s: 5, c: '#ffe45c' })}</p>${rec ? `<p>${PXt('NEUER REKORD!', { s: 2, c: '#52c75e' })}</p>` : `<p class="px-help">Rekord: ${best}</p>`}
      ${got ? `<p class="px-gain">+${got} ⚡ Funken</p>` : `<p class="px-help">${S.games.earned >= GAME_CAP ? 'Spiel-Funken für heute ausgeschöpft.' : 'Noch keine Funken – weiter üben!'}</p>`}
      <div class="px-acts center"><button type="button" class="pxbtn gold" data-again>Nochmal</button><button type="button" class="pxbtn alt" data-back>Zurück</button></div></div>`;
    vib([60, 40, 60]);
    m.querySelector('[data-again]').onclick = again;
    m.querySelector('[data-back]').onclick = () => o.querySelector('[data-x]').click();
  }
  function fitCanvas(cv, w, h) { const r = Math.min(window.devicePixelRatio || 1, 3); cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.style.width = w + 'px'; cv.style.height = h + 'px'; const x = cv.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.imageSmoothingEnabled = false; return x; }
  function holdBtn(b, fn, rep) {
    let t1 = null, t2 = null;
    const stop = () => { clearTimeout(t1); clearInterval(t2); t1 = t2 = null; };
    b.addEventListener('pointerdown', e => { e.preventDefault(); fn(); vib(8); if (rep) t1 = setTimeout(() => { t2 = setInterval(fn, rep); }, 170); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, stop));
  }

  /* ----- Blitz-Blöcke (Tetris) ----- */
  const TPIECES = {
    I: ['....', 'IIII', '....', '....'], O: ['OO', 'OO'], T: ['.T.', 'TTT', '...'], S: ['.SS', 'SS.', '...'],
    Z: ['ZZ.', '.ZZ', '...'], J: ['J..', 'JJJ', '...'], L: ['..L', 'LLL', '...']
  };
  // Leitungsfarben: braun, gold, blau, grün-gelb, rot, schwarz, orange
  const TCOL = { I: ['#a2683a', '#d29a62', '#5f3a1e'], O: ['#f0a52c', '#ffe45c', '#b9521a'], T: ['#2e6ad1', '#59b8ff', '#1c3d85'], S: ['#52c75e', '#bff05a', '#24804a'], Z: ['#e5414b', '#ff8fb8', '#9b2433'], J: ['#454a5e', '#7a8296', '#14141f'], L: ['#f5832a', '#ffb066', '#b9521a'] };
  function drawBlock(x, k, px, py, cs, ghost) {
    const [base, hi, lo] = TCOL[k], u = Math.max(2, Math.round(cs / 8));
    if (ghost) { x.fillStyle = base + '55'; x.fillRect(px + u, py + u, cs - 2 * u, cs - 2 * u); return; }
    x.fillStyle = '#14141f'; x.fillRect(px, py, cs, cs);
    x.fillStyle = base; x.fillRect(px + 1, py + 1, cs - 2, cs - 2);
    x.fillStyle = hi; x.fillRect(px + 1, py + 1, cs - 2, u); x.fillRect(px + 1, py + 1, u, cs - 2);
    x.fillStyle = lo; x.fillRect(px + 1, py + cs - 1 - u, cs - 2, u); x.fillRect(px + cs - 1 - u, py + 1, u, cs - 2);
    if (k === 'S') { x.fillStyle = '#ffe45c'; for (let i = 0; i < 3; i++) x.fillRect(px + u + i * 2 * u, py + cs / 2 - u / 2, u, u); }
    x.fillStyle = '#ffffff55'; x.fillRect(px + u + 1, py + u + 1, u, u);
  }
  function tetris() {
    const o = gameShell('BLITZ-BLÖCKE', 'tetris'), cv = o.querySelector('.gm-cv'), side = o.querySelector('.gm-side'), hud = o.querySelector('.gm-hud');
    const COLS = 10, ROWS = 20;
    const cs = Math.max(14, Math.floor(Math.min((window.innerWidth - 120) / COLS, (window.innerHeight - 290) / ROWS, 30)));
    const x = fitCanvas(cv, COLS * cs, ROWS * cs);
    side.innerHTML = `${PXt('NÄCHSTER', { s: 1, c: '#bdf3ff', sh: '' })}<canvas class="gm-next"></canvas>`;
    const nc = Math.max(10, Math.round(cs * 0.7)), nx = fitCanvas(side.querySelector('canvas'), nc * 4, nc * 3);
    o.querySelector('.gm-ctl').innerHTML = `<button type="button" class="pxbtn alt" data-k="l">◀</button><button type="button" class="pxbtn alt" data-k="d">▼</button><button type="button" class="pxbtn alt" data-k="r">▶</button><button type="button" class="pxbtn" data-k="u">⟳</button><button type="button" class="pxbtn gold" data-k="h">⤓</button>`;
    let grid, bag, cur, next, score, lines, level, acc, last, raf, paused, over, flash;
    const shape = k => TPIECES[k].map(r => r.split(''));
    const rot = m => m[0].map((_, i) => m.map(r => r[i]).reverse());
    const refill = () => { const b = Object.keys(TPIECES); for (let i = b.length - 1; i > 0; i--) { const j = rand(i + 1); [b[i], b[j]] = [b[j], b[i]]; } bag.push(...b); };
    const take = () => { if (bag.length < 2) refill(); const k = bag.shift(); const m = shape(k); return { k, m, r: k === 'I' ? -1 : 0, c: Math.floor((COLS - m[0].length) / 2) }; };
    const fits = (m, r, c) => m.every((row, i) => row.every((v, j) => v === '.' || (c + j >= 0 && c + j < COLS && r + i < ROWS && (r + i < 0 || !grid[r + i][c + j]))));
    const speed = () => Math.max(70, Math.round(800 * Math.pow(0.85, level - 1)));
    const busy = () => paused || over || !!flash;
    function reset() { grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0)); bag = []; score = 0; lines = 0; level = 1; acc = 0; last = 0; paused = false; over = false; flash = null; cur = take(); next = take(); o.querySelector('.gm-msg').hidden = true; hudDraw(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
    function hudDraw() { hud.innerHTML = `<span>${PXt('PUNKTE', { s: 1, c: '#bdf3ff', sh: '' })}${PXt(String(score), { s: 2 })}</span><span>${PXt('REIHEN', { s: 1, c: '#bdf3ff', sh: '' })}${PXt(String(lines), { s: 2 })}</span><span>${PXt('LEVEL', { s: 1, c: '#bdf3ff', sh: '' })}${PXt(String(level), { s: 2 })}</span><span>${PXt('REKORD', { s: 1, c: '#bdf3ff', sh: '' })}${PXt(String(S.hi.tetris), { s: 2 })}</span>`; }
    function lock() {
      cur.m.forEach((row, i) => row.forEach((v, j) => { if (v !== '.' && cur.r + i >= 0) grid[cur.r + i][cur.c + j] = cur.k; }));
      if (cur.m.some((row, i) => row.some(v => v !== '.') && cur.r + i < 0)) return gameOver();
      const full = grid.map((row, i) => row.every(Boolean) ? i : -1).filter(i => i >= 0);
      if (full.length) {
        flash = { rows: full, t: 0 }; vib(full.length === 4 ? [40, 30, 40, 30, 120] : 30);
        score += [0, 40, 100, 300, 1200][full.length] * level; lines += full.length; level = 1 + Math.floor(lines / 10);
        if (full.length === 4) toast('⚡ Vierfach! Ganze Leitung verlegt!');
      }
      cur = next; next = take(); hudDraw();
      if (!fits(cur.m, cur.r, cur.c)) gameOver();
    }
    function clearFlash() { const keep = grid.filter((_, i) => !flash.rows.includes(i)); while (keep.length < ROWS) keep.unshift(Array(COLS).fill(0)); grid = keep; flash = null; }
    const move = dc => { if (!busy() && fits(cur.m, cur.r, cur.c + dc)) { cur.c += dc; draw(); } };
    const soft = () => { if (busy()) return; if (fits(cur.m, cur.r + 1, cur.c)) { cur.r++; score += 1; hudDraw(); } else lock(); acc = 0; draw(); };
    const hard = () => { if (busy()) return; let n = 0; while (fits(cur.m, cur.r + 1, cur.c)) { cur.r++; n++; } score += n * 2; vib(20); lock(); acc = 0; hudDraw(); draw(); };
    const turn = () => { if (busy()) return; const m = rot(cur.m); for (const dc of [0, -1, 1, -2, 2]) if (fits(m, cur.r, cur.c + dc)) { cur.m = m; cur.c += dc; draw(); return; } };
    function draw() {
      x.fillStyle = '#0b0f1e'; x.fillRect(0, 0, COLS * cs, ROWS * cs);
      x.fillStyle = '#1a2240'; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) x.fillRect(c * cs + cs / 2 - 1, r * cs + cs / 2 - 1, 2, 2);
      grid.forEach((row, r) => row.forEach((k, c) => { if (k) drawBlock(x, k, c * cs, r * cs, cs); }));
      if (flash) { x.fillStyle = Math.floor(flash.t / 60) % 2 ? '#ffffff' : '#ffe45c'; flash.rows.forEach(r => x.fillRect(0, r * cs, COLS * cs, cs)); }
      else if (!over) {
        let g = cur.r; while (fits(cur.m, g + 1, cur.c)) g++;
        cur.m.forEach((row, i) => row.forEach((v, j) => { if (v !== '.' && g + i >= 0) drawBlock(x, cur.k, (cur.c + j) * cs, (g + i) * cs, cs, true); }));
        cur.m.forEach((row, i) => row.forEach((v, j) => { if (v !== '.' && cur.r + i >= 0) drawBlock(x, cur.k, (cur.c + j) * cs, (cur.r + i) * cs, cs); }));
      }
      nx.fillStyle = '#0b0f1e'; nx.fillRect(0, 0, nc * 4, nc * 3);
      const m = next.m.filter(r => r.some(v => v !== '.')), ox = (4 - m[0].length) / 2 * nc, oy = (3 - m.length) / 2 * nc;
      m.forEach((row, i) => row.forEach((v, j) => { if (v !== '.') drawBlock(nx, next.k, ox + j * nc, oy + i * nc, nc); }));
    }
    function loop(t) {
      if (!document.body.contains(o)) return;
      const dt = last ? Math.min(100, t - last) : 0; last = t;
      if (!paused && !over) {
        if (flash) { flash.t += dt; if (flash.t > 300) clearFlash(); }
        else { acc += dt; if (acc >= speed()) { acc = 0; if (fits(cur.m, cur.r + 1, cur.c)) cur.r++; else lock(); } }
        draw();
      }
      raf = requestAnimationFrame(loop);
    }
    function gameOver() { over = true; draw(); endScreen(o, 'GAME OVER', score, 'tetris', score / 100, reset); }
    // Steuerung: Knöpfe, Wischen, Tastatur
    const map = { l: () => move(-1), r: () => move(1), d: soft, u: turn, h: hard };
    o.querySelectorAll('[data-k]').forEach(b => holdBtn(b, map[b.dataset.k], ['l', 'r', 'd'].includes(b.dataset.k) ? 55 : 0));
    let sx = 0, sy = 0, st = 0, moved = 0, dropped = false;
    cv.addEventListener('pointerdown', e => { e.preventDefault(); sx = e.clientX; sy = e.clientY; st = Date.now(); moved = 0; dropped = false; });
    cv.addEventListener('pointermove', e => { if (!st) return; const dx = e.clientX - sx; const steps = Math.trunc(dx / (cs * 0.9)); while (moved < steps) { move(1); moved++; } while (moved > steps) { move(-1); moved--; } const dy = e.clientY - sy; if (!dropped && dy > cs * 3 && Date.now() - st < 300) { dropped = true; hard(); } });
    cv.addEventListener('pointerup', e => { if (!st) return; const dx = Math.abs(e.clientX - sx), dy = e.clientY - sy; if (dx < 10 && Math.abs(dy) < 10 && Date.now() - st < 300) turn(); else if (!dropped && dy > cs * 1.5 && dx < cs) soft(); st = 0; });
    const key = e => { if (!document.body.contains(o)) return document.removeEventListener('keydown', key); const k = { ArrowLeft: 'l', ArrowRight: 'r', ArrowDown: 'd', ArrowUp: 'u', ' ': 'h' }[e.key]; if (k) { e.preventDefault(); map[k](); } if (e.key === 'p' || e.key === 'P') o.querySelector('[data-p]').click(); };
    document.addEventListener('keydown', key);
    o.querySelector('[data-p]').onclick = () => { if (over) return; paused = !paused; const m = o.querySelector('.gm-msg'); m.hidden = !paused; m.innerHTML = paused ? `<div class="px-panel center">${PXt('PAUSE', { s: 4 })}<p class="px-help">Antippen zum Weiterspielen</p></div>` : ''; m.onclick = paused ? () => o.querySelector('[data-p]').click() : null; };
    const vis = () => { if (document.hidden && !paused && !over) o.querySelector('[data-p]').click(); };
    document.addEventListener('visibilitychange', vis);
    o.querySelector('[data-x]').onclick = () => { cancelAnimationFrame(raf); over = true; document.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', vis); closeOv(o); redraw(); };
    reset();
  }

  /* ----- Kabelschlange (Snake) ----- */
  const MINI = {
    plug: ['kkkkkk..', 'kgwggk..', 'kgggGkgg', 'kgggGk..', 'kgggGk..', 'kgggGkgg', 'kGGGGk..', 'kkkkkk..'],
    wago: ['........', '.k.k.k..', 'kokokok.', 'kokokok.', 'kkkkkkk.', 'kxkxkxk.', 'kgggggk.', 'kkkkkkk.'],
    gold: ['....kk..', '...kyk..', '..kyk...', '.kyyyyk.', '...kyk..', '..kyk...', '.kyk....', '.kk.....']
  };
  const rotMini = (m, times) => { let g = m.map(r => r.split('')); for (let t = 0; t < times; t++) g = g[0].map((_, i) => g.map(r => r[i]).reverse()); return g.map(r => r.join('')); };
  function drawMini(x, name, cx, cy, cs, rot) {
    const m = rotMini(MINI[name], rot || 0), u = Math.max(1, Math.floor(cs / 9)), off = Math.round((cs - 8 * u) / 2);
    m.forEach((row, j) => [...row].forEach((ch, i) => { const col = window.PX && PX.PAL[ch]; if (col) { x.fillStyle = col; x.fillRect(Math.round(cx + off + i * u), Math.round(cy + off + j * u), u, u); } }));
  }
  function snake() {
    const o = gameShell('KABELSCHLANGE', 'schlange'), cv = o.querySelector('.gm-cv'), hud = o.querySelector('.gm-hud');
    o.querySelector('.gm-side').remove();
    const N = 15, cs = Math.max(14, Math.floor(Math.min(window.innerWidth - 28, window.innerHeight - 330, 480) / N));
    const x = fitCanvas(cv, N * cs, N * cs);
    o.querySelector('.gm-ctl').classList.add('pad');
    o.querySelector('.gm-ctl').innerHTML = `<span></span><button type="button" class="pxbtn alt" data-k="u">▲</button><span></span><button type="button" class="pxbtn alt" data-k="l">◀</button><button type="button" class="pxbtn alt" data-k="d">▼</button><button type="button" class="pxbtn alt" data-k="r">▶</button>`;
    const DIR = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }, ROT = { r: 0, d: 1, l: 2, u: 3 };
    let body, dir, queue, food, gold, eaten, score, timer, over, paused, tick, sparks;
    const free = () => { let p; do { p = [rand(N), rand(N)]; } while (body.some(b => b[0] === p[0] && b[1] === p[1]) || (food && food[0] === p[0] && food[1] === p[1])); return p; };
    function reset() { body = [[7, 7], [6, 7], [5, 7], [4, 7]]; dir = 'r'; queue = []; food = null; food = free(); gold = null; eaten = 0; score = 0; over = false; paused = false; tick = 170; sparks = null; o.querySelector('.gm-msg').hidden = true; hudDraw(); draw(); clearTimeout(timer); timer = setTimeout(step, 600); }
    function hudDraw() { hud.innerHTML = `<span>${PXt('PUNKTE', { s: 1, c: '#bdf3ff', sh: '' })}${PXt(String(score), { s: 2 })}</span><span>${PXt('LÄNGE', { s: 1, c: '#bdf3ff', sh: '' })}${PXt(String(body.length), { s: 2 })}</span><span>${PXt('REKORD', { s: 1, c: '#bdf3ff', sh: '' })}${PXt(String(S.hi.snake), { s: 2 })}</span>`; }
    function turn(d) { const lastD = queue.length ? queue[queue.length - 1] : dir; if (d === lastD || (DIR[d][0] === -DIR[lastD][0] && DIR[d][1] === -DIR[lastD][1])) return; if (queue.length < 2) queue.push(d); }
    function step() {
      if (!document.body.contains(o) || over) return;
      if (paused) { timer = setTimeout(step, 150); return; }
      if (queue.length) dir = queue.shift();
      const h = [body[0][0] + DIR[dir][0], body[0][1] + DIR[dir][1]];
      if (h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N || body.slice(0, -1).some(b => b[0] === h[0] && b[1] === h[1])) return die(h);
      body.unshift(h);
      if (food && h[0] === food[0] && h[1] === food[1]) { eaten++; score += 10; vib(15); food = free(); tick = Math.max(75, tick - 4); if (eaten % 5 === 0 && !gold) gold = { p: free(), t: Date.now() + 6000 }; }
      else if (gold && h[0] === gold.p[0] && h[1] === gold.p[1]) { score += 50; vib([30, 30, 60]); gold = null; body.push(body[body.length - 1]); }
      else body.pop();
      if (gold && Date.now() > gold.t) gold = null;
      hudDraw(); draw(); timer = setTimeout(step, tick);
    }
    async function die(h) {
      over = true; sparks = h; vib([80, 40, 120]);
      for (let i = 0; i < 6; i++) { draw(i % 2 === 0); await sleep(90); }
      if (document.body.contains(o)) endScreen(o, 'KURZSCHLUSS!', score, 'snake', score / 10, reset);
    }
    function draw(boom) {
      x.fillStyle = '#16240f'; x.fillRect(0, 0, N * cs, N * cs);
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if ((r + c) % 2) { x.fillStyle = '#1b2b13'; x.fillRect(c * cs, r * cs, cs, cs); }
      if (food) drawMini(x, 'wago', food[0] * cs, food[1] * cs, cs);
      if (gold && (gold.t - Date.now() > 2000 || Math.floor(Date.now() / 150) % 2)) drawMini(x, 'gold', gold.p[0] * cs, gold.p[1] * cs, cs);
      const w = Math.round(cs * 0.56), hw = Math.round((cs - w) / 2);
      const seg = (b, col, pad) => { x.fillStyle = col; x.fillRect(b[0] * cs + hw - pad, b[1] * cs + hw - pad, w + 2 * pad, w + 2 * pad); };
      const link = (a, b, col, pad) => { x.fillStyle = col; const lx = Math.min(a[0], b[0]) * cs + hw - pad, ly = Math.min(a[1], b[1]) * cs + hw - pad; x.fillRect(lx, ly, (Math.abs(a[0] - b[0]) * cs) + w + 2 * pad, (Math.abs(a[1] - b[1]) * cs) + w + 2 * pad); };
      for (const [col, pad] of [['#14141f', 2], ['#b3bccc', 0]]) { for (let i = 1; i < body.length; i++) { link(body[i - 1], body[i], col, pad); seg(body[i], col, pad); } }
      x.fillStyle = '#f4f6fa'; for (let i = 1; i < body.length; i++) { const b = body[i]; x.fillRect(b[0] * cs + hw + 2, b[1] * cs + hw + 2, Math.max(2, Math.round(w / 5)), Math.max(2, Math.round(w / 5))); }
      const tail = body[body.length - 1]; x.fillStyle = '#f0a860'; x.fillRect(tail[0] * cs + Math.round(cs / 2) - 3, tail[1] * cs + Math.round(cs / 2) - 3, 6, 6);
      drawMini(x, 'plug', body[0][0] * cs, body[0][1] * cs, cs, ROT[dir]);
      if (boom && sparks) { const cx = Math.max(0, Math.min(N - 1, sparks[0])) * cs + cs / 2, cy = Math.max(0, Math.min(N - 1, sparks[1])) * cs + cs / 2; x.fillStyle = '#ffe45c'; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; x.fillRect(Math.round(cx + Math.cos(a) * cs * 0.8) - 2, Math.round(cy + Math.sin(a) * cs * 0.8) - 2, 4, 4); } x.fillStyle = '#ffffff'; x.fillRect(Math.round(cx) - 4, Math.round(cy) - 4, 8, 8); }
    }
    o.querySelectorAll('[data-k]').forEach(b => holdBtn(b, () => turn(b.dataset.k), 0));
    let sx = null, sy = null;
    cv.addEventListener('pointerdown', e => { e.preventDefault(); sx = e.clientX; sy = e.clientY; });
    cv.addEventListener('pointermove', e => { if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) > 22) { turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u')); sx = e.clientX; sy = e.clientY; } });
    cv.addEventListener('pointerup', () => { sx = sy = null; });
    const key = e => { if (!document.body.contains(o)) return document.removeEventListener('keydown', key); const k = { ArrowLeft: 'l', ArrowRight: 'r', ArrowDown: 'd', ArrowUp: 'u', a: 'l', d: 'r', s: 'd', w: 'u' }[e.key]; if (k) { e.preventDefault(); turn(k); } if (e.key === 'p' || e.key === 'P') o.querySelector('[data-p]').click(); };
    document.addEventListener('keydown', key);
    o.querySelector('[data-p]').onclick = () => { if (over) return; paused = !paused; const m = o.querySelector('.gm-msg'); m.hidden = !paused; m.innerHTML = paused ? `<div class="px-panel center">${PXt('PAUSE', { s: 4 })}<p class="px-help">Antippen zum Weiterspielen</p></div>` : ''; m.onclick = paused ? () => o.querySelector('[data-p]').click() : null; };
    const vis = () => { if (document.hidden && !paused && !over) o.querySelector('[data-p]').click(); };
    document.addEventListener('visibilitychange', vis);
    o.querySelector('[data-x]').onclick = () => { clearTimeout(timer); over = true; document.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', vis); closeOv(o); redraw(); };
    reset();
  }

  /* ---------- Reiter: Shop ---------- */
  const SHOP = [
    { id: 'pack', sp: 'tetris', n: 'Strom-Attax Päckchen', d: '5 Sammelkarten, mindestens 1 Glanzkarte', p: 120, buy: () => { S.packs++; } },
    { id: 'pack5', sp: 'holzkiste', n: '5er-Bündel Päckchen', d: '5 Päckchen zum Sparpreis', p: 500, buy: () => { S.packs += 5; } },
    { id: 'pack12', sp: 'goldtruhe', n: 'Sammler-Kiste', d: '12 Päckchen – für das volle Album', p: 1100, buy: () => { S.packs += 12; } }
  ];
  function renderShop() {
    const w = wallet();
    BODY.innerHTML = `${strip()}
      <div class="sh-list">${SHOP.map(it => `<div class="px-panel sh-it">${PXi(it.sp, 3)}<div><b>${esc(it.n)}</b><small>${esc(it.d)}</small></div><button type="button" class="pxbtn${w.funken >= it.p ? ' gold' : ' alt'}" data-buy="${it.id}"${w.funken >= it.p ? '' : ' disabled'}>${it.p} ⚡</button></div>`).join('')}</div>
      <div class="px-h">${PXt('SO VERDIENST DU FUNKEN', { s: 2 })}</div>
      <div class="sh-earn"><div><b>+100</b> je abgegebenem Stundenzettel <small>(bisher ${w.sub})</small></div><div><b>+25</b> je Monteurbericht <small>(bisher ${w.rep})</small></div><div><b>+50</b> je Erfolg <small>(bisher ${GOT})</small></div>
      <div><b>+20 bis 50</b> Tagesbonus <small>(${S.streak} ${S.streak === 1 ? 'Tag' : 'Tage'} in Folge)</small></div><div><b>+25 bis 100</b> je gewonnenem Karten-Duell</div><div><b>bis ${GAME_CAP}</b> pro Tag aus Blitz-Blöcke &amp; Kabelschlange</div><div><b>+10 bis 200</b> für doppelte Karten</div></div>`;
    BODY.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const it = SHOP.find(x => x.id === b.dataset.buy); if (!pay(it.p)) return; it.buy(); save(); vib(25); toast(`${it.n} gekauft.`); redraw(); });
  }

  /* ---------- Styles (Pixel-Look) ---------- */
  const corner = n => `polygon(0 ${n}px,${n}px ${n}px,${n}px 0,calc(100% - ${n}px) 0,calc(100% - ${n}px) ${n}px,100% ${n}px,100% calc(100% - ${n}px),calc(100% - ${n}px) calc(100% - ${n}px),calc(100% - ${n}px) 100%,${n}px 100%,${n}px calc(100% - ${n}px),0 calc(100% - ${n}px))`;
  window.PXCORNER = corner;
  const st = document.createElement('style');
  st.textContent = `
.px,.pxt{image-rendering:pixelated;image-rendering:crisp-edges;display:inline-block;vertical-align:middle;max-width:100%;height:auto}
.pxui{font-family:ui-monospace,'SF Mono',Menlo,Consolas,'Courier New',monospace}
html.fun-lock,html.fun-lock body{overflow:hidden}
.fun-ov{position:fixed;inset:0;z-index:9400;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:#0b0f1e;background-image:linear-gradient(#ffffff06 1px,transparent 1px),linear-gradient(90deg,#ffffff06 1px,transparent 1px);background-size:8px 8px;padding:max(14px,env(safe-area-inset-top)) 10px calc(24px + env(safe-area-inset-bottom));color:#e6effc}
.px-panel{position:relative;background:#18203a;box-shadow:inset 0 0 0 3px #0b0d18,inset 0 0 0 6px #3a4468;clip-path:${corner(6)};padding:16px 14px;margin:0 0 10px}
.px-panel.center,.center{text-align:center}.px-panel>.pxt{display:block;margin:0 auto 8px}.px-panel.center>.px{display:block;margin:0 auto 8px}
.pxbtn{font:700 13px/1.1 ui-monospace,'SF Mono',Menlo,Consolas,monospace;color:#fff;background:#2e6ad1;border:0;border-radius:0;padding:11px 13px;margin:3px;cursor:pointer;text-transform:uppercase;letter-spacing:.03em;box-shadow:inset -3px -3px 0 #0006,inset 3px 3px 0 #ffffff40,inset 0 0 0 2px #0b0d18;clip-path:${corner(3)}}
.pxbtn:active{box-shadow:inset 3px 3px 0 #0006,inset 0 0 0 2px #0b0d18;transform:translateY(1px)}
.pxbtn.alt{background:#454a5e}.pxbtn.gold{background:#f0a52c;color:#14141f}.pxbtn:disabled{filter:grayscale(1) brightness(.55);cursor:default}
.px-x{position:absolute;top:8px;right:8px;z-index:3;padding:8px 11px}
.px-acts{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.px-acts.center{justify-content:center}
.px-help{color:#9daec5;font-size:12.5px;line-height:1.5;margin:10px 0}
.px-gain{font:800 18px ui-monospace,monospace;color:#ffe45c}
.px-h{display:flex;align-items:center;gap:10px;margin:18px 0 8px}.px-h span{color:#9daec5;font-size:13px}
.px-bar{height:12px;background:#0b0d18;box-shadow:inset 0 0 0 2px #3a4468;padding:2px;margin:0 0 12px;box-sizing:content-box}.px-bar i{display:block;height:100%;background:repeating-linear-gradient(90deg,#ffe45c 0 6px,#f0a52c 6px 8px)}
.px-strip{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;background:#0b0d18;box-shadow:inset 0 0 0 3px #3a4468;clip-path:${corner(4)};padding:9px 12px;margin:0 0 12px;font-size:12px}
.px-strip b{font:800 16px ui-monospace,monospace;color:#ffe45c}.px-strip span{color:#9daec5;margin-right:8px}
.px-chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.px-chips button{font:700 12px ui-monospace,monospace;text-transform:uppercase;border:0;background:#18203a;color:#c3d6ee;padding:7px 10px;box-shadow:inset 0 0 0 2px #3a4468;cursor:pointer}.px-chips button.on{background:#2e6ad1;color:#fff;box-shadow:inset 0 0 0 2px #59b8ff}
.pc{position:relative;width:100%;aspect-ratio:5/7;display:flex;flex-direction:column;padding:9px;box-sizing:border-box;color:#fff;cursor:pointer;overflow:hidden;
 background-color:var(--cc);background-image:repeating-conic-gradient(#0000001f 0 25%,transparent 0 50%);background-size:4px 4px;
 box-shadow:inset 0 0 0 3px #14141f,inset 0 0 0 6px var(--rc),inset 0 0 0 8px #14141f;clip-path:${corner(6)}}
.pc-top{display:flex;justify-content:space-between;align-items:center;font:800 10px ui-monospace,monospace;text-transform:uppercase;padding:2px 3px}
.pc-art{flex:1;display:grid;place-items:center;background:#ffffff22;box-shadow:inset 0 0 0 2px #14141f66;margin:4px 2px;min-height:0}
.pc-art .px{width:min(80px,72%);height:auto}
.pc-name{font:800 12px/1.15 ui-monospace,monospace;text-align:center;text-shadow:2px 2px 0 #14141f;margin:2px 0}.pc-cat{text-align:center;font-size:10px;text-transform:uppercase;opacity:.85}
.pc-stats{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:2px;background:#14141fcc;padding:4px;margin-top:4px}.pc-stats span{display:flex;flex-direction:column;align-items:center;gap:1px}.pc-stats small{font:700 8px ui-monospace,monospace;color:#9daec5}
.pc-stats .ov{width:28px;height:28px;display:grid!important;place-items:center;background:var(--rc);clip-path:${corner(4)}}
.pc.sm{padding:7px}.pc.sm .pc-name{font-size:9.5px}.pc.sm .pc-art .px{width:min(48px,72%)}.pc.sm .pc-stats .ov{width:18px;height:18px}.pc.sm .pc-top span{font-size:8px}
.pc-g::after,.pc-l::after,.pc-x::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 35%,#ffffff55 45%,#ffffff99 50%,#ffffff55 55%,transparent 65%);background-size:300% 100%;animation:pcHolo 3s steps(24) infinite;mix-blend-mode:overlay}
@keyframes pcHolo{from{background-position:150% 0}to{background-position:-150% 0}}
.pc-cnt{position:absolute;top:22px;right:10px;background:#14141f;padding:1px 5px;font:800 11px ui-monospace,monospace}
.pc-new{position:absolute;top:34px;left:12px;background:#e5414b;padding:3px 4px;z-index:2}
.pc-miss{background:#10162a;background-image:none;box-shadow:inset 0 0 0 3px #2a3354;align-items:center;justify-content:center;gap:10px;cursor:default}
.pc-back{align-items:center;justify-content:center;gap:6px;background-color:#1c3d85;background-image:repeating-conic-gradient(#ffe45c22 0 25%,transparent 0 50%);background-size:8px 8px;box-shadow:inset 0 0 0 3px #14141f,inset 0 0 0 6px #ffe45c,inset 0 0 0 8px #14141f}
.pc-album{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:8px}
.pc.sel{outline:4px solid #ffe45c;outline-offset:-2px}.pc.used,.pmini.used{filter:grayscale(1) brightness(.45);cursor:default}
.pc-ov{display:block}.pc-pack{max-width:260px;margin:10vh auto 0;text-align:center;cursor:pointer}
.pc-packin{aspect-ratio:5/7;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#ffe45c;background-image:repeating-linear-gradient(45deg,#f0a52c 0 8px,#ffe45c 8px 16px);box-shadow:inset 0 0 0 4px #14141f,inset 0 0 0 8px #fff;clip-path:${corner(8)};animation:pcShake .9s steps(4) infinite}
.pc-pack.tear .pc-packin{animation:pcTear .55s steps(6) forwards}
@keyframes pcShake{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}@keyframes pcTear{to{transform:scale(1.3) rotate(8deg);opacity:0;filter:brightness(2)}}
.pc-reveal{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:10px;max-width:760px;margin:8px auto}
.pc-flip{perspective:900px;aspect-ratio:5/7;cursor:pointer}.pc-inner{position:relative;width:100%;height:100%;transition:transform .5s steps(8);transform-style:preserve-3d}.pc-flip.on .pc-inner{transform:rotateY(180deg)}
.pc-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}.pc-face.front{transform:rotateY(180deg)}.pc-face .pc{height:100%}
.pc-flip.wow{animation:pcWow 1s steps(6)}@keyframes pcWow{30%{filter:drop-shadow(0 0 18px #ff8000)}}
.pc-detail{max-width:290px;margin:5vh auto 0}.pc-flav{color:#ffe45c;text-align:center;font-size:13px}
.du-diff{display:grid;gap:8px;margin-top:10px}.du-diff .pxbtn{display:flex;align-items:center;gap:10px;justify-content:flex-start}.du-diff small{margin-left:auto;color:#ffe45c}
.du-board{max-width:560px;margin:0 auto}.du-score{display:flex;justify-content:space-between;align-items:center;background:#0b0d18;box-shadow:inset 0 0 0 3px #f0a52c;clip-path:${corner(4)};padding:10px 12px;font:800 12px ui-monospace,monospace}
.du-score span{display:flex;align-items:center;gap:6px}
.du-foe{display:flex;gap:6px;justify-content:center;margin:12px 0}.du-back{width:44px;height:58px;display:grid;place-items:center;background:#3a0d18;background-image:repeating-conic-gradient(#e5414b33 0 25%,transparent 0 50%);background-size:6px 6px;box-shadow:inset 0 0 0 3px #e5414b}.du-back.used{opacity:.35}
.du-in{max-width:120px;margin:0 auto}.du-prompt{text-align:center;font-weight:800;margin:10px 0}
.du-hand{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
.pmini{display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 2px 6px;background:var(--cc);box-shadow:inset 0 0 0 2px #14141f,inset 0 0 0 4px var(--rc);clip-path:${corner(3)};cursor:pointer;min-width:0}
.pmini b{font:800 9px/1.15 ui-monospace,monospace;height:21px;overflow:hidden;text-align:center;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-word}
.pmini div{display:flex;flex-direction:column;align-items:center;gap:2px;background:#14141fcc;padding:3px 0;width:calc(100% - 8px)}
.du-clash{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;margin:16px 0}.du-clash small{display:block;text-align:center;color:#9daec5;margin-top:4px;font-size:11px}.du-vs{display:flex;flex-direction:column;align-items:center;gap:6px}
.du-result{text-align:center;animation:pcPop .4s steps(4) both}@keyframes pcPop{0%{transform:scale(.3)}100%{transform:scale(1)}}
.pg-card{display:flex;align-items:center;gap:12px}.pg-card>div{flex:1;min-width:0}.pg-card small{display:block;color:#9daec5;font-size:12px;margin-top:6px}.pg-card small b{color:#ffe45c}
.gm-ov{padding:max(10px,env(safe-area-inset-top)) 8px calc(12px + env(safe-area-inset-bottom))}
.gm{max-width:520px;margin:0 auto;display:flex;flex-direction:column;align-items:center;gap:8px;user-select:none;-webkit-user-select:none}
.gm-head{display:flex;align-items:center;gap:8px;width:100%}.gm-head .pxt{flex:1;width:auto;max-width:none;object-fit:contain;object-position:left}.gm-head .pxbtn{padding:8px 11px}
.gm-hud{display:flex;gap:8px;width:100%;justify-content:space-around;background:#0b0d18;box-shadow:inset 0 0 0 3px #3a4468;padding:8px;box-sizing:border-box}.gm-hud span{display:flex;flex-direction:column;align-items:center;gap:4px}
.gm-stage{position:relative;display:flex;gap:8px;align-items:flex-start}
.gm-cv{display:block;touch-action:none;box-shadow:0 0 0 3px #14141f,0 0 0 6px #3a4468}
.gm-side{display:flex;flex-direction:column;align-items:center;gap:6px;padding:6px;background:#0b0d18;box-shadow:inset 0 0 0 3px #3a4468}.gm-next{display:block}
.gm-msg{position:absolute;inset:0;display:grid;place-items:center;background:#0b0f1ecc;padding:10px}.gm-msg[hidden]{display:none}.gm-msg .px-panel{max-width:300px}
.gm-ctl{display:flex;gap:4px;justify-content:center;width:100%;touch-action:none}.gm-ctl .pxbtn{flex:1;max-width:76px;font-size:20px;padding:14px 0}
.gm-ctl.pad{display:grid;grid-template-columns:repeat(3,72px);gap:6px;justify-content:center}.gm-ctl.pad .pxbtn{max-width:none;margin:0}
.sh-it{display:flex;align-items:center;gap:12px}.sh-it>div{flex:1;min-width:0}.sh-it small{display:block;color:#9daec5;font-size:12px}
.sh-earn{display:grid;gap:6px}.sh-earn div{background:#18203a;box-shadow:inset 0 0 0 2px #3a4468;padding:8px 12px;font-size:12.5px}.sh-earn b{color:#ffe45c}.sh-earn small{color:#9daec5}`;
  document.head.append(st);

  /* ---------- Einhängen in den Testbereich ---------- */
  const TABS = { cards: renderCards, games: renderGames, shop: renderShop };
  const mk = (id, label) => ({
    id, label,
    render(body, o) {
      BODY = body; CUR = id; body.classList.add('pxui');
      if (!o.own) { body.innerHTML = '<p class="px-help">Die Spiele laufen nur mit deinem eigenen Konto. Wähle oben bei „Ansehen als“ dich selbst.</p>'; return; }
      if (U !== o.uid) { U = o.uid; S = loadState(U); save(); }
      C = o.ctx; GOT = o.got || 0; daily(); TABS[id]();
    }
  });
  window.mvFunTabs = [mk('cards', '🃏 Karten'), mk('games', '🕹️ Spiele'), mk('shop', '🛒 Shop')];
})();
