/* V58: Spielwiese im Testbereich (nur Admin) – Voltlinge, Kämpfe, Strom-Attax Sammelkarten, Shop.
   Hängt sich als zusätzliche Reiter in den Testbereich (erfolge.js) ein.
   ⚡ Funken und 🔋 Erfahrung kommen aus echter Arbeit (abgegebene Stundenzettel, Monteurberichte, Erfolge).
   Spielstand liegt im Test nur auf diesem Gerät (localStorage). Ganz entfernen: Zeile mit spass.js aus index.html löschen. */
(function () {
  'use strict';
  if (window.__mvFun) return;
  window.__mvFun = true;

  /* ---------- Hilfen ---------- */
  const esc = x => (typeof escapeHtml === 'function' ? escapeHtml(String(x ?? '')) : String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const toast = (m, k) => { if (typeof v38Toast === 'function') v38Toast(m, { kind: k || 'ok' }); else alert(m); };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rand = n => Math.floor(Math.random() * n);
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => iso(new Date());
  const wpick = w => { const e = Object.entries(w); let x = Math.random() * e.reduce((s, [, v]) => s + v, 0); for (const [k, v] of e) { if ((x -= v) < 0) return k; } return e[0][0]; };
  const vib = p => { try { navigator.vibrate?.(p); } catch (_) {} };
  const RC = { common: '#ffffff', uncommon: '#1eff00', rare: '#0070dd', epic: '#a335ee', legendary: '#ff8000' };
  const RN = { common: 'Gewöhnlich', uncommon: 'Selten', rare: 'Rar', epic: 'Episch', legendary: 'Legendär' };

  /* ---------- Typen ---------- */
  const TYPES = {
    strom: { n: 'Strom', i: '⚡', c: '#ffd100' }, erde: { n: 'Erde', i: '🪨', c: '#c08a4e' }, feuchte: { n: 'Feuchte', i: '💧', c: '#4aa8ff' },
    waerme: { n: 'Wärme', i: '🔥', c: '#ff6a3d' }, magnet: { n: 'Magnet', i: '🧲', c: '#c06bff' }, neutral: { n: 'Neutral', i: '⚪', c: '#aab4c3' }
  };
  // Pfeil = ist stark gegen: Erde ▸ Strom ▸ Feuchte ▸ Wärme ▸ Magnet ▸ Erde
  const BEATS = { erde: 'strom', strom: 'feuchte', feuchte: 'waerme', waerme: 'magnet', magnet: 'erde' };
  const eff = (mt, dt) => (mt === 'neutral' ? 1 : BEATS[mt] === dt ? 1.4 : BEATS[dt] === mt ? 0.7 : 1);
  const typeBadge = t => `<span class="vt" style="--tc:${TYPES[t].c}">${TYPES[t].i} ${TYPES[t].n}</span>`;

  /* ---------- Attacken ---------- */
  // k: leer = Schaden, def/atk = eigener Wert +1, atkdown/defdown = Gegner −1, heal = p % heilen
  const MOVES = {
    kabelpeitsche: { n: 'Kabelpeitsche', t: 'neutral', p: 45, a: 100 },
    isolieren: { n: 'Isolieren', t: 'neutral', k: 'def', a: 100 },
    energiedrink: { n: 'Energiedrink', t: 'neutral', k: 'heal', p: 30, a: 100 },
    anpfiff: { n: 'Anpfiff vom Chef', t: 'neutral', k: 'atkdown', a: 95 },
    funkenflug: { n: 'Funkenflug', t: 'strom', p: 40, a: 100 },
    kurzschluss: { n: 'Kurzschluss', t: 'strom', p: 65, a: 95 },
    ueberspannung: { n: 'Überspannung', t: 'strom', p: 95, a: 80 },
    erdspiess: { n: 'Erdspieß', t: 'erde', p: 40, a: 100 },
    schlitzfraese: { n: 'Schlitzfräse', t: 'erde', p: 70, a: 90 },
    erdung: { n: 'Erdung', t: 'erde', k: 'def', a: 100 },
    potentialausgleich: { n: 'Potentialausgleich', t: 'erde', k: 'heal', p: 35, a: 100 },
    brummen: { n: 'Brummen', t: 'magnet', p: 40, a: 100 },
    induktion: { n: 'Induktion', t: 'magnet', p: 65, a: 95 },
    wirbelstrom: { n: 'Wirbelstrom', t: 'magnet', p: 90, a: 85 },
    anziehung: { n: 'Anziehung', t: 'magnet', k: 'defdown', a: 95 },
    tropfen: { n: 'Tropfen', t: 'feuchte', p: 40, a: 100 },
    kondenswasser: { n: 'Kondenswasser', t: 'feuchte', p: 65, a: 95 },
    feuchtraumflut: { n: 'Feuchtraumflut', t: 'feuchte', p: 90, a: 85 },
    ip68: { n: 'IP68', t: 'feuchte', k: 'def', a: 100 },
    gluehen: { n: 'Glühen', t: 'waerme', p: 40, a: 100 },
    waermestau: { n: 'Wärmestau', t: 'waerme', p: 65, a: 95 },
    lichtbogen: { n: 'Lichtbogen', t: 'waerme', p: 95, a: 80 },
    aufheizen: { n: 'Aufheizen', t: 'waerme', k: 'atk', a: 100 }
  };
  const moveShort = mv => ({ def: 'Abwehr ↑', atk: 'Angriff ↑', atkdown: 'Gegner-Angriff ↓', defdown: 'Gegner-Abwehr ↓', heal: 'Heilt ' + mv.p + ' %' }[mv.k] || 'Stärke ' + mv.p);

  /* ---------- Voltlinge ---------- */
  // b: [KP, Angriff, Abwehr, Tempo]; evo: [Ziel, ab Level]; l: [[Level, Attacke], …] (Entwicklungen erben die Liste)
  const SP = {
    funkie: { n: 'Funkie', e: '🐭', t: 'strom', b: [45, 55, 40, 70], r: 'common', evo: ['funkfuchs', 14], l: [[1, 'kabelpeitsche'], [1, 'funkenflug'], [5, 'isolieren'], [9, 'kurzschluss'], [17, 'anpfiff'], [24, 'ueberspannung']], f: 'Hat sich als Baby an einer Steckdose aufgeladen und ist seitdem nie wieder ausgegangen.' },
    funkfuchs: { n: 'Funkfuchs', e: '🦊', t: 'strom', b: [60, 75, 55, 90], r: 'rare', evo: ['hochvoltwolf', 30], f: 'Seine Schwanzspitze zeigt zuverlässig an, ob eine Leitung noch Spannung führt.' },
    hochvoltwolf: { n: 'Hochvoltwolf', e: '🐺', t: 'strom', b: [80, 105, 70, 105], r: 'epic', f: 'Heult bei Vollmond auf Umspannwerken. 110 kV in jedem Biss.' },
    erdling: { n: 'Erdling', e: '🐹', t: 'erde', b: [55, 50, 55, 40], r: 'common', evo: ['erddachs', 14], l: [[1, 'kabelpeitsche'], [1, 'erdspiess'], [5, 'erdung'], [10, 'schlitzfraese'], [18, 'potentialausgleich'], [26, 'anpfiff']], f: 'Gräbt sich durch jeden Estrich. Lieblingsessen: Erdungsband.' },
    erddachs: { n: 'Erddachs', e: '🦡', t: 'erde', b: [75, 70, 75, 50], r: 'rare', evo: ['potenzialbaer', 30], f: 'Verlegt Fundamenterder schneller als jeder Bagger.' },
    potenzialbaer: { n: 'Potenzialbär', e: '🐻', t: 'erde', b: [105, 95, 95, 55], r: 'epic', f: 'Bringt alles auf dasselbe Potenzial. Auch Streit auf der Baustelle.' },
    tropfi: { n: 'Tropfi', e: '🐸', t: 'feuchte', b: [50, 50, 50, 55], r: 'common', evo: ['kondensmolch', 14], l: [[1, 'kabelpeitsche'], [1, 'tropfen'], [5, 'ip68'], [10, 'kondenswasser'], [18, 'energiedrink'], [24, 'feuchtraumflut']], f: 'Sitzt am liebsten in Abzweigdosen im Keller. Sehr zum Ärger aller Elektriker.' },
    kondensmolch: { n: 'Kondensmolch', e: '🦎', t: 'feuchte', b: [65, 70, 65, 75], r: 'rare', evo: ['feuchtraumkroko', 30], f: 'Taucht immer dort auf, wo die Dampfsperre vergessen wurde.' },
    feuchtraumkroko: { n: 'Feuchtraum-Kroko', e: '🐊', t: 'feuchte', b: [90, 95, 90, 75], r: 'epic', f: 'IP68-zertifiziert. Wohnt im Pumpensumpf und beißt in jede ungeschützte Klemme.' },
    gluehwurm: { n: 'Glühwurm', e: '🐛', t: 'waerme', b: [40, 55, 40, 55], r: 'common', evo: ['hitzefalter', 14], l: [[1, 'kabelpeitsche'], [1, 'gluehen'], [6, 'aufheizen'], [10, 'waermestau'], [18, 'isolieren'], [24, 'lichtbogen']], f: 'Leuchtet heller als jede Baustellenlampe – und wird genauso heiß.' },
    hitzefalter: { n: 'Hitzefalter', e: '🦋', t: 'waerme', b: [60, 75, 50, 85], r: 'rare', evo: ['lichtbogendrache', 30], f: 'Fliegt auf schlecht angezogene Klemmen. Man erkennt sie an ihm.' },
    lichtbogendrache: { n: 'Lichtbogendrache', e: '🐉', t: 'waerme', b: [85, 110, 75, 90], r: 'epic', f: 'Wer ihn sieht, sollte schnellstens den Hauptschalter finden.' },
    brummi: { n: 'Brummi', e: '🐞', t: 'magnet', b: [45, 45, 60, 45], r: 'common', evo: ['spulkaefer', 14], l: [[1, 'kabelpeitsche'], [1, 'brummen'], [6, 'anziehung'], [10, 'induktion'], [18, 'isolieren'], [24, 'wirbelstrom']], f: 'Brummt wie ein alter Trafo. Sitzt gern auf Vorschaltgeräten.' },
    spulkaefer: { n: 'Spulkäfer', e: '🪲', t: 'magnet', b: [65, 65, 80, 55], r: 'rare', evo: ['trafoskorpion', 30], f: 'Wickelt sich selbst. 2000 Windungen Kupferlack.' },
    trafoskorpion: { n: 'Trafo-Skorpion', e: '🦂', t: 'magnet', b: [85, 95, 100, 70], r: 'epic', f: 'Wandelt jede Spannung um – am liebsten deine Geduld.' },
    summsel: { n: 'Summsel', e: '🐝', t: 'strom', b: [40, 60, 35, 100], r: 'uncommon', l: [[1, 'funkenflug'], [4, 'anpfiff'], [12, 'kurzschluss'], [20, 'isolieren'], [28, 'ueberspannung']], f: 'Summt mit exakt 50 Hertz.' },
    isoigel: { n: 'Iso-Igel', e: '🦔', t: 'erde', b: [60, 45, 95, 30], r: 'uncommon', l: [[1, 'erdspiess'], [3, 'isolieren'], [8, 'erdung'], [16, 'schlitzfraese'], [24, 'potentialausgleich']], f: 'Jeder Stachel doppelt isoliert. Schutzklasse II auf vier Beinen.' },
    kabelschnecke: { n: 'Kabelschnecke', e: '🐌', t: 'erde', b: [85, 40, 80, 15], r: 'common', l: [[1, 'kabelpeitsche'], [4, 'isolieren'], [12, 'potentialausgleich'], [20, 'schlitzfraese']], f: 'Langsam, aber verlegt jede Leitung absolut sauber.' },
    klemmtakel: { n: 'Klemmtakel', e: '🐙', t: 'feuchte', b: [70, 65, 65, 50], r: 'rare', l: [[1, 'tropfen'], [5, 'anziehung'], [12, 'kondenswasser'], [20, 'ip68'], [26, 'feuchtraumflut']], f: 'Acht Arme, acht Wago-Klemmen. Schneller verdrahtet als jeder Monteur.' },
    nachteule: { n: 'Nachteule', e: '🦉', t: 'magnet', b: [60, 70, 60, 80], r: 'rare', l: [[1, 'brummen'], [5, 'anpfiff'], [12, 'induktion'], [20, 'energiedrink'], [25, 'wirbelstrom']], f: 'Nur auf Baustellen mit Nachtschicht anzutreffen.' },
    ohmega: { n: 'Ohmega', e: '🐲', t: 'strom', b: [100, 110, 100, 100], r: 'legendary', l: [[1, 'kurzschluss'], [1, 'isolieren'], [10, 'energiedrink'], [20, 'ueberspannung']], f: 'Der Legende nach hat es das Ohmsche Gesetz erfunden. U = R · I. Punkt.' }
  };
  const PREV = {}; Object.entries(SP).forEach(([id, s]) => { if (s.evo) PREV[s.evo[0]] = id; });
  const baseOf = id => { while (PREV[id]) id = PREV[id]; return id; };
  const xpFor = L => Math.floor(0.8 * L ** 3);
  const levelOf = xp => { let L = 1; while (L < 50 && xpFor(L + 1) <= xp) L++; return L; };
  const stats = m => { const [h, a, d, v] = SP[m.sp].b, L = m.lvl; return { hp: Math.floor(2 * h * L / 100) + L + 10, atk: Math.floor(2 * a * L / 100) + 5, def: Math.floor(2 * d * L / 100) + 5, spd: Math.floor(2 * v * L / 100) + 5 }; };
  function movesOf(m) { const out = []; SP[baseOf(m.sp)].l.filter(([L]) => L <= m.lvl).forEach(([, id]) => { const i = out.indexOf(id); if (i >= 0) out.splice(i, 1); out.push(id); }); return out.slice(-4); }
  const nameOf = m => m.nick || SP[m.sp].n;
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const newMon = (sp, lvl) => ({ id: newId(), sp, lvl, xp: xpFor(lvl), nick: '' });
  const CATCH = { common: 1, uncommon: 0.75, rare: 0.5, epic: 0.3, legendary: 0.1 };
  const WILD = { funkie: 28, erdling: 28, tropfi: 28, gluehwurm: 28, brummi: 28, kabelschnecke: 24, summsel: 14, isoigel: 14, klemmtakel: 7, nachteule: 6, ohmega: 0.6 };
  const EGG = { funkie: 18, erdling: 18, tropfi: 18, gluehwurm: 18, brummi: 18, kabelschnecke: 12, summsel: 18, isoigel: 18, klemmtakel: 14, nachteule: 14, ohmega: 2 };
  const PLACES = ['zwischen den Kabeltrommeln', 'im Zählerschrank', 'hinter dem Container', 'im Kabelschacht', 'oben auf dem Gerüst', 'in einer Abzweigdose', 'unter dem Estrich', 'im Bauwagen'];
  const TRAINERS = [
    { id: 'kevin', n: 'Azubi Kevin', e: '🧑‍🎓', team: [['funkie', 3], ['kabelschnecke', 4]], badge: ['🔧', 'Lehrlings-Orden'], reward: 150, text: 'Ich hab gestern erst gelernt, wie man abisoliert!' },
    { id: 'sandra', n: 'Monteurin Sandra', e: '👷‍♀️', team: [['tropfi', 11], ['isoigel', 12]], badge: ['🪛', 'Schraubendreher-Orden'], reward: 250, text: 'Meine Voltlinge verdrahten sauberer als dein ganzer Verteiler.' },
    { id: 'paul', n: 'Polier Paul', e: '🦺', team: [['erddachs', 15], ['summsel', 14], ['brummi', 15]], badge: ['🦺', 'Warnwesten-Orden'], reward: 400, text: 'Erst kämpfen, dann unterschreib ich den blauen Zettel.' },
    { id: 'bernd', n: 'Bauleiter Bernd', e: '📐', team: [['spulkaefer', 20], ['klemmtakel', 21], ['hitzefalter', 22]], badge: ['📐', 'Bauplan-Orden'], reward: 600, text: 'Der Termin war gestern. Zeig, was du kannst!' },
    { id: 'pauline', n: 'Prüferin Pauline', e: '📋', team: [['nachteule', 27], ['feuchtraumkroko', 30], ['potenzialbaer', 30]], badge: ['📏', 'Messprotokoll-Orden'], reward: 900, text: 'Ich finde jeden fehlenden Schutzleiter. Auch in deinem Team.' },
    { id: 'obermeister', n: 'Der Obermeister', e: '🧙‍♂️', team: [['trafoskorpion', 36], ['lichtbogendrache', 37], ['hochvoltwolf', 38]], badge: ['⚡', 'Meisterbrief'], reward: 1500, text: 'Zeig mir, ob du das Zeug zum Meister hast.' }
  ];

  /* ---------- Strom-Attax Sammelkarten ---------- */
  // Name|Kategorie|Seltenheit|Angriff|Abwehr|Bild|Spruch
  const CARDS = `Schraubendreher VDE|W|b|42|58|🪛|Isoliert bis 1000 V – und bis er das erste Mal als Meißel herhalten muss.
Abisolierzange|W|b|55|40|✂️|Nimmt genau so viel Isolierung wie sie soll. Meistens.
Seitenschneider|W|b|62|35|🗜️|Schneidet alles. Auch das Kabel, das noch gebraucht wurde.
Kombizange|W|b|50|50|🔧|Kann alles ein bisschen.
Zollstock|W|b|30|45|📏|Bricht immer am selben Glied.
Wasserwaage|W|b|35|55|🫧|Die Blase lügt nie.
Akkuschrauber|W|b|60|45|🔋|Akku leer? Natürlich. Es ist Freitag.
Bohrhammer|W|g|78|52|🔨|Der Nachbar freut sich.
Duspol|W|g|60|74|🔦|Zweipolig prüfen – die einzige Wahrheit auf der Baustelle.
Phasenprüfer|W|b|38|30|🪄|Auch „Lügenstift“ genannt. Aus gutem Grund.
Multimeter|W|g|70|70|📟|Misst alles außer der Geduld des Kunden.
Isolationsmessgerät|W|l|82|80|🧪|500 V Prüfspannung. Respekt.
Crimpzange|W|b|52|48|🗜️|Klick. Sitzt.
Kabeleinzugsband|W|b|46|52|🎗️|Wenn es durchkommt, ist der Tag gerettet.
Schlitzfräse|W|g|80|50|⚙️|Staub für die ganze Etage.
Stirnlampe|W|b|40|44|🔦|Für Verteiler im dunkelsten Keller.
Wärmebildkamera|W|l|76|86|🌡️|Findet jede lose Klemme.
Installationstester|W|l|84|84|🧰|Schleife, RCD, Isolation – alles in einem.
Lüsterklemme|B|b|35|40|🔗|Old School. Hält ewig – oder auch nicht.
Wago-Klemme|B|b|48|56|🟧|Reinstecken, fertig. Eine Revolution.
Schuko-Steckdose|B|b|45|50|🔌|Deutschlands liebstes Loch in der Wand.
Lichtschalter|B|b|40|42|💡|An. Aus. An. Aus.
Kreuzschalter|B|g|58|66|✖️|Wer ihn verdrahtet hat, kennt den Weg.
Stromstoßschalter|B|b|50|46|🔁|Klack … klack.
LS-Schalter B16|B|g|66|72|🎚️|Fliegt raus, wenn’s zu viel wird.
FI-Schalter 30 mA|B|l|74|92|🛡️|Lebensretter. Punkt.
Schütz|B|g|72|60|🧲|Zieht mit einem satten Klonk an.
Bewegungsmelder|B|b|44|38|👀|Geht immer aus, wenn man still sitzt.
LED-Panel|B|b|52|40|🟦|Hell, flach, kalt.
Zählerschrank|B|g|64|80|🗄️|Hier beginnt alles.
Überspannungsschutz|B|l|70|90|⛈️|Blitz? Nicht mit mir.
CEE-Stecker 32 A|B|g|76|62|🔴|Der Rote. Für die schweren Fälle.
Abzweigdose|B|b|38|52|📦|Innen sieht es aus wie Spaghetti.
Trafo|B|l|86|74|🌀|Macht aus viel wenig. Oder andersrum.
NYM-J 3×1,5|L|b|45|55|〰️|Das Brot-und-Butter-Kabel.
NYM-J 5×2,5|L|b|55|55|🧶|Für den Herd. Lässt sich kaum biegen.
NYY-J 5×16|L|g|74|70|🐍|Liegt in der Erde und denkt nach.
H07RN-F Gummileitung|L|g|62|72|🟫|Unverwüstlich. Fast.
Cat.7 Datenkabel|L|b|48|46|🌐|Schneller als jede WLAN-Ausrede.
Potentialausgleich|L|g|56|82|🟩|Grün-gelb hält alles zusammen.
Kabeltrommel 50 m|L|b|40|60|🥁|Immer verknotet. Immer.
Erdkabel|L|l|78|84|⛏️|Wurde schon dreimal vom Bagger gefunden.
Der Azubi|P|b|36|34|🧑‍🎓|Holt Kaffee, lernt alles – und wird mal Meister.
Der Monteur|P|g|70|64|👷|Die Lösung im Kopf, den Seitenschneider in der Tasche.
Die Monteurin|P|g|72|66|👷‍♀️|Verlegt sauberer als jeder Plan.
Der Polier|P|g|66|76|🦺|Unterschreibt den blauen Zettel. Irgendwann.
Der Bauleiter|P|l|80|78|📐|Der Termin war gestern.
Die Prüferin|P|l|78|88|📋|Findet jeden fehlenden Schutzleiter.
Der E-Meister|P|x|92|90|⚡|Hat alles schon gesehen. Zweimal.
Der Kunde|P|b|55|30|🙋|„Kann man das nicht schnell noch …?“
Der Großhändler|P|b|42|58|🏬|Hat alles auf Lager – außer dem einen Teil.
Schmelzsicherung|X|l|80|82|🧨|Die Ur-Sicherung. Einmal und nie wieder.
Tesla-Spule|X|x|99|70|🌩️|Blitze im Wohnzimmer. Herrlich.
Edison-Glühbirne|X|x|80|88|💡|Die Erste ihrer Art.
Der goldene Schraubendreher|X|x|90|92|🏆|Verliehen für 1000 fehlerfreie Klemmstellen.
Volta-Säule|X|x|86|86|🔋|Die Urmutter aller Batterien.
Faradayscher Käfig|X|x|70|99|🕸️|Drinnen ist man sicher. Immer.
Ohmsches Gesetz|X|x|95|85|Ω|U = R · I. Mehr muss man nicht wissen.`.split('\n').map((l, i) => { const [n, c, r, a, d, e, f] = l.split('|'); return { no: i + 1, id: 'c' + (i + 1), n, c, r, a: +a, d: +d, e, f }; });
  const CCAT = { W: ['Werkzeug', '#c98a12'], B: ['Bauteil', '#2f7de1'], L: ['Leitung', '#1f9a5c'], P: ['Profi', '#c9402f'], X: ['Legende', '#8e3ad1'] };
  const CRAR = { b: ['Basis', 'common'], g: ['Glanz', 'rare'], l: ['Limitiert', 'epic'], x: ['Legende', 'legendary'] };
  const SELL = { b: 10, g: 30, l: 80, x: 200 };
  const ovr = c => Math.round((c.a + c.d) / 2);

  /* ---------- Spielstand ---------- */
  let U = null, S = null, C = null, GOT = 0, BODY = null, CUR = 'mon', cardFilter = 'all';
  const KEY = uid => 'mv-fun-' + uid;
  function loadState(uid) {
    let s = null; try { s = JSON.parse(localStorage.getItem(KEY(uid)) || 'null'); } catch (_) {}
    const d = { v: 1, spent: 0, bonus: 0, xpUsed: 0, daily: null, streak: 0, cards: {}, packs: 0, binder: 0, drinks: 0, mons: [], team: [], seen: [], badges: [], energy: { d: null, used: 0, extra: 0 }, stats: { w: 0, l: 0, cw: 0, cl: 0, caught: 0, packs: 0 }, duel: { d: null, n: 0 } };
    s = Object.assign(d, s || {}); s.stats = Object.assign(d.stats, s.stats || {}); return s;
  }
  const save = () => { try { localStorage.setItem(KEY(U), JSON.stringify(S)); } catch (_) {} };
  function wallet() {
    const sub = C.sheets.filter(s => s.submitted_at).length, rep = C.reports.length;
    return { funken: sub * 100 + rep * 25 + GOT * 50 + S.bonus - S.spent, battery: Math.max(0, sub * 300 + rep * 50 - S.xpUsed), sub, rep };
  }
  function pay(n) { if (wallet().funken < n) { toast('Nicht genug ⚡ Funken.', 'err'); return false; } S.spent += n; save(); return true; }
  const MAXE = 8;
  const energyDay = () => { if (S.energy.d !== today()) S.energy = { d: today(), used: 0, extra: 0 }; };
  const energyLeft = () => { energyDay(); return MAXE + S.energy.extra - S.energy.used; };
  const useEnergy = () => { energyDay(); S.energy.used++; save(); };
  const seen = id => { if (!S.seen.includes(id)) S.seen.push(id); };
  function teamMons() {
    S.team = S.team.filter(id => S.mons.some(m => m.id === id));
    if (!S.team.length && S.mons.length) S.team = S.mons.slice(0, 3).map(m => m.id);
    return S.team.map(id => S.mons.find(m => m.id === id));
  }
  function daily() {
    if (S.daily === today()) return;
    const y = iso(new Date(Date.now() - 864e5));
    S.streak = S.daily === y ? S.streak + 1 : 1;
    const add = 20 + Math.min(S.streak - 1, 6) * 5;
    S.bonus += add; S.daily = today(); save();
    setTimeout(() => toast(`☀️ Tagesbonus +${add} ⚡ Funken · ${S.streak} ${S.streak === 1 ? 'Tag' : 'Tage'} in Folge dabei`), 400);
  }

  /* ---------- Overlays ---------- */
  function overlay(cls) { const o = document.createElement('div'); o.className = 'fun-ov ' + (cls || ''); document.body.append(o); document.documentElement.classList.add('fun-lock'); return o; }
  function closeOv(o) { o.remove(); if (!document.querySelector('.fun-ov')) document.documentElement.classList.remove('fun-lock'); }
  const redraw = () => { if (BODY && document.body.contains(BODY)) TABS[CUR](); };

  function strip() {
    const w = wallet(), e = Math.max(0, energyLeft());
    return `<div class="fun-strip"><span title="Funken – Währung für den Shop">⚡ <b>${w.funken}</b></span><span title="Erfahrungs-Batterie aus echter Arbeit">🔋 <b>${w.battery}</b> EP</span><span title="Kabelbinder zum Fangen">🔗 <b>${S.binder}</b></span><span title="Kartenpäckchen">🎴 <b>${S.packs}</b></span><span title="Kämpfe mit voller Belohnung heute">⚔️ <b>${e}</b>/${MAXE + S.energy.extra}</span></div>`;
  }

  /* ---------- Start: ersten Voltling wählen ---------- */
  function starter() {
    BODY.innerHTML = `<div class="fun-start"><h2>Willkommen auf der Spielwiese! ⚡</h2>
      <p>Hier sammelst du <b>Voltlinge</b> – kleine Strom-Wesen, die stärker werden, je fleißiger du bist. Jeder abgegebene Stundenzettel lädt deine 🔋 Erfahrungs-Batterie und bringt ⚡ Funken für den Shop.</p>
      <p><b>Wähle deinen ersten Voltling:</b></p>
      <div class="fun-starters">${['funkie', 'erdling', 'tropfi'].map(id => { const s = SP[id]; return `<button type="button" class="fun-st" data-s="${id}" style="--tc:${TYPES[s.t].c}"><span>${s.e}</span><b>${s.n}</b>${typeBadge(s.t)}<small>${esc(s.f)}</small></button>`; }).join('')}</div>
      <p class="muted">Startgeschenk: 3 🎴 Kartenpäckchen und 5 🔗 Kabelbinder.</p></div>`;
    BODY.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => {
      const s = SP[b.dataset.s];
      if (typeof v38Confirm === 'function' && !await v38Confirm(`${s.e} ${s.n} als ersten Voltling nehmen?`, { ok: 'Ja, los!' })) return;
      const m = newMon(b.dataset.s, 5); S.mons.push(m); S.team = [m.id]; seen(m.sp); S.packs += 3; S.binder += 5; save();
      vib([40, 40, 120]); toast(`${s.e} ${s.n} gehört jetzt zu dir!`); redraw();
    });
  }

  /* ---------- Reiter: Voltlinge ---------- */
  function monRow(m) {
    const s = SP[m.sp], cur = xpFor(m.lvl), nx = xpFor(m.lvl + 1), pct = m.lvl >= 50 ? 100 : Math.round((m.xp - cur) / (nx - cur) * 100);
    return `<button type="button" class="vm-row" data-m="${m.id}" style="--tc:${TYPES[s.t].c}"><span class="vm-e">${s.e}</span><span class="vm-t"><b>${esc(nameOf(m))}</b> <small>Lv. ${m.lvl}</small><br>${typeBadge(s.t)} <small style="color:${RC[s.r]}">${RN[s.r]}</small><span class="vm-xpb"><i style="width:${pct}%"></i></span></span><span class="vm-hp">❤️ ${stats(m).hp}</span></button>`;
  }
  function renderMons() {
    if (!S.mons.length) return starter();
    const team = teamMons(), box = S.mons.filter(m => !S.team.includes(m.id));
    BODY.innerHTML = `${strip()}
      <h3 class="fun-h">Dein Team <small>max. 3 · der Erste kämpft zuerst</small></h3><div class="vm-list">${team.map(monRow).join('')}</div>
      ${box.length ? `<h3 class="fun-h">Box <small>${box.length}</small></h3><div class="vm-list">${box.map(monRow).join('')}</div>` : ''}
      <h3 class="fun-h">Voltidex <small>${S.seen.length} / ${Object.keys(SP).length} gesehen</small></h3>
      <div class="vm-dex">${Object.entries(SP).map(([id, s]) => { const ok = S.seen.includes(id); return `<div class="vm-dexi${ok ? '' : ' unseen'}"><span>${ok ? s.e : '❔'}</span><small>${ok ? esc(s.n) : '???'}</small></div>`; }).join('')}</div>
      <p class="fun-help"><b>So wird dein Team stärker:</b> 🔋 Batterie einspeisen (+300 EP je abgegebenem Stundenzettel, +50 je Monteurbericht), kämpfen, oder 🥤 Energiedrinks aus dem Shop. Ab Lv. 14 und 30 entwickeln sich viele Voltlinge.<br>
      <b>Typen:</b> ${['erde', 'strom', 'feuchte', 'waerme', 'magnet', 'erde'].map(t => TYPES[t].i + ' ' + TYPES[t].n).join(' ▸ ')} <small>(▸ = ist stark gegen)</small></p>`;
    BODY.querySelectorAll('[data-m]').forEach(b => b.onclick = () => monDetail(S.mons.find(m => m.id === b.dataset.m)));
  }
  async function gainXP(m, amount) {
    const before = m.lvl, known = movesOf(m), msgs = [];
    m.xp += Math.max(0, Math.round(amount)); m.lvl = levelOf(m.xp);
    if (m.lvl > before) { msgs.push(`${nameOf(m)} erreicht Lv. ${m.lvl}!`); movesOf(m).filter(x => !known.includes(x)).forEach(x => msgs.push(`${nameOf(m)} lernt ${MOVES[x].n}!`)); }
    save(); return { msgs, evo: !!(SP[m.sp].evo && m.lvl >= SP[m.sp].evo[1]) };
  }
  async function evolve(m) {
    const from = SP[m.sp], to = SP[from.evo[0]], old = nameOf(m);
    const o = overlay('ev-ov'); o.innerHTML = `<div class="ev-stage"><div class="ev-mon">${from.e}</div><p>Was? <b>${esc(old)}</b> entwickelt sich!</p></div>`;
    const el = o.querySelector('.ev-mon');
    for (let i = 0; i < 12; i++) { el.textContent = i % 2 ? to.e : from.e; el.style.transform = `scale(${1 + 0.12 * (i % 2)})`; await sleep(320 - i * 18); }
    m.sp = from.evo[0]; seen(m.sp); save(); vib([60, 40, 60, 40, 220]);
    el.textContent = to.e; el.style.transform = ''; el.classList.add('done');
    o.querySelector('p').innerHTML = `Glückwunsch! <b>${esc(old)}</b> hat sich zu <b style="color:${TYPES[to.t].c}">${esc(to.n)}</b> entwickelt!`;
    o.querySelector('.ev-stage').insertAdjacentHTML('beforeend', '<button type="button" class="btn primary">Weiter</button>');
    await new Promise(r => o.querySelector('button').onclick = r); closeOv(o);
    if (SP[m.sp].evo && m.lvl >= SP[m.sp].evo[1]) await evolve(m);
  }
  async function feed(m, amount) {
    const r = await gainXP(m, amount); toast([`+${Math.round(amount)} EP für ${nameOf(m)}.`, ...r.msgs].join(' '));
    if (r.evo) await evolve(m);
  }
  function monDetail(m) {
    const o = overlay('vm-ov');
    const draw = () => {
      const s = SP[m.sp], st = stats(m), cur = xpFor(m.lvl), nx = xpFor(m.lvl + 1), max = m.lvl >= 50, pct = max ? 100 : Math.round((m.xp - cur) / (nx - cur) * 100), w = wallet(), inTeam = S.team.includes(m.id);
      o.innerHTML = `<div class="fun-box"><button type="button" class="btn fun-x" data-x>✕</button>
        <div class="vm-big" style="--tc:${TYPES[s.t].c}">${s.e}</div>
        <h2 class="vm-name">${esc(nameOf(m))}</h2><div class="vm-sub">${m.nick ? esc(s.n) + ' · ' : ''}Lv. ${m.lvl} ${typeBadge(s.t)} <span style="color:${RC[s.r]}">${RN[s.r]}</span></div>
        <div class="vm-xpb big"><i style="width:${pct}%"></i></div><small class="muted">${max ? 'Maximales Level' : `${m.xp - cur} / ${nx - cur} EP bis Lv. ${m.lvl + 1}`}</small>
        <div class="vm-stats">${[['❤️', 'KP', st.hp], ['⚔️', 'Angriff', st.atk], ['🛡️', 'Abwehr', st.def], ['💨', 'Tempo', st.spd]].map(([i, n, v]) => `<div><span>${i} ${n}</span><b>${v}</b></div>`).join('')}</div>
        <h4 class="fun-h">Attacken</h4><div class="vm-moves">${movesOf(m).map(id => { const mv = MOVES[id]; return `<div>${typeBadge(mv.t)} <b>${esc(mv.n)}</b><small>${moveShort(mv)}${mv.k ? '' : ' · ' + mv.a + ' % Treffer'}</small></div>`; }).join('')}</div>
        ${s.evo ? `<p class="muted">Entwickelt sich ab Lv. ${s.evo[1]} zu ${S.seen.includes(s.evo[0]) ? esc(SP[s.evo[0]].n) : '???'}.</p>` : ''}
        <p class="vm-flav">„${esc(s.f)}“</p>
        <div class="fun-acts">
          <button type="button" class="btn primary" data-a="bat"${w.battery > 0 && !max ? '' : ' disabled'}>🔋 Batterie einspeisen (${w.battery} EP)</button>
          <button type="button" class="btn" data-a="drink"${S.drinks > 0 && !max ? '' : ' disabled'}>🥤 Energiedrink (${S.drinks})</button>
          <button type="button" class="btn" data-a="team">${inTeam ? 'Aus dem Team' : 'Ins Team'}</button>
          ${inTeam && S.team[0] !== m.id ? '<button type="button" class="btn" data-a="lead">⭐ Als Erstes kämpfen</button>' : ''}
          <button type="button" class="btn" data-a="nick">✎ Spitzname</button>
          <button type="button" class="btn" data-a="free">Freilassen</button></div></div>`;
      o.querySelector('[data-x]').onclick = () => { closeOv(o); redraw(); };
      o.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act(b.dataset.a));
    };
    const act = async a => {
      if (a === 'bat') { const w = wallet(); if (w.battery <= 0) return; S.xpUsed += w.battery; save(); await feed(m, w.battery); }
      if (a === 'drink') { if (S.drinks <= 0) return; S.drinks--; save(); await feed(m, 300); }
      if (a === 'team') {
        if (S.team.includes(m.id)) { if (S.team.length <= 1) return toast('Mindestens ein Voltling muss im Team bleiben.', 'err'); S.team = S.team.filter(x => x !== m.id); }
        else { if (S.team.length >= 3) return toast('Das Team ist voll (max. 3).', 'err'); S.team.push(m.id); }
        save();
      }
      if (a === 'lead') { S.team = [m.id, ...S.team.filter(x => x !== m.id)]; save(); }
      if (a === 'nick') { const n = await v38Prompt('Spitzname für ' + SP[m.sp].n + ' (leer = keiner):', m.nick || ''); if (n === null) return; m.nick = n.trim().slice(0, 16); save(); }
      if (a === 'free') {
        if (S.mons.length <= 1) return toast('Deinen letzten Voltling kannst du nicht freilassen.', 'err');
        if (!await v38Confirm(`${nameOf(m)} wirklich freilassen? Du bekommst ${10 + m.lvl * 2} ⚡ Funken als Abschiedsgeschenk.`, { ok: 'Freilassen', danger: true })) return;
        S.mons = S.mons.filter(x => x.id !== m.id); S.team = S.team.filter(x => x !== m.id); S.bonus += 10 + m.lvl * 2; save(); closeOv(o); redraw(); return;
      }
      draw();
    };
    draw();
  }

  /* ---------- Kampf ---------- */
  const fighter = m => { const st = stats(m); return { m, sp: SP[m.sp], st, hp: st.hp, max: st.hp, sa: 0, sd: 0 }; };
  const stage = s => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s));
  function dmg(att, def, mv) {
    const L = att.m.lvl, A = att.st.atk * stage(att.sa), D = def.st.def * stage(def.sd);
    const base = ((2 * L / 5 + 2) * mv.p * A / D) / 50 + 2, e = eff(mv.t, def.sp.t), crit = Math.random() < 0.0625;
    return { d: Math.max(1, Math.floor(base * (mv.t === att.sp.t ? 1.2 : 1) * e * (0.85 + Math.random() * 0.15) * (crit ? 1.5 : 1))), e, crit };
  }
  function aiMove(f, t) {
    let best = null, bv = -1;
    movesOf(f.m).map(id => MOVES[id]).forEach(m => {
      let v;
      if (!m.k) v = m.p * eff(m.t, t.sp.t) * (m.t === f.sp.t ? 1.2 : 1) * m.a / 100;
      else if (m.k === 'heal') v = f.hp < f.max * 0.4 ? 70 : 0;
      else if (m.k === 'def' || m.k === 'atk') v = (m.k === 'def' ? f.sd : f.sa) < 2 && f.hp > f.max * 0.5 ? 34 : 0;
      else v = (m.k === 'atkdown' ? t.sa : t.sd) > -2 ? 28 : 0;
      v *= 0.75 + Math.random() * 0.5; if (v > bv) { bv = v; best = m; }
    });
    return best || MOVES.kabelpeitsche;
  }
  function wildFoe() {
    const top = Math.max(...teamMons().map(m => m.lvl)), sp = wpick(WILD);
    return newMon(sp, Math.max(2, Math.min(50, top - 4 + rand(4) + (sp === 'ohmega' ? 6 : 0))));
  }
  async function battle(opt) {
    const team = teamMons(); if (!team.length) return;
    const mine = team.map(fighter), foes = opt.foes.map(fighter);
    foes.forEach(f => seen(f.m.sp)); save();
    let a = 0, b = 0, log = opt.intro || '', resolve = null, result = null;
    const full = energyLeft() > 0, gained = {};
    const ov = overlay('fb-ov');
    const hpBar = f => { const p = Math.max(0, f.hp / f.max * 100); return `<div class="fb-hp"><i style="width:${p}%;background:${p > 50 ? '#2fd06b' : p > 20 ? '#ffc531' : '#ff4d4d'}"></i></div><small>${Math.max(0, f.hp)} / ${f.max} KP</small>`; };
    const info = (f, foe) => `<div class="fb-info"><b>${foe && opt.wild ? 'Wildes ' : ''}${esc(nameOf(f.m))}</b> <span class="fb-lv">Lv. ${f.m.lvl}</span> ${typeBadge(f.sp.t)}${hpBar(f)}</div>`;
    const ctl = mode => {
      if (mode === 'switch') return `<div class="fb-moves">${mine.map((f, i) => i !== a && f.hp > 0 ? `<button type="button" data-sw="${i}"><b>${f.sp.e} ${esc(nameOf(f.m))}</b><small>Lv. ${f.m.lvl} · ${f.hp}/${f.max} KP</small></button>` : '').join('')}</div><div class="fb-extra"><button type="button" data-back>Zurück</button></div>`;
      const me = mine[a], alive = mine.some((f, i) => f.hp > 0 && i !== a);
      return `<div class="fb-moves">${movesOf(me.m).map(id => { const mv = MOVES[id]; return `<button type="button" data-mv="${id}" style="--tc:${TYPES[mv.t].c}"><b>${esc(mv.n)}</b><small>${TYPES[mv.t].i} ${moveShort(mv)}</small></button>`; }).join('')}</div>
        <div class="fb-extra">${opt.wild ? `<button type="button" data-catch${S.binder > 0 ? '' : ' disabled'}>🔗 Fangen (${S.binder})</button>` : ''}${alive ? '<button type="button" data-switch>🔄 Wechseln</button>' : ''}${opt.wild ? '<button type="button" data-run>🏃 Flucht</button>' : ''}</div>`;
    };
    const draw = mode => {
      const me = mine[a], foe = foes[b];
      ov.innerHTML = `<div class="fb-arena">
        ${opt.trainer ? `<div class="fb-trainer">${opt.trainer.e} ${esc(opt.trainer.n)} · ${foes.filter(f => f.hp > 0).length} von ${foes.length} übrig</div>` : ''}
        <div class="fb-foe">${info(foe, true)}<div class="fb-mon" id="fbFoe">${foe.sp.e}</div></div>
        <div class="fb-me"><div class="fb-mon" id="fbMe">${me.sp.e}</div>${info(me, false)}</div>
        <div class="fb-log">${esc(log)}</div><div class="fb-ctl">${mode ? ctl(mode) : ''}</div></div>`;
      if (!mode) return;
      ov.querySelectorAll('[data-mv]').forEach(x => x.onclick = () => resolve({ t: 'move', id: x.dataset.mv }));
      ov.querySelectorAll('[data-sw]').forEach(x => x.onclick = () => resolve({ t: 'switch', i: +x.dataset.sw }));
      const q = s => ov.querySelector(s);
      if (q('[data-switch]')) q('[data-switch]').onclick = () => draw('switch');
      if (q('[data-back]')) q('[data-back]').onclick = () => draw('main');
      if (q('[data-catch]')) q('[data-catch]').onclick = () => resolve({ t: 'catch' });
      if (q('[data-run]')) q('[data-run]').onclick = () => resolve({ t: 'run' });
    };
    const fx = (sel, cls) => { const e = ov.querySelector(sel); if (e) { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); } };
    const say = async (t, ms) => { log = t; draw(null); await sleep(ms || 900); };
    async function doMove(att, def, mv, mineAtt) {
      await say(`${nameOf(att.m)} setzt ${mv.n} ein!`, 700);
      if (Math.random() * 100 >= mv.a) { await say(`${nameOf(att.m)} verfehlt!`, 800); return; }
      const tgt = mineAtt ? '#fbFoe' : '#fbMe', self = mineAtt ? '#fbMe' : '#fbFoe';
      if (!mv.k) {
        const r = dmg(att, def, mv); def.hp = Math.max(0, def.hp - r.d);
        log = [r.e > 1 ? 'Sehr effektiv!' : r.e < 1 ? 'Nicht sehr effektiv …' : '', r.crit ? 'Volltreffer!' : '', `−${r.d} KP`].filter(Boolean).join(' ');
        draw(null); fx(tgt, 'hit'); fx(self, 'lunge'); vib(mineAtt ? 20 : [30, 30, 30]); await sleep(950);
      } else if (mv.k === 'heal') {
        const h = Math.floor(att.max * mv.p / 100); att.hp = Math.min(att.max, att.hp + h);
        log = `${nameOf(att.m)} erholt sich (+${h} KP).`; draw(null); fx(self, 'glow'); await sleep(950);
      } else {
        const [key, dir, txt, own] = { def: ['sd', 1, 'Abwehr steigt!', true], atk: ['sa', 1, 'Angriff steigt!', true], atkdown: ['sa', -1, 'Angriff sinkt!', false], defdown: ['sd', -1, 'Abwehr sinkt!', false] }[mv.k];
        const t = own ? att : def, old = t[key]; t[key] = Math.max(-3, Math.min(3, old + dir));
        log = t[key] === old ? 'Das hat keine Wirkung mehr.' : `${nameOf(t.m)}: ${txt}`; draw(null); fx(own ? self : tgt, own ? 'glow' : 'hit'); await sleep(950);
      }
    }
    const foeTurn = async () => { if (foes[b].hp > 0 && mine[a].hp > 0) await doMove(foes[b], mine[a], aiMove(foes[b], mine[a]), false); };
    draw('main');
    while (!result) {
      const x = await new Promise(r => resolve = r);
      if (x.t === 'run') { await say('Du ziehst dich zurück …', 800); result = { fled: true }; break; }
      if (x.t === 'switch') { a = x.i; await say(`Los, ${nameOf(mine[a].m)}!`, 700); await foeTurn(); }
      else if (x.t === 'catch') {
        S.binder--; save(); const f = foes[b], chance = Math.max(0.05, (1 - 2 / 3 * f.hp / f.max) * CATCH[f.sp.r]);
        await say('🔗 Du wirfst einen Kabelbinder …', 900); let ok = true;
        for (let k = 1; k <= 3; k++) { if (Math.random() > Math.cbrt(chance)) { ok = false; break; } vib(30); await say('🔗 …' + ' wackelt …'.repeat(k), 700); }
        if (ok) { vib([40, 40, 160]); await say(`✨ ${f.sp.n} wurde gefangen!`, 1300); result = { win: true, caught: f.m }; break; }
        await say(`${f.sp.n} hat sich aus dem Kabelbinder befreit!`, 900); await foeTurn();
      } else {
        const me = mine[a], foe = foes[b], pm = MOVES[x.id], fm = aiMove(foe, me);
        if (me.st.spd >= foe.st.spd) { await doMove(me, foe, pm, true); if (foe.hp > 0) await doMove(foe, me, fm, false); }
        else { await doMove(foe, me, fm, false); if (me.hp > 0) await doMove(me, foe, pm, true); }
      }
      if (foes[b].hp <= 0) {
        const f = foes[b], me = mine[a], base = f.sp.b.reduce((s, v) => s + v, 0);
        const xp = Math.max(1, Math.floor(base / 4 * f.m.lvl / 5 * (opt.trainer ? 1.5 : 1) * (full ? 1 : 0.1)));
        gained[me.m.id] = (gained[me.m.id] || 0) + xp; fx('#fbFoe', 'faint');
        await say(`${nameOf(f.m)} ist besiegt! ${nameOf(me.m)} erhält ${xp} EP.`, 1300);
        if (b < foes.length - 1) { b++; await say(`${opt.trainer.n} schickt ${nameOf(foes[b].m)} in den Kampf!`, 1100); }
        else { result = { win: true }; break; }
      }
      if (mine[a].hp <= 0) {
        fx('#fbMe', 'faint'); await say(`${nameOf(mine[a].m)} ist erschöpft!`, 1000);
        const nx = mine.findIndex(f => f.hp > 0); if (nx < 0) { result = { win: false }; break; }
        a = nx; await say(`Los, ${nameOf(mine[a].m)}!`, 800);
      }
      draw('main');
    }
    /* Auswertung */
    const lines = [], evos = [];
    if (!result.fled) useEnergy();
    for (const [id, xp] of Object.entries(gained)) { const m = S.mons.find(x => x.id === id); if (!m) continue; const r = await gainXP(m, xp); lines.push(...r.msgs); if (r.evo) evos.push(m); }
    let funken = 0;
    if (result.win) {
      S.stats.w++;
      if (opt.trainer) {
        const first = !S.badges.includes(opt.trainer.id);
        funken = first ? opt.trainer.reward : Math.round(opt.trainer.reward * 0.2 * (full ? 1 : 0.1));
        if (first) { S.badges.push(opt.trainer.id); lines.unshift(`${opt.trainer.badge[0]} Du erhältst den ${opt.trainer.badge[1]}!`); }
      } else funken = Math.round((8 + foes[0].m.lvl) * (full ? 1 : 0.1));
      if (result.caught) {
        const m = { ...result.caught, id: newId() }; S.mons.push(m); S.stats.caught++;
        if (S.team.length < 3) S.team.push(m.id);
        lines.unshift(`${SP[m.sp].e} ${SP[m.sp].n} (Lv. ${m.lvl}) ist jetzt ${S.team.includes(m.id) ? 'in deinem Team' : 'in deiner Box'}.`);
      }
    } else if (!result.fled) S.stats.l++;
    S.bonus += funken; save();
    if (!full && !result.fled) lines.push('Deine Voltlinge sind müde – heute gab es nur 10 % Belohnung.');
    ov.innerHTML = `<div class="fun-box center"><div class="fb-res">${result.fled ? '🏃' : result.win ? '🏆' : '💤'}</div>
      <h2>${result.fled ? 'Entkommen' : result.win ? (result.caught ? 'Gefangen!' : 'Gewonnen!') : 'Verloren …'}</h2>
      ${funken ? `<p class="fb-fun">+${funken} ⚡ Funken</p>` : ''}${lines.map(l => `<p>${esc(l)}</p>`).join('')}
      ${!result.win && !result.fled ? '<p class="muted">Trainiere dein Team mit der 🔋 Batterie oder in wilden Kämpfen und versuch es nochmal.</p>' : ''}
      <button type="button" class="btn primary">Weiter</button></div>`;
    await new Promise(r => ov.querySelector('button').onclick = r);
    closeOv(ov);
    for (const m of evos) await evolve(m);
    redraw();
  }

  /* ---------- Reiter: Kampf ---------- */
  function renderFight() {
    if (!S.mons.length) return starter();
    const e = energyLeft();
    BODY.innerHTML = `${strip()}
      <div class="fi-card fi-wild"><span class="fi-av">🌿</span><div><b>Baustellen-Gelände</b><small>Wilde Voltlinge treffen, trainieren und mit 🔗 Kabelbinder fangen.</small></div><button type="button" class="btn primary" data-wild>Losziehen</button></div>
      ${e <= 0 ? '<div class="az-note">Deine Voltlinge sind müde: Kämpfe geben heute nur noch 10 % Belohnung. Morgen ist alles wieder voll – oder hol dir einen ⚡ Kampf-Akku im Shop.</div>' : ''}
      <h3 class="fun-h">Trainer-Pfad <small>Orden ${S.badges.length} / ${TRAINERS.length}</small></h3>
      <div class="fi-list">${TRAINERS.map((t, i) => {
        const done = S.badges.includes(t.id), open = i === 0 || S.badges.includes(TRAINERS[i - 1].id);
        return `<div class="fi-card${open ? '' : ' locked'}"><span class="fi-av">${open ? t.e : '🔒'}</span><div><b>${open ? esc(t.n) : '???'}</b>
          <small>${open ? 'Team: ' + t.team.map(([s, l]) => (S.seen.includes(s) ? SP[s].e : '❔') + ' Lv.' + l).join('  ') : 'Besiege zuerst den vorherigen Trainer.'}</small>
          <small>${done ? `${t.badge[0]} ${esc(t.badge[1])} ✓ · Revanche: +${Math.round(t.reward * 0.2)} ⚡` : `Belohnung: ${t.badge[0]} ${esc(t.badge[1])} + ${t.reward} ⚡`}</small></div>
          ${open ? `<button type="button" class="btn${done ? '' : ' primary'}" data-tr="${t.id}">${done ? 'Revanche' : 'Kämpfen'}</button>` : ''}</div>`;
      }).join('')}</div>
      <div class="fi-badges">${TRAINERS.map(t => `<span class="${S.badges.includes(t.id) ? 'on' : ''}" title="${esc(t.badge[1])}">${t.badge[0]}</span>`).join('')}</div>
      <p class="fun-help">Bilanz: ${S.stats.w} Siege · ${S.stats.l} Niederlagen · ${S.stats.caught} gefangen. Pro Tag gibt es ${MAXE} Kämpfe mit voller Belohnung – die beste Erfahrung kommt aber aus echter Arbeit (🔋 Batterie).</p>`;
    BODY.querySelector('[data-wild]').onclick = () => { const f = wildFoe(); battle({ wild: true, foes: [f], intro: `Ein wildes ${SP[f.sp].n} taucht ${PLACES[rand(PLACES.length)]} auf!` }); };
    BODY.querySelectorAll('[data-tr]').forEach(x => x.onclick = () => { const t = TRAINERS.find(y => y.id === x.dataset.tr); battle({ trainer: t, foes: t.team.map(([s, l]) => newMon(s, l)), intro: `${t.e} ${t.n}: „${t.text}“` }); });
  }

  /* ---------- Reiter: Karten ---------- */
  function cardHtml(c, o = {}) {
    const [cn, cc] = CCAT[c.c], [rn, rk] = CRAR[c.r];
    return `<div class="sa-card sa-${c.r}${o.small ? ' sm' : ''}${o.cls ? ' ' + o.cls : ''}" style="--cc:${cc};--rc:${RC[rk]}" ${o.attr || ''}>
      <div class="sa-top"><span>#${String(c.no).padStart(3, '0')}</span><span>${rn}</span></div><div class="sa-art">${c.e}</div>
      <div class="sa-name">${esc(c.n)}</div><div class="sa-cat">${cn}</div>
      <div class="sa-stats"><div><small>⚡ ANG</small><b>${c.a}</b></div><div class="ov"><b>${ovr(c)}</b></div><div><small>🛡 ABW</small><b>${c.d}</b></div></div>
      ${o.count > 1 ? `<span class="sa-cnt">×${o.count}</span>` : ''}${o.isNew ? '<span class="sa-new">NEU</span>' : ''}</div>`;
  }
  const miniCard = (c, cls, attr) => `<div class="du-c ${cls || ''}" style="--cc:${CCAT[c.c][1]};--rc:${RC[CRAR[c.r][1]]}" ${attr || ''}><span class="e">${c.e}</span><b>${esc(c.n)}</b><div><span>⚡${c.a}</span><span>🛡${c.d}</span></div></div>`;
  const backHtml = () => '<div class="sa-card sa-back"><span>⚡</span><b>STROM<br>ATTAX</b></div>';
  function renderCards() {
    if (!S.mons.length && !Object.keys(S.cards).length && !S.packs) return starter();
    const own = CARDS.filter(c => S.cards[c.id] > 0).length;
    BODY.innerHTML = `${strip()}
      <div class="fun-acts"><button type="button" class="btn primary" data-open${S.packs > 0 ? '' : ' disabled'}>🎴 Päckchen öffnen (${S.packs})</button><button type="button" class="btn" data-duel${own >= 5 ? '' : ' disabled'}>⚔️ Karten-Duell</button></div>
      <h3 class="fun-h">Sammelalbum <small>${own} / ${CARDS.length}</small></h3><div class="er-bar"><i style="width:${own / CARDS.length * 100}%"></i></div>
      <div class="sa-filter">${[['all', 'Alle'], ...Object.entries(CCAT).map(([k, [n]]) => [k, n])].map(([k, n]) => `<button type="button" data-f="${k}" class="${cardFilter === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="sa-album">${CARDS.filter(c => cardFilter === 'all' || c.c === cardFilter).map(c => S.cards[c.id] ? cardHtml(c, { small: true, count: S.cards[c.id], attr: `data-c="${c.id}"` }) : `<div class="sa-card sm sa-miss"><span>#${String(c.no).padStart(3, '0')}</span><b>?</b></div>`).join('')}</div>
      <p class="fun-help">Päckchen gibt es im 🛒 Shop. Doppelte Karten kannst du für ⚡ Funken verkaufen. Im Duell trifft ein Angriff, wenn ⚡ ANG größer ist als 🛡 ABW der Abwehrkarte.</p>`;
    BODY.querySelector('[data-open]').onclick = openPack;
    BODY.querySelector('[data-duel]').onclick = duel;
    BODY.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { cardFilter = b.dataset.f; renderCards(); });
    BODY.querySelectorAll('[data-c]').forEach(b => b.onclick = () => cardDetail(b.dataset.c));
  }
  function rollPack() {
    const out = [];
    for (let i = 0; i < 5; i++) { const r = wpick(i < 4 ? { b: 78, g: 19, l: 3 } : { g: 68, l: 25, x: 7 }); const pool = CARDS.filter(c => c.r === r); out.push(pool[rand(pool.length)]); }
    return out;
  }
  async function openPack() {
    if (S.packs < 1) return;
    S.packs--; const cards = rollPack(), fresh = new Set();
    cards.forEach(c => { if (!S.cards[c.id] && !fresh.has(c.id)) fresh.add(c.id); S.cards[c.id] = (S.cards[c.id] || 0) + 1; });
    S.stats.packs++; save();
    const o = overlay('sa-ov');
    o.innerHTML = `<div class="sa-pack" data-tear><div class="sa-packin"><span>⚡</span><b>STROM-ATTAX</b><small>Saison 1 · 5 Karten</small></div><p>Antippen zum Aufreißen</p></div>`;
    await new Promise(r => o.querySelector('[data-tear]').onclick = r); vib(40);
    o.querySelector('.sa-pack').classList.add('tear'); await sleep(550);
    o.innerHTML = `<div class="sa-reveal">${cards.map((c, i) => `<div class="sa-flip" data-i="${i}"><div class="sa-inner"><div class="sa-face back">${backHtml()}</div><div class="sa-face front">${cardHtml(c, { isNew: fresh.has(c.id) })}</div></div></div>`).join('')}</div>
      <p class="muted center">Tippe die Karten an, um sie umzudrehen.</p><div class="fun-acts center"><button type="button" class="btn" data-all>Alle aufdecken</button><button type="button" class="btn primary" data-done hidden>Fertig</button></div>`;
    let n = 0;
    const flip = f => {
      if (f.classList.contains('on')) return; f.classList.add('on'); n++;
      const c = cards[+f.dataset.i]; if (c.r === 'x' || c.r === 'l') { vib([50, 40, 160]); f.classList.add('wow'); } else vib(15);
      if (n === cards.length) { o.querySelector('[data-done]').hidden = false; o.querySelector('[data-all]').hidden = true; }
    };
    o.querySelectorAll('.sa-flip').forEach(f => f.onclick = () => flip(f));
    o.querySelector('[data-all]').onclick = async () => { for (const f of o.querySelectorAll('.sa-flip')) { flip(f); await sleep(260); } };
    o.querySelector('[data-done]').onclick = () => { closeOv(o); redraw(); };
  }
  function cardDetail(id) {
    const c = CARDS.find(x => x.id === id), o = overlay('sa-ov');
    const draw = () => {
      const n = S.cards[id] || 0;
      o.innerHTML = `<div class="sa-detail">${cardHtml(c, { count: n })}<p class="sa-flav">„${esc(c.f)}“</p><p class="muted center">Im Besitz: ${n}× · Gesamtwert ${ovr(c)}</p>
        <div class="fun-acts center">${n > 1 ? `<button type="button" class="btn" data-sell>Doppelte verkaufen (+${SELL[c.r]} ⚡)</button>` : ''}<button type="button" class="btn primary" data-x>Schließen</button></div></div>`;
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
    const o = overlay('sa-ov du-ov');
    const DIFF = [['leicht', '🧑‍🎓 Azubi-Truppe', 25], ['mittel', '👷 Monteur-Team', 50], ['schwer', '⚡ Meister-Elf', 100]];
    o.innerHTML = `<div class="fun-box"><button type="button" class="btn fun-x" data-x>✕</button><h2>⚔️ Karten-Duell</h2>
      <p class="muted">5 Runden. Erst greifst du an, dann der Gegner. Ein Angriff trifft, wenn ⚡ ANG größer ist als 🛡 ABW. Jede Karte greift einmal an und wehrt einmal ab – plane gut!</p>
      <div class="du-diff">${DIFF.map(([k, n, r]) => `<button type="button" class="btn" data-d="${k}"><b>${n}</b><small>Sieg: +${r} ⚡</small></button>`).join('')}</div></div>`;
    const diff = await new Promise(r => { o.querySelectorAll('[data-d]').forEach(b => b.onclick = () => r(b.dataset.d)); o.querySelector('[data-x]').onclick = () => r(null); });
    if (!diff) { closeOv(o); return; }
    const owned = CARDS.filter(c => S.cards[c.id]).sort((x, y) => ovr(y) - ovr(x)); const sel = new Set(owned.slice(0, 5).map(c => c.id));
    const go = await new Promise(r => {
      const draw = () => {
        o.innerHTML = `<div class="fun-box"><button type="button" class="btn fun-x" data-x>✕</button><h2>Aufstellung</h2><p class="muted">Wähle 5 Karten (${sel.size} / 5). Vorschlag: deine stärksten.</p>
          <div class="sa-album">${owned.map(c => cardHtml(c, { small: true, cls: sel.has(c.id) ? 'sel' : '', attr: `data-c="${c.id}"` })).join('')}</div>
          <div class="fun-acts center"><button type="button" class="btn primary" data-go${sel.size === 5 ? '' : ' disabled'}>Duell starten</button></div></div>`;
        o.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const id = b.dataset.c; if (sel.has(id)) sel.delete(id); else if (sel.size < 5) sel.add(id); draw(); });
        o.querySelector('[data-go]').onclick = () => r(true); o.querySelector('[data-x]').onclick = () => r(false);
      };
      draw();
    });
    if (!go) { closeOv(o); return; }
    const mk = c => ({ c, au: false, du: false });
    const me = [...sel].map(id => mk(CARDS.find(c => c.id === id))), foe = foeDeck(diff).map(mk);
    let my = 0, their = 0, round = 1;
    const board = (prompt, incoming, role) => `<div class="du-board">
      <div class="du-score"><span>Du <b>${my}</b></span><span>Runde ${Math.min(round, 5)} / 5</span><span><b>${their}</b> Gegner</span></div>
      <div class="du-foe">${foe.map(f => `<div class="du-mini${f.au && f.du ? ' used' : ''}">${f.au || f.du ? f.c.e : '🂠'}</div>`).join('')}</div>
      ${incoming ? `<div class="du-in">${cardHtml(incoming, { small: true })}</div>` : ''}
      <p class="du-prompt">${esc(prompt)}</p>
      <div class="du-hand">${me.map((h, i) => miniCard(h.c, h[role] ? 'used' : '', `data-h="${i}"`)).join('')}</div>
      <p class="muted center" style="font-size:12px">Ausgegraut = hat schon ${role === 'au' ? 'angegriffen' : 'abgewehrt'}</p></div>`;
    const choose = (prompt, role, incoming) => new Promise(r => {
      o.innerHTML = board(prompt, incoming, role);
      o.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { const h = me[+b.dataset.h]; if (!h[role]) r(h); });
    });
    const clash = async (att, def, hit, mineAtt) => {
      o.innerHTML = `<div class="du-board"><div class="du-score"><span>Du <b>${my}</b></span><span>Runde ${round} / 5</span><span><b>${their}</b> Gegner</span></div>
        <div class="du-clash"><div>${cardHtml(att, { small: true })}<small>${mineAtt ? 'Dein Angriff' : 'Gegner greift an'}</small></div><span class="du-vs">⚡ ${att.a}<br>vs<br>🛡 ${def.d}</span><div>${cardHtml(def, { small: true })}<small>${mineAtt ? 'Gegner wehrt ab' : 'Deine Abwehr'}</small></div></div>
        <div class="du-result ${hit ? (mineAtt ? 'good' : 'bad') : (mineAtt ? 'bad' : 'good')}">${hit ? '⚡ TREFFER!' : '🛡 ABGEWEHRT!'}</div></div>`;
      vib(hit ? [30, 30, 60] : 20); await sleep(1700);
    };
    const aiDefend = att => { const av = foe.filter(f => !f.du); if (diff === 'leicht') return av[rand(av.length)]; const ok = av.filter(f => f.c.d >= att).sort((x, y) => x.c.d - y.c.d); return ok[0] || av.sort((x, y) => x.c.d - y.c.d)[0]; };
    const aiAttack = () => { const av = foe.filter(f => !f.au).sort((x, y) => y.c.a - x.c.a); if (diff === 'leicht') return av[rand(av.length)]; return av[diff === 'mittel' ? rand(Math.min(2, av.length)) : 0]; };
    for (round = 1; round <= 5; round++) {
      const atk = await choose(`Runde ${round}: Wähle deinen Angreifer`, 'au');
      const def = aiDefend(atk.c.a); atk.au = true; def.du = true;
      const h1 = atk.c.a > def.c.d; if (h1) my++; await clash(atk.c, def.c, h1, true);
      const fa = aiAttack(); fa.au = true;
      const md = await choose(`${fa.c.n} greift an (⚡ ${fa.c.a}) – wähle deinen Verteidiger`, 'du', fa.c);
      md.du = true; const h2 = fa.c.a > md.c.d; if (h2) their++; await clash(fa.c, md.c, h2, false);
    }
    const win = my > their, draw = my === their, base = DIFF.find(d => d[0] === diff)[2];
    if (S.duel.d !== today()) S.duel = { d: today(), n: 0 };
    const factor = S.duel.n >= 5 ? 0.2 : 1, funken = Math.round(base * factor * (win ? 1 : draw ? 0.3 : 0));
    if (win || draw) S.duel.n++; if (win) S.stats.cw++; else if (!draw) S.stats.cl++;
    S.bonus += funken; save();
    o.innerHTML = `<div class="fun-box center"><div class="fb-res">${win ? '🏆' : draw ? '🤝' : '💥'}</div><h2>${win ? 'Sieg!' : draw ? 'Unentschieden' : 'Niederlage'}</h2><p class="du-final">${my} : ${their}</p>
      ${funken ? `<p class="fb-fun">+${funken} ⚡ Funken</p>` : ''}${factor < 1 && (win || draw) ? '<p class="muted">Ab dem 6. Duell am Tag gibt es weniger Funken.</p>' : ''}
      <p class="muted">Duell-Bilanz: ${S.stats.cw} ${S.stats.cw === 1 ? 'Sieg' : 'Siege'} · ${S.stats.cl} ${S.stats.cl === 1 ? 'Niederlage' : 'Niederlagen'}</p><button type="button" class="btn primary">Weiter</button></div>`;
    await new Promise(r => o.querySelector('button').onclick = r); closeOv(o); redraw();
  }

  /* ---------- Reiter: Shop ---------- */
  async function hatch() {
    const sp = wpick(EGG), m = newMon(sp, 5), s = SP[sp];
    const o = overlay('ev-ov'); o.innerHTML = `<div class="ev-stage"><div class="ev-mon egg">🥚</div><p>Das Ei bewegt sich …</p></div>`;
    await sleep(1600); vib([30, 60, 30, 60, 200]);
    S.mons.push(m); if (S.team.length < 3) S.team.push(m.id); seen(sp); save();
    o.querySelector('.ev-mon').textContent = s.e; o.querySelector('.ev-mon').classList.remove('egg'); o.querySelector('.ev-mon').classList.add('done');
    o.querySelector('p').innerHTML = `<b style="color:${RC[s.r]}">${esc(s.n)}</b> ist geschlüpft! <small>(${RN[s.r]}, ${TYPES[s.t].i} ${TYPES[s.t].n})</small>`;
    o.querySelector('.ev-stage').insertAdjacentHTML('beforeend', '<button type="button" class="btn primary">Weiter</button>');
    await new Promise(r => o.querySelector('button').onclick = r); closeOv(o);
  }
  const SHOP = [
    { id: 'pack', e: '🎴', n: 'Strom-Attax Päckchen', d: '5 Sammelkarten, mindestens 1 Glanzkarte', p: 120, buy: () => { S.packs++; } },
    { id: 'pack5', e: '🗃️', n: '5er-Bündel Päckchen', d: '5 Päckchen zum Sparpreis', p: 500, buy: () => { S.packs += 5; } },
    { id: 'binder', e: '🔗', n: 'Kabelbinder ×5', d: 'Zum Fangen wilder Voltlinge', p: 60, buy: () => { S.binder += 5; } },
    { id: 'drink', e: '🥤', n: 'Energiedrink', d: '+300 EP für einen Voltling deiner Wahl', p: 100, buy: () => { S.drinks++; } },
    { id: 'akku', e: '🔋', n: 'Kampf-Akku', d: '+4 Kämpfe mit voller Belohnung (nur heute)', p: 80, buy: () => { energyDay(); S.energy.extra += 4; } },
    { id: 'egg', e: '🥚', n: 'Voltling-Ei', d: 'Schlüpft sofort – vielleicht etwas Seltenes?', p: 300, buy: hatch }
  ];
  function renderShop() {
    if (!S.mons.length) return starter();
    const w = wallet();
    BODY.innerHTML = `${strip()}
      <div class="sh-list">${SHOP.map(it => `<div class="sh-it"><span class="sh-e">${it.e}</span><div><b>${esc(it.n)}</b><small>${esc(it.d)}</small></div><button type="button" class="btn${w.funken >= it.p ? ' primary' : ''}" data-buy="${it.id}"${w.funken >= it.p ? '' : ' disabled'}>${it.p} ⚡</button></div>`).join('')}</div>
      <h3 class="fun-h">So verdienst du ⚡ Funken</h3>
      <div class="sh-earn"><div><b>+100</b> je abgegebenem Stundenzettel <small>(bisher ${w.sub})</small></div><div><b>+25</b> je Monteurbericht <small>(bisher ${w.rep})</small></div><div><b>+50</b> je Erfolg <small>(bisher ${GOT})</small></div>
      <div><b>+20 bis 50</b> Tagesbonus <small>(${S.streak} ${S.streak === 1 ? 'Tag' : 'Tage'} in Folge)</small></div><div><b>+10 bis 1500</b> für Siege in Kämpfen und Duellen</div><div><b>+10 bis 200</b> für doppelte Karten</div></div>
      <p class="fun-help">🔋 Erfahrung gibt es nur durch echte Arbeit: +300 EP je abgegebenem Stundenzettel, +50 je Monteurbericht. Wer dranbleibt, hat das stärkste Team.</p>`;
    BODY.querySelectorAll('[data-buy]').forEach(b => b.onclick = async () => {
      const it = SHOP.find(x => x.id === b.dataset.buy); if (!pay(it.p)) return;
      await it.buy(); save(); vib(25); if (it.id !== 'egg') toast(`${it.e} ${it.n} gekauft.`); redraw();
    });
  }

  /* ---------- Styles ---------- */
  const st = document.createElement('style');
  st.textContent = `
html.fun-lock,html.fun-lock body{overflow:hidden}
.fun-ov{position:fixed;inset:0;z-index:9400;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:radial-gradient(120% 80% at 50% 0%,#1d2f52,#060b16 70%);padding:max(14px,env(safe-area-inset-top)) 12px calc(24px + env(safe-area-inset-bottom));color:#e6effc}
.fun-box{position:relative;max-width:520px;margin:10px auto;background:linear-gradient(180deg,#14243c,#0c1628);border:1px solid #33496a;border-radius:18px;padding:18px 16px 16px;box-shadow:0 20px 60px #000a}
.fun-box.center,.center{text-align:center}.fun-x{position:absolute;top:10px;right:10px;z-index:3}
.fun-strip{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}.fun-strip span{background:#14263d;border:1px solid #2c4262;border-radius:99px;padding:5px 11px;font-size:13px;white-space:nowrap}
.fun-h{margin:18px 0 8px;font-size:16px}.fun-h small{color:#9daec5;font-weight:500;font-size:12px;margin-left:6px}
.fun-help{color:#9daec5;font-size:12.5px;line-height:1.5;margin-top:16px}
.fun-acts{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}.fun-acts.center{justify-content:center}
.vt{display:inline-block;font-size:11px;font-weight:700;padding:1px 7px;border-radius:99px;background:color-mix(in srgb,var(--tc) 22%,transparent);color:var(--tc);border:1px solid color-mix(in srgb,var(--tc) 45%,transparent);white-space:nowrap}
.fun-start{text-align:center;max-width:560px;margin:0 auto}.fun-start p{color:#c3d6ee}
.fun-starters{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:14px 0}
.fun-st{display:flex;flex-direction:column;align-items:center;gap:6px;padding:16px 10px;border-radius:16px;border:2px solid color-mix(in srgb,var(--tc) 55%,#2c4262);background:radial-gradient(circle at 50% 25%,color-mix(in srgb,var(--tc) 18%,#14263d),#0c1628);color:inherit;font:inherit;cursor:pointer}
.fun-st span{font-size:56px;animation:lbBob 2.4s ease-in-out infinite}.fun-st small{color:#9daec5;font-size:12px}
.vm-list{display:grid;gap:8px}.vm-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:10px 12px;border-radius:14px;border:1px solid #2c4262;border-left:4px solid var(--tc);background:#12223a;color:inherit;font:inherit;cursor:pointer}
.vm-e{font-size:38px}.vm-t{flex:1;min-width:0;line-height:1.5}.vm-t small{color:#9daec5}.vm-hp{font-size:12px;color:#c3d6ee;white-space:nowrap}
.vm-xpb{display:block;height:6px;background:#22334d;border-radius:99px;overflow:hidden;margin-top:4px}.vm-xpb i{display:block;height:100%;background:linear-gradient(90deg,#4aa8ff,#a335ee)}.vm-xpb.big{height:10px;margin:10px 0 4px}
.vm-dex{display:grid;grid-template-columns:repeat(auto-fill,minmax(70px,1fr));gap:6px}.vm-dexi{text-align:center;padding:8px 4px;border-radius:12px;background:#12223a;border:1px solid #2c4262}.vm-dexi span{font-size:28px;display:block}.vm-dexi small{font-size:10px;color:#c3d6ee}.vm-dexi.unseen{opacity:.45}
.vm-big{font-size:96px;text-align:center;margin:6px 0;filter:drop-shadow(0 0 22px var(--tc));animation:lbBob 2.6s ease-in-out infinite}
.vm-name{text-align:center;margin:0;font:700 24px Georgia,serif}.vm-sub{text-align:center;color:#c3d6ee;margin:4px 0 6px}
.vm-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:12px 0}.vm-stats div{background:#12223a;border-radius:10px;padding:8px 4px;text-align:center}.vm-stats span{display:block;font-size:11px;color:#9daec5}.vm-stats b{font-size:18px}
.vm-moves{display:grid;grid-template-columns:1fr 1fr;gap:6px}.vm-moves div{background:#12223a;border-radius:10px;padding:8px}.vm-moves b{display:block;margin-top:3px}.vm-moves small{color:#9daec5;font-size:11px}
.vm-flav{font-family:Georgia,serif;color:#ffd100;font-size:13px;margin:12px 0}
@media(max-width:400px){.vm-stats{grid-template-columns:repeat(2,1fr)}.vm-moves{grid-template-columns:1fr}}
.fb-ov{padding:0;background:#060b16}
.fb-arena{max-width:560px;margin:0 auto;min-height:100%;display:flex;flex-direction:column;background:linear-gradient(180deg,#1f4f7a 0%,#5d9bc7 38%,#7a6a4a 38.2%,#5b4b33 100%);padding:max(12px,env(safe-area-inset-top)) 12px calc(14px + env(safe-area-inset-bottom))}
.fb-trainer{background:#0009;color:#fff;border-radius:99px;padding:5px 12px;font-size:13px;align-self:center}
.fb-foe,.fb-me{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0}.fb-me{margin-top:auto}
.fb-mon{font-size:86px;line-height:1;filter:drop-shadow(0 8px 6px #0006);transition:transform .2s}.fb-foe .fb-mon{font-size:76px}
.fb-info{flex:1;max-width:240px;background:#f5f1e6ee;color:#1a2433;border-radius:12px;padding:8px 10px;box-shadow:0 4px 12px #0005}.fb-info .vt{background:#0001;color:#333;border-color:#0002}
.fb-lv{font-size:12px;color:#556}.fb-hp{height:9px;background:#c9c4b5;border-radius:99px;overflow:hidden;margin:6px 0 2px}.fb-hp i{display:block;height:100%;transition:width .5s}.fb-info small{font-size:11px;color:#556}
.fb-log{background:#0d1524ee;border:2px solid #c9b57a;border-radius:12px;padding:12px;min-height:52px;font-size:15px;margin:10px 0}
.fb-moves{display:grid;grid-template-columns:1fr 1fr;gap:8px}.fb-moves button{text-align:left;padding:10px;border-radius:12px;border:2px solid var(--tc,#556);background:#12223af0;color:#fff;font:inherit;cursor:pointer}.fb-moves button small{display:block;color:#c3d6ee;font-size:11px;margin-top:2px}
.fb-extra{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}.fb-extra button{flex:1;padding:10px;border-radius:12px;border:1px solid #556b8a;background:#0d1524e8;color:#fff;font:inherit;font-weight:600;cursor:pointer}.fb-extra button:disabled{opacity:.4}
.fb-mon.hit{animation:fbHit .45s}.fb-mon.lunge{animation:fbLunge .35s}.fb-mon.glow{animation:fbGlow .7s}.fb-mon.faint{animation:fbFaint .7s forwards}
@keyframes fbHit{0%,100%{transform:none;opacity:1}20%{transform:translateX(-10px);opacity:.3}40%{transform:translateX(10px);opacity:1}60%{transform:translateX(-6px);opacity:.3}80%{transform:translateX(6px)}}
@keyframes fbLunge{50%{transform:translate(14px,-10px) scale(1.1)}}
@keyframes fbGlow{50%{filter:drop-shadow(0 0 24px #ffd100) brightness(1.4)}}
@keyframes fbFaint{to{transform:translateY(40px) scale(.6);opacity:0}}
.fb-res{font-size:72px}.fb-fun{font:700 20px system-ui;color:#ffd100}
.fi-card{display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;border:1px solid #2c4262;background:#12223a;margin:0 0 8px}.fi-card>div{flex:1;min-width:0}.fi-card small{display:block;color:#9daec5;font-size:12px;margin-top:2px}
.fi-card.locked{opacity:.5}.fi-wild{background:linear-gradient(90deg,#163a26,#12223a);border-color:#2c6b45}.fi-av{font-size:34px}
.fi-badges{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.fi-badges span{font-size:26px;width:46px;height:46px;display:grid;place-items:center;border-radius:50%;background:#12223a;border:2px solid #2c4262;filter:grayscale(1);opacity:.35}.fi-badges span.on{filter:none;opacity:1;border-color:#ffd100;box-shadow:0 0 12px -2px #ffd100}
.ev-ov{display:grid;place-items:center}.ev-stage{text-align:center;max-width:420px}.ev-stage p{font-size:17px}.ev-mon{font-size:130px;transition:transform .15s}.ev-mon.done{animation:lbPop .6s cubic-bezier(.2,1.6,.4,1) both;filter:drop-shadow(0 0 34px #ffd100)}
.ev-mon.egg{animation:lbShake .2s linear infinite}
.sa-card{position:relative;width:100%;aspect-ratio:5/7;border-radius:12px;border:3px solid var(--rc);background:linear-gradient(160deg,color-mix(in srgb,var(--cc) 75%,#fff 10%),color-mix(in srgb,var(--cc) 45%,#0b1220));display:flex;flex-direction:column;padding:6px;box-sizing:border-box;overflow:hidden;color:#fff;box-shadow:0 6px 16px #0007;cursor:pointer}
.sa-top{display:flex;justify-content:space-between;font-size:10px;font-weight:800;letter-spacing:.04em;opacity:.9}
.sa-art{flex:1;display:grid;place-items:center;font-size:52px;background:radial-gradient(circle,#fff3,transparent 70%);border-radius:8px;margin:4px 0}
.sa-name{font:800 13px/1.15 system-ui;text-align:center;text-shadow:0 1px 2px #0008}.sa-cat{text-align:center;font-size:10px;opacity:.85;margin-bottom:4px}
.sa-stats{display:grid;grid-template-columns:1fr auto 1fr;gap:4px;align-items:center;background:#0006;border-radius:8px;padding:4px}.sa-stats div{text-align:center}.sa-stats small{display:block;font-size:8.5px;opacity:.85}.sa-stats b{font-size:17px}
.sa-stats .ov b{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--rc);color:#111;font-size:14px}
.sa-card.sm .sa-art{font-size:34px}.sa-card.sm .sa-name{font-size:10.5px}.sa-card.sm .sa-stats b{font-size:13px}.sa-card.sm .sa-stats .ov b{width:22px;height:22px;font-size:11px}.sa-card.sm{border-width:2px;padding:4px;border-radius:10px}
.sa-g::after,.sa-l::after,.sa-x::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,#fff6 45%,#ffe9 50%,#fff6 55%,transparent 70%);background-size:250% 100%;animation:saHolo 3.2s linear infinite;mix-blend-mode:overlay;pointer-events:none}
.sa-x{box-shadow:0 0 18px -2px #ff8000,0 6px 16px #0007}.sa-l{box-shadow:0 0 14px -3px #a335ee,0 6px 16px #0007}
@keyframes saHolo{from{background-position:150% 0}to{background-position:-100% 0}}
.sa-cnt{position:absolute;top:22px;right:6px;background:#000b;border-radius:99px;padding:1px 6px;font-size:11px;font-weight:800}
.sa-new{position:absolute;top:22px;left:6px;background:#ff3b5c;border-radius:4px;padding:1px 6px;font-size:10px;font-weight:900}
.sa-miss{background:#0f1b2d;border:2px dashed #2c4262;box-shadow:none;align-items:center;justify-content:center;color:#4d6280;cursor:default}.sa-miss span{font-size:11px}.sa-miss b{font-size:28px}
.sa-album{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
.sa-filter{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.sa-filter button,.er-tabs button{white-space:nowrap}.sa-filter button{border:1px solid #344b68;background:#14263d;color:#c3d6ee;border-radius:99px;padding:5px 11px;font:inherit;font-size:13px;cursor:pointer}.sa-filter button.on{background:#2563eb;border-color:#2563eb;color:#fff}
.sa-card.sel{outline:3px solid #ffd100;outline-offset:2px}.sa-card.used{filter:grayscale(1) brightness(.5);cursor:default}
.sa-back{background:repeating-linear-gradient(45deg,#0d2a52 0 10px,#0b2347 10px 20px);border-color:#ffd100;align-items:center;justify-content:center;text-align:center;color:#ffd100}.sa-back span{font-size:44px}.sa-back b{font:900 15px/1.1 system-ui;letter-spacing:.1em}
.sa-ov{display:block}.sa-pack{max-width:260px;margin:12vh auto 0;text-align:center;cursor:pointer}
.sa-packin{aspect-ratio:5/7;border-radius:14px;background:linear-gradient(160deg,#ffd100,#ff8000 45%,#c9402f);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#1a1000;box-shadow:0 0 40px -6px #ffd100;animation:lbShake .9s ease-in-out infinite}
.sa-packin span{font-size:80px}.sa-packin b{font:900 26px system-ui;letter-spacing:.08em}.sa-pack p{color:#c3d6ee}.sa-pack.tear .sa-packin{animation:saTear .55s forwards}
@keyframes saTear{to{transform:scale(1.25) rotate(8deg);opacity:0;filter:brightness(2)}}
.sa-reveal{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;max-width:760px;margin:10px auto}
.sa-flip{perspective:900px;aspect-ratio:5/7;cursor:pointer}.sa-inner{position:relative;width:100%;height:100%;transition:transform .6s;transform-style:preserve-3d}.sa-flip.on .sa-inner{transform:rotateY(180deg)}
.sa-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}.sa-face.front{transform:rotateY(180deg)}.sa-face .sa-card{height:100%}
.sa-flip.wow{animation:saWow 1s ease-out}@keyframes saWow{30%{filter:drop-shadow(0 0 30px #ff8000)}}
.sa-detail{max-width:280px;margin:6vh auto 0}.sa-flav{font-family:Georgia,serif;color:#ffd100;text-align:center}
.du-diff{display:grid;gap:8px;margin-top:12px}.du-diff .btn{display:flex;justify-content:space-between;align-items:center;padding:12px 14px}.du-diff small{color:#ffd100}
.du-board{max-width:560px;margin:0 auto}.du-score{display:flex;justify-content:space-between;align-items:center;background:#0d1524;border:2px solid #c9b57a;border-radius:12px;padding:8px 12px;font-size:14px}.du-score b{font-size:22px;color:#ffd100}
.du-foe{display:flex;gap:6px;justify-content:center;margin:12px 0}.du-mini{width:44px;height:58px;border-radius:8px;background:repeating-linear-gradient(45deg,#3a0d18 0 8px,#2a0a12 8px 16px);border:2px solid #c9402f;display:grid;place-items:center;font-size:24px}.du-mini.used{opacity:.35}
.du-in{max-width:120px;margin:0 auto}.du-prompt{text-align:center;font-weight:700;margin:10px 0}
.du-hand{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
.du-c{border:2px solid var(--rc);border-radius:10px;padding:6px 2px 5px;text-align:center;background:linear-gradient(160deg,var(--cc),color-mix(in srgb,var(--cc) 40%,#0b1220));cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0}
.du-c .e{font-size:26px}.du-c b{font-size:9.5px;line-height:1.15;height:22px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-word}
.du-c div{display:flex;flex-direction:column;gap:1px;font:800 12px system-ui;background:#0006;border-radius:6px;padding:2px 4px;width:calc(100% - 6px);box-sizing:border-box}.du-c.used{filter:grayscale(1) brightness(.45);cursor:default}
.du-clash{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;margin:18px 0}.du-clash small{display:block;text-align:center;color:#9daec5;margin-top:4px;font-size:12px}.du-vs{text-align:center;font:800 15px/1.4 system-ui;color:#ffd100}
.du-result{text-align:center;font:900 30px system-ui;animation:lbPop .5s cubic-bezier(.2,1.6,.4,1) both}.du-result.good{color:#2fd06b}.du-result.bad{color:#ff4d4d}.du-final{font:900 38px system-ui;color:#ffd100;margin:0}
.sh-list{display:grid;gap:8px}.sh-it{display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;border:1px solid #2c4262;background:#12223a}.sh-it>div{flex:1;min-width:0}.sh-it small{display:block;color:#9daec5;font-size:12px}.sh-e{font-size:34px}
.sh-earn{display:grid;gap:6px}.sh-earn div{background:#12223a;border-radius:10px;padding:8px 12px;font-size:13px}.sh-earn b{color:#ffd100}.sh-earn small{color:#9daec5}
.er-tabs{flex-wrap:nowrap!important;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px}`;
  document.head.append(st);

  /* ---------- Einhängen in den Testbereich ---------- */
  const TABS = { mon: renderMons, fight: renderFight, cards: renderCards, shop: renderShop };
  const mk = (id, label) => ({
    id, label,
    render(body, o) {
      BODY = body; CUR = id;
      if (!o.own) { body.innerHTML = '<p class="muted">Die Spiele laufen nur mit deinem eigenen Konto. Wähle oben bei „Ansehen als“ dich selbst.</p>'; return; }
      if (U !== o.uid) { U = o.uid; S = loadState(U); }
      C = o.ctx; GOT = o.got || 0;
      daily(); TABS[id]();
    }
  });
  window.mvFunTabs = [mk('mon', '🐾 Voltlinge'), mk('fight', '⚔️ Kampf'), mk('cards', '🃏 Karten'), mk('shop', '🛒 Shop')];
})();
