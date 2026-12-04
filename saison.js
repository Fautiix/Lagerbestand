/* Jahreszeiten-Styles: Winter, Herbst, Ostern, Sommer – als Pixel-Deko über der App.
   Eigenständige Zusatzdatei. Welcher Style gilt, legt der Admin für alle fest
   (Profil & Verwaltung → „Jahreszeiten-Style“). Gespeichert wird das in Supabase
   über app_v49_style_get / app_v49_style_set.
   Ganz entfernen: die Zeile mit saison.js aus index.html löschen. */
(function () {
  'use strict';
  if (window.__mvSaison) return;
  window.__mvSaison = true;

  var STYLES = ['aus', 'winter', 'herbst', 'ostern', 'sommer'];
  /* V53: „Automatisch“ wählt die Jahreszeit nach Datum */
  var CHOICES = ['aus', 'auto', 'winter', 'herbst', 'ostern', 'sommer'];
  var LABEL = { aus: 'Aus', auto: 'Automatisch', winter: 'Winter', herbst: 'Herbst', ostern: 'Ostern/Frühling', sommer: 'Sommer' };
  var KEY = 'mv-saison';
  var chosen = 'aus', style = 'aus';
  try { var saved = localStorage.getItem(KEY); if (CHOICES.indexOf(saved) >= 0) chosen = saved; } catch (e) {}
  style = effective(chosen);
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- Pixel-Bilder ---------- */
  var TREE = [
    '.......Y.......', '......YYY......', '.......G.......', '......GGG......', '.....GGRGG.....',
    '....WGGGGGW....', '......GGG......', '.....GGGGG.....', '....GGBGGGG....', '...GGGGGGRGG...',
    '..WWGGGGGGGWW..', '.....GGGGG.....', '....GGGGGGG....', '...GGRGGGBGG...', '..GGGGGGGGGGG..',
    '.WWGGGYGGGGGWW.', '......TTT......', '......TTT......'
  ];
  var SANTA = [
    '....RRRR....', '...RRRRRR...', '..RRRRRRRWW.', '..WWWWWWWWW.', '..SSSSSSSS..',
    '..SKSSSSKS..', '..WWSSSSWW..', '..WWWWWWWW..', '...WWWWWW...', '.RRRWWWWRRR.',
    'RRRRRWWRRRRR', 'SRRKKYYKKRRS', '.RRRRRRRRRR.', '..RRR..RRR..', '..KKK..KKK..'
  ];
  var SANTA_WAVE = [SANTA.slice(), SANTA.slice()];
  SANTA_WAVE[0][7] = '..WWWWWWWW.S'; SANTA_WAVE[0][8] = '...WWWWWW..R';
  SANTA_WAVE[1][6] = '..WWSSSSWW.S'; SANTA_WAVE[1][7] = '..WWWWWWWW.R'; SANTA_WAVE[1][8] = '...WWWWWW..R';
  for (var wi = 0; wi < 2; wi++) {
    SANTA_WAVE[wi][9] = '.RRRWWWWRRRR'; SANTA_WAVE[wi][10] = 'RRRRRWWRRRR.'; SANTA_WAVE[wi][11] = 'SRRKKYYKKRR.';
  }
  var SLEIGH = [
    '.......RRR......', '..GGG.RRRRW.....', '.GGGGGWWWW......', '.GGGGGSSSS......', '.GGGGGWWWW......',
    'RGGGGRRRRRR....R', 'RRRRRRRRRRRR..RR', 'RRRRRRRRRRRRRRR.', '.RRRRRRRRRRRRR..', '..Y....Y....Y...',
    '.YYYYYYYYYYYYYYY'
  ];
  var DEER_TOP = [
    '.........D.D.', '..........D..', '.........BBB.', '.........BBBN', 'WBBBBBBBBBB..', '.BBBBBBBBB...', '.BBBBBBBBB...'
  ];
  var DEER_LEGS = [
    ['.B.B....B.B..', '.B.B....B.B..', '.K.K....K.K..'],
    ['.B.B....B.B..', 'B...B..B...B.', 'K...K..K...K.']
  ];
  var GIFT = ['.Y.Y.', 'CCYCC', 'YYYYY', 'CCYCC', 'CCYCC'];
  var SNOWMAN = [
    '...KKK...', '..KKKKK..', '...WWW...', '..WKWKW..', '..WWOWW..', '...WWW...',
    '..RRRRR..', '.WWWWWWW.', 'WWWWKWWWW', 'WWWWWWWWW', 'WWWWKWWWW', '.WWWWWWW.'
  ];
  var BOOT = [
    '..R..G...', '.RW.GG...', 'WWWWWW...', 'WWWWWW...', '.RRRR....', '.RRRR....',
    '.RRRR....', '.RRRRR...', '.RRRRRRR.', '.RRRRRRRR', '.RRRRRRRR', '.KKKKKKKK'
  ];
  var MOON = ['..MMM..', '.MM....', 'MM.....', 'MM.....', 'MM.....', '.MM....', '..MMM..'];
  var SUN = [
    '....Y....', '.Y.....Y.', '...YYY...', '..YYYYY..', 'Y.YYYYY.Y', '..YYYYY..', '...YYY...', '.Y.....Y.', '....Y....'
  ];
  var LEAFTREE = [
    '....CCCCC....', '..CCCCCCCCC..', '.CCCcCCCCCCC.', 'CCCCCCCcCCCCC', 'CCcCCCCCCCCCC', 'CCCCCCCCCcCCC',
    'CCCCcCCCCCCCC', '.CCCCCCCcCCC.', '..CCCCCCCCC..', '....CTTTC....', '.....TTT.....', '.....TTT.....',
    '.....TTT.....', '.....TTT.....', '.....TTT.....', '....TTTTT....'
  ];
  var PUMPKIN = ['...G...', '.OOOOO.', 'OOoOoOO', 'OOoOoOO', 'OOoOoOO', '.OOOOO.'];
  var BUNNY = [
    '.W.W....', '.W.W....', '.W.W....', '.WWW....', 'WKWKW...', 'WWPWW...', '.WWWWWW.', '.WWWWWWW', '.WWWWWWW', '.WW..WW.'
  ];
  var EGG = ['.CC.', 'CCCC', 'cccc', 'CCCC', '.CC.'];
  var FLOWER = ['.P.', 'PYP', '.P.', '.G.', '.G.'];
  var BUTTERFLY = [['P.K.P', 'PPKPP', 'P.K.P'], ['..K..', '.PKP.', '..K..']];
  /* V53: neue Figuren */
  var SQUIRREL = [
    ['..TTT......', '.TTTTT.....', 'TTT.TT..B..', 'TT..TT.BBB.', '....TTBBKBB', '.....TBBBB.', '.....BBBWB.', '....BBBBW..', '....B..B...'],
    ['..TTT......', '.TTTTT.....', 'TTT.TT..B..', 'TT..TT.BBB.', '....TTBBKBB', '.....TBBBB.', '.....BBBWB.', '....BBBBW..', '...B....B..']
  ];
  var SQ_COL = { T: '#B5602B', B: '#D9803A', K: '#2A2A2A', W: '#F2D3A8' };
  var HEDGEHOG = ['...SSSS...', '.SSSSSSS..', 'SSSSSSSSFF', 'SSSSSSSFFK', '.F.F..F.F.'];
  var HEDGE_COL = { S: '#6B5236', F: '#D9B48A', K: '#2A2A2A' };
  var BAT = [['B.....B', 'BB.K.BB', '.BBBBB.', '...B...'], ['.......', '.BB.BB.', 'BBBKBBB', 'B..B..B']];
  var BAT_COL = { B: '#2B2240', K: '#F6D25A' };
  var PUMPKIN_FACE = ['...G...', '.OOOOO.', 'OLOoOLO', 'OOOLOOO', 'OLLLLLO', '.OOOOO.'];
  var EGG_W = ['..WW..', '.WWWW.', 'WWWWWW', 'WWWWWW', 'WWWWWW', '.WWWW.'];
  var EGG_CRACK = ['..WW..', '.WWKW.', 'WWKKWW', 'WKWWKW', 'WWWWWW', '.WWWW.'];
  var CHICK = ['..YY..', '.YYKY.', '.YYYYO', '..YY..', 'W.YY.W', 'WWWWWW'];
  var CHICK_COL = { W: '#F4F6F8', K: '#5A6170', Y: '#F6D25A', O: '#F2994A' };
  var BEE = [['.WW.', 'YKYK'], ['....', 'YKYK']];
  var BEE_COL = { W: '#DDEBFF', Y: '#F6D25A', K: '#2A2A2A' };
  var CLOUD = ['....WWWW......', '..WWWWWWWW.WW.', '.WWWWWWWWWWWWW', 'WWWWWWWWWWWWWW'];
  var SUN_CORE = ['.YYY.', 'YYYYY', 'YYYYY', 'YYYYY', '.YYY.'];
  var ROBIN = ['.BB...', 'BKBB..', 'RRBBBB', 'RRBB..', '.K.K..'];
  var ROBIN_COL = { B: '#8A5A3C', K: '#2A2A2A', R: '#E0703A' };
  var TREE_SNOW_COL = { G: '#2F9E5B', g: '#237A46', T: '#7A4E2D', Y: '#F4F6F8', R: '#F4F6F8', B: '#F4F6F8', W: '#F4F6F8' };
  var EGG_COLS = [['#6EA8FF', '#F6D25A'], ['#F7B6D2', '#F4F6F8'], ['#B48CF2', '#7BE0A6'], ['#F2994A', '#F4F6F8']];

  var TREE_COL = { G: '#2F9E5B', g: '#237A46', T: '#7A4E2D', Y: '#F6D25A', R: '#E5534B', B: '#6EA8FF', W: '#F4F6F8' };
  var LIGHT_ON = { R: '#FF8A80', B: '#B5D3FF', Y: '#FFF1A8' };
  var SANTA_COL = { R: '#D8443C', W: '#F4F6F8', S: '#F1C29B', K: '#3A3F4A', Y: '#F2C14E' };
  var SLEIGH_COL = { R: '#C93A33', W: '#F4F6F8', S: '#F1C29B', G: '#2F9E5B', Y: '#F2C14E' };
  var DEER_COL = { B: '#9A6A3C', D: '#6B4A2A', N: '#9A6A3C', K: '#3A3F4A', W: '#F4F6F8' };
  var LEAD_COL = { B: '#9A6A3C', D: '#6B4A2A', N: '#FF5A4F', K: '#3A3F4A', W: '#F4F6F8' };
  var SNOWMAN_COL = { W: '#F4F6F8', K: '#5A6170', O: '#F2994A', R: '#D8443C' };
  var BOOT_COL = { R: '#D8443C', W: '#F4F6F8', G: '#2F9E5B', K: '#5A6170' };
  /* Geschenke: Abstand vom Baum in Pixel-Einheiten (x) und Höhe über dem Boden (up). */
  var GIFTS = [
    { x: 10, up: 0, c: '#E5534B', y: '#F6D25A' }, { x: 0, up: 0, c: '#6EA8FF', y: '#F4F6F8' },
    { x: -31, up: 0, c: '#B48CF2', y: '#F6D25A' }, { x: -37, up: 0, c: '#2F9E5B', y: '#F4F6F8' },
    { x: -34, up: 5, c: '#F2994A', y: '#F4F6F8' }, { x: -43, up: 0, c: '#E5534B', y: '#F4F6F8' }
  ];
  var CARDS = '.card,.stat-card,.desk31-metric,.home-tile,.site-card,.vehicle-card,.material-card,.note-card';
  var LEAF_COLORS = ['#E0862F', '#C2611F', '#F2C14E', '#B5462B', '#9A6A3C'];
  var PETAL_COLORS = ['#F7B6D2', '#FBD3E4', '#F4F6F8'];
  var SPARK_COLORS = ['#FF8A80', '#F6D25A', '#B5D3FF', '#B48CF2', '#7BE0A6', '#F4F6F8'];

  var canvas, ctx;
  var W = 0, H = 0, px = 4, raf = 0, last = 0, lastT = 0, frame = 0, navOff = 0;
  var parts = [], stars = [], extras = [];
  var fly = null, nextFly = 0, gifts = 1, special = '';
  var snowEls = [], snowInfo = new WeakMap(), snowSeed = 0;
  var waveUntil = 0, wind = { start: 0, dur: 0, dir: 1, next: 0 }, fwNext = 0;
  var night = false, advent = 0, xmas = false, eOff = 99;
  var aur = { next: 0, start: 0, dur: 0 }, shoot = null, shootNext = 0, clouds = [], flies = [], batList = [];
  var sq = { next: 0, t0: 0, k: 0 }, bun = { x: 0, dir: -1, hop: -1 }, robin = { x: 0, dir: -1, next: 0, hopT: 0 };
  var mart = { t0: 0 }, bfl = { start: 0 }, lastBurst = 0, lastBase = 0;
  var lastBunny = null, lastBfly = null, lastTree = null, sayUntil = 0, sayText = '';

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function snap(v) { return Math.round(v / px) * px; }

  /* ---------- Datum ---------- */
  function specialDay() {
    var n = new Date(), m = n.getMonth(), d = n.getDate();
    if (m === 11 && d === 6) return 'nikolaus';
    if ((m === 11 && d === 31) || (m === 0 && d === 1)) return 'silvester';
    return '';
  }
  /* Je näher Heiligabend rückt, desto mehr Geschenke: 1 bis 6, nach dem 26.12. keine mehr. */
  function giftCount() {
    var now = new Date(), y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    if (m === 11 && d >= 24 && d <= 26) return GIFTS.length;
    if (m <= 1 || (m === 11 && d > 26)) return 0;
    var days = Math.ceil((new Date(y, 11, 24) - now) / 86400000);
    return Math.max(1, Math.min(GIFTS.length, GIFTS.length - Math.ceil(days / 7)));
  }

  /* V53: Ostern, Advent, Tag/Nacht, automatische Jahreszeit */
  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mo - 1, da);
  }
  function today() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function dayDiff(a, b) { return Math.round((a - b) / 86400000); }
  function easterOffset() { var t = today(); return dayDiff(t, easter(t.getFullYear())); }
  function easterWindow() { var o = easterOffset(); return o >= -14 && o <= 7; }
  function firstAdvent(y) { var x = new Date(y, 11, 24); x.setDate(24 - x.getDay() - 21); return x; }
  function adventCount() {
    var t = today(), f = firstAdvent(t.getFullYear());
    if (t < f || (t.getMonth() === 11 && t.getDate() > 26)) return 0;
    return Math.min(4, Math.floor(dayDiff(t, f) / 7) + 1);
  }
  function christmasTime() {
    var t = today(), m = t.getMonth(), d = t.getDate();
    return (m === 10 && d >= 15) || m === 11 || (m === 0 && d <= 6);
  }
  function autoStyle() {
    var t = today(), m = t.getMonth(), o = easterOffset();
    if (o >= -14 && o <= 7) return 'ostern';
    if (m <= 1 || t >= firstAdvent(t.getFullYear())) return 'winter';
    if (m <= 4) return 'ostern';
    if (m <= 7) return 'sommer';
    return 'herbst';
  }
  function effective(c) { return c === 'auto' ? autoStyle() : c; }
  function isNight() {
    var n = new Date(), h = n.getHours(), m = n.getMonth();
    if (m >= 4 && m <= 7) return h >= 21 || h < 6;
    if (m >= 10 || m <= 1) return h >= 17 || h < 7;
    return h >= 19 || h < 7;
  }
  function herbstDay() {
    var t = today(), m = t.getMonth(), d = t.getDate();
    if ((m === 9 && d >= 29) || (m === 10 && d === 1)) return 'halloween';
    if (m === 10 && d >= 10 && d <= 11) return 'martin';
    return '';
  }

  /* ---------- Zeichnen ---------- */
  function sprite(rows, col, x, y, o) {
    o = o || {};
    var p = o.p || px;
    for (var r = 0; r < rows.length; r++) {
      var line = rows[r], n = line.length;
      for (var c = 0; c < n; c++) {
        var ch = line.charAt(c);
        if (ch === '.') continue;
        var color = col[ch];
        if (o.shade && ch === o.shade && c > n / 2) color = o.dark;
        if (o.lights && !reduce && LIGHT_ON[ch] && (Math.floor(o.lights / 600) + r + c) % 2 === 0) color = LIGHT_ON[ch];
        ctx.fillStyle = color;
        ctx.fillRect(x + (o.flip ? n - 1 - c : c) * p, y + r * p, p, p);
      }
    }
  }

  function navOffset() {
    var el = document.querySelector('.v38-bottom, .bottom-nav');
    if (!el) return 0;
    var r = el.getBoundingClientRect();
    if (r.height > 0 && r.top > H / 2 && r.top < H) return Math.round(H - r.top);
    return 0;
  }

  function makeParts() {
    parts = []; stars = []; extras = []; fly = null; nextFly = 0; fwNext = 0;
    clouds = []; flies = []; batList = []; aur = { next: 0, start: 0, dur: 0 }; shoot = null; shootNext = 0;
    var i, n;
    if (style === 'winter') {
      n = Math.min(130, Math.round(W * H / 11000));
      for (i = 0; i < n; i++) parts.push({ x: rnd(0, W), y: rnd(0, H), v: rnd(14, 48), ph: rnd(0, 6.28), amp: rnd(6, 20), big: Math.random() < 0.18, a: rnd(0.3, 0.85) });
    } else if (style === 'herbst') {
      n = Math.min(45, Math.round(W * H / 30000));
      for (i = 0; i < n; i++) parts.push({ x: rnd(0, W), y: rnd(0, H), v: rnd(18, 40), ph: rnd(0, 6.28), amp: rnd(20, 45), col: pick(LEAF_COLORS), big: Math.random() < 0.5, a: 0.9 });
    } else if (style === 'ostern') {
      n = Math.min(40, Math.round(W * H / 32000));
      for (i = 0; i < n; i++) parts.push({ x: rnd(0, W), y: rnd(0, H), v: rnd(10, 24), ph: rnd(0, 6.28), amp: rnd(15, 35), col: pick(PETAL_COLORS), big: Math.random() < 0.3, a: 0.75 });
    } else if (style === 'sommer') {
      n = Math.min(22, Math.round(W * H / 60000));
      for (i = 0; i < n; i++) parts.push({ x: rnd(0, W), y: rnd(0, H), v: rnd(3, 8), vx: rnd(8, 20), ph: rnd(0, 6.28), amp: rnd(8, 18), col: '#F4F6F8', big: false, a: 0.5 });
      for (i = 0; i < 3; i++) clouds.push({ y: Math.round(rnd(90, Math.max(100, H * 0.28))), sp: rnd(6, 14), off: rnd(0, W + 200), s: i === 1 ? 2 : 1 });
      n = Math.min(16, Math.round(W / 45));
      for (i = 0; i < n; i++) flies.push({ x: rnd(0, W), y: rnd(H * 0.45, Math.max(H * 0.5, H - 90)), ph: rnd(0, 6.28) });
    }
    n = style === 'winter' ? Math.min(40, Math.round(W / 40)) : Math.min(18, Math.round(W / 70));
    for (i = 0; i < n; i++) stars.push({ x: snap(rnd(0, W)), y: snap(rnd(70, H * 0.45)), ph: rnd(0, 6.28) });
  }

  function windForce(t) {
    if ((style !== 'winter' && style !== 'herbst') || reduce) return 0;
    if (!wind.next) wind.next = t + rnd(12000, 25000);
    if (t > wind.next) { wind.start = t; wind.dur = rnd(3500, 6000); wind.dir = Math.random() < 0.5 ? -1 : 1; wind.next = t + wind.dur + rnd(20000, 45000); }
    var k = (t - wind.start) / wind.dur;
    return k > 0 && k < 1 ? Math.sin(Math.PI * k) * 110 * wind.dir : 0;
  }

  function ambient(t, dt) {
    if (style === 'sommer' && night) return;
    var floor = H - navOff, force = windForce(t);
    for (var i = 0; i < parts.length; i++) {
      var f = parts[i];
      f.y += f.v * dt;
      f.x += ((f.vx || 0) + force * (0.5 + f.a)) * dt;
      if (f.y > floor) { f.y = -3 * px; f.x = rnd(0, W); }
      if (f.x > W + 30) f.x = -20; else if (f.x < -30) f.x = W + 20;
      var x = snap(f.x + Math.sin(f.ph + t / 1400) * f.amp), y = snap(f.y);
      ctx.globalAlpha = f.a;
      ctx.fillStyle = f.col || '#FFFFFF';
      if (style === 'winter') {
        if (f.big) { ctx.fillRect(x, y - px, px, 3 * px); ctx.fillRect(x - px, y, 3 * px, px); }
        else ctx.fillRect(x, y, px, px);
      } else if (f.big) {
        ctx.fillRect(x, y, 2 * px, px); ctx.fillRect(x + px, y + px, 2 * px, px);
      } else {
        ctx.fillRect(x, y, px, px); ctx.fillRect(x + px, y + px, px, px);
      }
    }
    ctx.globalAlpha = 1;
  }

  function sky(t) {
    var i;
    if (night) {
      ctx.fillStyle = '#FFFFFF';
      for (i = 0; i < stars.length; i++) {
        var s = stars[i];
        ctx.globalAlpha = reduce ? 0.3 : 0.18 + 0.22 * (1 + Math.sin(s.ph + t / 900)) / 2;
        ctx.fillRect(s.x, s.y, px, px);
      }
      if (style === 'winter') { aurora(t); shootingStar(t); }
      ctx.globalAlpha = 0.6;
      sprite(MOON, { M: '#F2E9B8' }, W - 7 * px - 20, 76);
    } else if (style === 'sommer') {
      sunRays(t);
      drawClouds(t);
    } else {
      ctx.globalAlpha = style === 'winter' ? 0.35 : 0.5;
      sprite(SUN_CORE, { Y: style === 'herbst' ? '#F2C14E' : '#F6E7B0' }, W - 7 * px - 20, 80);
    }
    ctx.globalAlpha = 1;
  }
  function sunRays(t) {
    var x0 = W - 9 * px - 20, y0 = 76, cx = x0 + 2.5 * px, cy = y0 + 2.5 * px;
    ctx.globalAlpha = 0.85;
    sprite(SUN_CORE, { Y: '#F6D25A' }, x0, y0);
    ctx.fillStyle = '#F6D25A';
    for (var k = 0; k < 8; k++) {
      var a = k * Math.PI / 4, len = reduce ? 2 : 1 + Math.round(1.5 + 1.5 * Math.sin(t / 380 + k * 1.7));
      for (var r = 4; r < 4 + len; r++) ctx.fillRect(snap(cx + Math.cos(a) * r * px - px / 2), snap(cy + Math.sin(a) * r * px - px / 2), px, px);
    }
    ctx.globalAlpha = 1;
  }
  function drawClouds(t) {
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i], x = ((t / 1000) * c.sp + c.off) % (W + 200) - 100;
      ctx.globalAlpha = 0.26;
      sprite(CLOUD, { W: '#F4F6F8' }, snap(x), c.y, { p: px * c.s });
    }
    ctx.globalAlpha = 1;
  }
  /* Polarlicht – ganz selten, nur nachts im Winter */
  function aurora(t) {
    if (reduce) return;
    if (!aur.next) aur.next = t + rnd(60000, 180000);
    if (!aur.start && t > aur.next) { aur.start = t; aur.dur = rnd(20000, 32000); }
    if (!aur.start) return;
    var k = (t - aur.start) / aur.dur;
    if (k >= 1) { aur.start = 0; aur.next = t + rnd(240000, 480000); return; }
    var fade = Math.sin(Math.PI * k), cols = ['#7BE0A6', '#5CC8A8', '#B48CF2'], step = 2 * px;
    for (var b = 0; b < 3; b++) {
      ctx.fillStyle = cols[b];
      for (var x = 0; x < W; x += step) {
        var y = 70 + b * 14 + Math.sin(x / 140 + t / 2200 + b) * 22 + Math.sin(x / 57 + t / 1300) * 6;
        var h = 26 + Math.sin(x / 90 + t / 1700 + b * 2) * 12;
        ctx.globalAlpha = fade * (0.07 + 0.05 * Math.sin(x / 70 + t / 900 + b));
        ctx.fillRect(x, snap(y), step, snap(h));
      }
    }
    ctx.globalAlpha = 1;
  }
  /* Sternschnuppe */
  function shootingStar(t) {
    if (reduce) return;
    if (!shootNext) shootNext = t + rnd(15000, 40000);
    if (!shoot && t > shootNext) shoot = { x: rnd(W * 0.3, W * 0.95), y: rnd(60, H * 0.3), t0: t, vx: -rnd(260, 380), vy: rnd(90, 150) };
    if (!shoot) return;
    var k = (t - shoot.t0) / 900;
    if (k >= 1) { shoot = null; shootNext = t + rnd(25000, 70000); return; }
    var hx = shoot.x + shoot.vx * k * 0.9, hy = shoot.y + shoot.vy * k * 0.9;
    ctx.fillStyle = '#FFFFFF';
    for (var i = 0; i < 8; i++) {
      ctx.globalAlpha = (1 - k) * (1 - i / 8);
      ctx.fillRect(snap(hx - shoot.vx * 0.012 * i), snap(hy - shoot.vy * 0.012 * i), px, px);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Schnee, der auf den Karten liegen bleibt ---------- */
  function collectSnowEls() {
    if (style !== 'winter') { snowEls = []; return; }
    var list = document.querySelectorAll(CARDS), out = [], i, el;
    for (i = 0; i < list.length && out.length < 60; i++) {
      el = list[i];
      if (el.parentElement && el.parentElement.closest(CARDS)) continue;
      out.push(el);
    }
    el = document.querySelector('.v38-bottom, .bottom-nav');
    if (el) out.push(el);
    for (i = 0; i < out.length; i++) {
      if (!snowInfo.has(out[i])) snowInfo.set(out[i], { t: Date.now(), seed: ++snowSeed, nav: out[i] === el, cleared: {}, box: null });
    }
    snowEls = out;
  }
  function hash(n) {
    n = Math.imul(n ^ (n >>> 15), 2246822519);
    n = Math.imul(n ^ (n >>> 13), 3266489917);
    return (n ^ (n >>> 16)) >>> 0;
  }
  function capHeight(info, c, now) {
    var h = hash(info.seed * 7919 + (c >> 1));
    var since = info.cleared[c] || info.t;
    var age = (now - since) / 1000 - (info.cleared[c] ? 0 : (h >> 4) % 25);
    return Math.max(0, Math.floor((1 + h % 3) * Math.min(1, age / 60)));
  }
  function snowCaps() {
    if (reduce) return;
    var now = Date.now(), step = 2 * px;
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = '#F4F6F8';
    for (var i = 0; i < snowEls.length; i++) {
      var info = snowInfo.get(snowEls[i]);
      if (!info) continue;
      var r = snowEls[i].getBoundingClientRect();
      info.box = null;
      if (((W < 700 || H < 500) && !info.nav) || r.width < 120 || r.bottom < 0 || r.top > H || r.top < 4 * px) continue;
      var inset = info.nav ? 0 : 12;
      var x0 = snap(r.left + inset), cols = Math.floor((r.width - 2 * inset) / step), top = Math.round(r.top);
      info.box = { x0: x0, cols: cols, top: top };
      for (var c = 0; c < cols; c++) {
        var g = capHeight(info, c, now);
        if (g > 0) ctx.fillRect(x0 + c * step, top - g * px, step, g * px);
      }
    }
    ctx.globalAlpha = 1;
  }
  /* Mit Finger oder Maus über die Schneekante fahren: der Schnee fällt herunter. */
  function wipe(x, y) {
    if (style !== 'winter' || reduce) return;
    var now = Date.now(), step = 2 * px;
    for (var i = 0; i < snowEls.length; i++) {
      var info = snowInfo.get(snowEls[i]);
      if (!info || !info.box) continue;
      var b = info.box;
      if (y < b.top - 4 * px - 6 || y > b.top + 12) continue;
      var c0 = Math.floor((x - b.x0) / step);
      for (var c = c0 - 2; c <= c0 + 2; c++) {
        if (c < 0 || c >= b.cols) continue;
        var g = capHeight(info, c, now);
        if (g <= 0) continue;
        info.cleared[c] = now;
        if (extras.length < 400) extras.push({ kind: 'clump', x: b.x0 + c * step, y: b.top - g * px, w: step, h: g * px, vx: rnd(-12, 12), vy: rnd(10, 40) });
      }
    }
  }

  /* ---------- Fliegende und fallende Teile ---------- */
  function dropGift(x, y) {
    if (extras.length < 400) extras.push({ kind: 'gift', x: x, y: y, vx: 0, vy: 20, g: pick(GIFTS) });
  }
  function firework(t) {
    if (special !== 'silvester' || reduce) return;
    if (!fwNext) fwNext = t + 800;
    if (t < fwNext) return;
    fwNext = t + rnd(1200, 3400);
    var x = rnd(W * 0.15, W * 0.85), y = rnd(H * 0.12, H * 0.42), col = pick(SPARK_COLORS);
    var col2 = pick(SPARK_COLORS);
    for (var i = 0; i < 44 && extras.length < 400; i++) {
      var a = (i / 44) * 6.283, sp = i % 2 ? rnd(110, 170) : rnd(50, 90);
      extras.push({ kind: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(1.4, 2.2), col: i % 2 ? col : col2 });
    }
  }
  function drawExtras(dt) {
    var floor = H - navOff;
    for (var i = extras.length - 1; i >= 0; i--) {
      var e = extras[i];
      if (e.kind === 'bit' || e.kind === 'egg') {
        e.life -= dt;
        if (e.life <= 0) { extras.splice(i, 1); continue; }
        e.vy += e.g * dt; e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.kind === 'bit') { e.vx *= 1 - 1.5 * dt; }
        if (e.kind === 'egg' && e.y >= e.floor) { e.y = e.floor; e.vy = 0; e.vx = 0; }
        ctx.globalAlpha = Math.min(1, e.life);
        if (e.kind === 'egg') sprite(EGG, { C: e.c[0], c: e.c[1] }, snap(e.x), snap(e.y));
        else { ctx.fillStyle = e.col; ctx.fillRect(snap(e.x), snap(e.y), e.sz * px, px); }
        continue;
      }
      e.vy += (e.kind === 'spark' ? 45 : 320) * dt;
      e.x += e.vx * dt; e.y += e.vy * dt;
      if (e.kind === 'spark') {
        e.life -= dt;
        if (e.life <= 0) { extras.splice(i, 1); continue; }
        ctx.globalAlpha = Math.min(1, e.life);
        ctx.fillStyle = e.col;
        ctx.fillRect(snap(e.x), snap(e.y), px, px);
        ctx.globalAlpha = Math.min(1, e.life) * 0.45;
        ctx.fillRect(snap(e.x - e.vx * 0.06), snap(e.y - e.vy * 0.06), px, px);
        e.vx *= 1 - 1.2 * dt; e.vy *= 1 - 1.2 * dt;
      } else if (e.y > floor) {
        extras.splice(i, 1);
      } else if (e.kind === 'clump') {
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#F4F6F8';
        ctx.fillRect(snap(e.x), snap(e.y), e.w, e.h);
      } else {
        ctx.globalAlpha = 1;
        sprite(GIFT, { C: e.g.c, Y: e.g.y }, snap(e.x), snap(e.y));
      }
    }
    ctx.globalAlpha = 1;
  }

  /* Schlitten mit zwei Rentieren, fliegt ab und zu quer über den Bildschirm. */
  var FLY_W = 46;
  function flight(t, dt) {
    if (reduce) return;
    if (!nextFly) nextFly = t + 6000;
    if (!fly) {
      if (t < nextFly) return;
      var dir = Math.random() < 0.5 ? 1 : -1;
      fly = { dir: dir, x: dir > 0 ? -FLY_W * px : W, y: Math.round(H * rnd(0.1, 0.35)), drop: rnd(W * 0.3, W * 0.7), dropped: false, x0: 0, y0: 0 };
    }
    fly.x += fly.dir * Math.max(60, W / 9) * dt;
    if (fly.x > W || fly.x < -FLY_W * px) { fly = null; nextFly = t + rnd(45000, 100000); return; }
    var flip = fly.dir < 0;
    var x0 = snap(fly.x), y0 = snap(fly.y + Math.sin(t / 700) * 3 * px);
    fly.x0 = x0; fly.y0 = y0;
    function at(off, w) { return x0 + (flip ? FLY_W - off - w : off) * px; }
    if (!fly.dropped && (fly.x - fly.drop) * fly.dir > 0) { fly.dropped = true; dropGift(at(2, 5), y0 + 6 * px); }
    var legs = DEER_LEGS[Math.floor(t / 180) % 2];
    ctx.fillStyle = '#C9A15A';
    ctx.fillRect(at(15, 19), y0 + 6 * px, 19 * px, px);
    sprite(SLEIGH, SLEIGH_COL, at(0, 16), y0, { flip: flip });
    for (var i = 0; i < 2; i++) {
      var dx = at(18 + i * 15, 13), dy = y0 + px + (Math.floor(t / 360 + i) % 2) * px;
      var col = i === 1 ? LEAD_COL : DEER_COL;
      sprite(DEER_TOP, col, dx, dy, { flip: flip });
      sprite(legs, col, dx, dy + DEER_TOP.length * px, { flip: flip });
    }
  }

  /* ---------- Szene unten rechts ---------- */
  function winterBox() {
    var gh = 2 * px, base = H - navOff - gh, treeX = W - 17 * px, santaX = treeX - 13 * px, i;
    var left = treeX - 26 * px, wreathX = 0;
    if (xmas) {
      for (i = 0; i < gifts; i++) left = Math.min(left, treeX + (GIFTS[i].x - 2) * px);
      if (advent) { wreathX = left - 18 * px; left = wreathX - 3 * px; }
    } else left = treeX - 46 * px;
    var robinTo = left;
    left -= 14 * px;
    return { base: base, gh: gh, treeX: treeX, santaX: santaX, left: left, wreathX: wreathX, robinFrom: left + 2 * px, robinTo: robinTo, xmas: xmas };
  }
  /* Adventskranz – brennende Kerzen je nach Adventssonntag */
  function wreath(x, base, t) {
    var y = base - 3 * px, i;
    ctx.fillStyle = '#2F7A47'; ctx.fillRect(x, y, 16 * px, 2 * px);
    ctx.fillStyle = '#3FA654'; for (i = 0; i < 16; i += 2) ctx.fillRect(x + i * px, y - px, px, px);
    ctx.fillStyle = '#E5534B'; for (i = 1; i < 16; i += 4) ctx.fillRect(x + i * px, y, px, px);
    for (i = 0; i < 4; i++) {
      var cx = x + (2 + i * 4) * px;
      ctx.fillStyle = '#C93A33'; ctx.fillRect(cx, y - 5 * px, 2 * px, 4 * px);
      ctx.fillStyle = '#F08A82'; ctx.fillRect(cx, y - 5 * px, px, px);
      if (i < advent) {
        var fl = reduce ? 0 : Math.floor(t / 170 + i * 3) % 3, fx = cx + (fl === 2 ? px : 0);
        ctx.fillStyle = '#F2994A'; ctx.fillRect(fx, y - 6 * px, px, px);
        ctx.fillStyle = '#F6D25A'; ctx.fillRect(fx, y - 7 * px, px, px);
        ctx.fillStyle = '#FFF1A8'; if (fl !== 1) ctx.fillRect(fx, y - 8 * px, px, px);
      } else { ctx.fillStyle = '#3A3F4A'; ctx.fillRect(cx, y - 6 * px, px, px); }
    }
  }
  /* Sprechblase des Schneemanns */
  function bubble(text, cx, y) {
    ctx.font = 'bold ' + (px * 3 + 2) + 'px monospace';
    var w = Math.ceil(ctx.measureText ? ctx.measureText(text).width : text.length * 8) + 4 * px, h = 5 * px;
    var x = Math.max(4, Math.min(W - w - 4, snap(cx - w / 2))), yy = snap(y - h);
    ctx.globalAlpha = 0.92; ctx.fillStyle = '#F4F6F8';
    ctx.fillRect(x + px, yy, w - 2 * px, h); ctx.fillRect(x, yy + px, w, h - 2 * px); ctx.fillRect(snap(cx), yy + h, px, px);
    ctx.globalAlpha = 1; ctx.fillStyle = '#2A3142'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, yy + h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
  }
  function daysToXmas() { var t = today(), x = new Date(t.getFullYear(), 11, 24); return dayDiff(x, t); }
  /* Rotkehlchen hüpft im Schnee */
  function robinDraw(t, from, to, base) {
    if (to - from < 8 * px) return;
    if (!robin.x || robin.x < from || robin.x > to) robin.x = (from + to) / 2;
    var dy = 0;
    if (!reduce) {
      if (t > robin.next) {
        robin.next = t + rnd(700, 1700);
        if (Math.random() < 0.3) robin.dir *= -1;
        var nx = robin.x + robin.dir * 2 * px;
        if (nx < from || nx > to - 6 * px) { robin.dir *= -1; nx = robin.x + robin.dir * 2 * px; }
        robin.x = nx; robin.hopT = t;
      }
      var k = (t - robin.hopT) / 260;
      if (k < 1) dy = -Math.round(Math.sin(Math.PI * k) * 2) * px;
    }
    sprite(ROBIN, ROBIN_COL, snap(robin.x), base - ROBIN.length * px + dy, { flip: robin.dir > 0 });
  }
  /* Kind auf dem Schlitten (Winter nach Weihnachten) */
  function sled(t, s) {
    if (reduce) return;
    var cyc = t % 9000;
    if (cyc > 3600) return;
    var k = cyc / 3600, start = s.treeX - 10 * px, end = s.robinTo + 2 * px;
    var x = snap(start - (start - end) * (k * k * (3 - 2 * k))), b = s.base;
    ctx.fillStyle = '#7A4E2D'; ctx.fillRect(x, b - px, 8 * px, px); ctx.fillRect(x - px, b - 2 * px, px, px);
    ctx.fillStyle = '#C93A33'; ctx.fillRect(x + px, b - 2 * px, 6 * px, px);
    ctx.fillStyle = '#6EA8FF'; ctx.fillRect(x + 3 * px, b - 5 * px, 3 * px, 3 * px);
    ctx.fillStyle = '#F1C29B'; ctx.fillRect(x + 3 * px, b - 7 * px, 2 * px, 2 * px);
    ctx.fillStyle = '#E5534B'; ctx.fillRect(x + 3 * px, b - 8 * px, 3 * px, px);
    ctx.fillStyle = '#F4F6F8'; ctx.globalAlpha = 0.7;
    ctx.fillRect(x + 9 * px, b - 2 * px, px, px); ctx.fillRect(x + 11 * px, b - 3 * px, px, px);
    ctx.globalAlpha = 1;
  }
  function ground(left, base, gh, top, shade) {
    ctx.fillStyle = top;
    ctx.fillRect(left, base, W - left, gh);
    ctx.fillStyle = shade;
    ctx.fillRect(left, base + px, W - left, px);
  }
  function sceneWinter(t) {
    var s = winterBox();
    lastBase = s.base;
    ground(s.left, s.base, s.gh, '#F4F6F8', '#C9D3E2');
    ctx.fillStyle = '#F4F6F8';
    ctx.fillRect(s.left + 3 * px, s.base - px, 9 * px, px);
    ctx.fillRect(s.treeX - px, s.base - px, 14 * px, px);
    sprite(SNOWMAN, SNOWMAN_COL, s.treeX - 24 * px, s.base - SNOWMAN.length * px);
    if (t < sayUntil) bubble(sayText, s.treeX - 20 * px, s.base - (SNOWMAN.length + 3) * px);
    if (s.xmas) {
      if (advent) wreath(s.wreathX, s.base, t);
      var waving = t < waveUntil;
      var santa = waving ? SANTA_WAVE[Math.floor(t / 220) % 2] : SANTA;
      sprite(santa, SANTA_COL, s.santaX, s.base - SANTA.length * px);
      if (waving) {
        ctx.font = 'bold ' + (px * 3 + 2) + 'px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#F4F6F8';
        ctx.fillText('Ho ho ho!', s.santaX + 6 * px, s.base - (SANTA.length + 2) * px);
      }
      if (special === 'nikolaus') sprite(BOOT, BOOT_COL, s.treeX + 3 * px, s.base - BOOT.length * px);
      else sprite(TREE, TREE_COL, s.treeX, s.base - TREE.length * px, { shade: 'G', dark: TREE_COL.g, lights: t || 1 });
      for (var i = 0; i < gifts; i++) {
        var g = GIFTS[i];
        sprite(GIFT, { C: g.c, Y: g.y }, s.treeX + g.x * px, s.base - (GIFT.length + g.up) * px);
      }
    } else {
      sprite(TREE, TREE_SNOW_COL, s.treeX, s.base - TREE.length * px, { shade: 'G', dark: TREE_SNOW_COL.g });
      sled(t, s);
    }
    robinDraw(t, s.robinFrom, s.robinTo, s.base);
  }
  function sceneLeafy(t) {
    var gh = 2 * px, base = H - navOff - gh, treeX = W - 15 * px, left, i;
    var treeAt = base - LEAFTREE.length * px;
    lastBase = base;
    lastTree = { x: treeX, y: treeAt, w: 13 * px, h: 10 * px };
    if (style === 'herbst') {
      left = treeX - 50 * px;
      ground(left, base, gh, '#9A6A3C', '#6B4A2A');
      for (i = 0; i < 10; i++) { ctx.fillStyle = LEAF_COLORS[i % 4]; ctx.fillRect(left + (2 + i * 5) * px, base - (i % 2) * px, 2 * px, px); }
      sprite(LEAFTREE, { C: '#E0862F', c: '#F2C14E', T: '#7A4E2D' }, treeX, treeAt, { shade: 'C', dark: '#C2611F' });
      var hw = special === 'halloween', pk = hw ? PUMPKIN_FACE : PUMPKIN, pc = { O: '#F2994A', o: '#D9772B', G: '#2F9E5B', L: night ? '#FFE08A' : '#5A3A1A' };
      sprite(pk, pc, treeX - 27 * px, base - PUMPKIN.length * px);
      sprite(pk, pc, treeX - 34 * px, base - PUMPKIN.length * px + px);
      var hx = treeX - 46 * px + (reduce ? 0 : (Math.floor(t / 1700) % 3 === 0 ? px : 0));
      sprite(HEDGEHOG, HEDGE_COL, hx, base - HEDGEHOG.length * px);
      squirrel(t, treeX, base);
    } else if (style === 'ostern') {
      left = treeX - 54 * px;
      ground(left, base, gh, '#5DBB63', '#3F9A4B');
      sprite(LEAFTREE, { C: '#5DBB63', c: '#F7B6D2', T: '#7A4E2D' }, treeX, treeAt, { shade: 'C', dark: '#3F9A4B' });
      var eggsOn = chosen === 'ostern' || easterWindow(), hatch = eOff >= 0 && eOff <= 1;
      for (i = 0; i < 3; i++) {
        var ex = treeX - (32 + i * 7) * px;
        if (!eggsOn) sprite(FLOWER, { P: ['#F7B6D2', '#F4F6F8', '#B48CF2'][i], Y: '#F6D25A', G: '#2F9E5B' }, ex + px, base - FLOWER.length * px);
        else if (hatch && i === 2) chick(t, ex - px, base);
        else sprite(EGG, { C: EGG_COLS[i][0], c: EGG_COLS[i][1] }, ex, base - EGG.length * px);
      }
      bunny(t, treeX, base);
    } else {
      left = treeX - 30 * px;
      ground(left, base, gh, '#5DBB63', '#3F9A4B');
      sprite(LEAFTREE, { C: '#3FA654', c: '#E5534B', T: '#7A4E2D' }, treeX, treeAt, { shade: 'C', dark: '#2F8743' });
      var fl = ['#F7B6D2', '#F4F6F8', '#F2994A', '#B48CF2'];
      for (i = 0; i < 4; i++) sprite(FLOWER, { P: fl[i], Y: '#F6D25A', G: '#2F9E5B' }, treeX - (6 + i * 6) * px, base - FLOWER.length * px);
      if (!night) {
        bees(t, treeX, base);
        var bx = treeX - 16 * px + (reduce ? 0 : Math.sin(t / 900) * 12 * px), by = base - 12 * px + (reduce ? 0 : Math.sin(t / 520) * 4 * px);
        if (bfl.start && !reduce) {
          var k = (t - bfl.start) / 3200;
          if (k >= 1) bfl.start = 0;
          else { bx -= Math.sin(Math.PI * k) * W * 0.3; by -= Math.sin(Math.PI * k) * H * 0.3; }
        }
        sprite(BUTTERFLY[reduce ? 0 : Math.floor(t / (bfl.start ? 80 : 160)) % 2], { P: '#F2994A', K: '#3A3F4A' }, snap(bx), snap(by));
        lastBfly = { x: snap(bx), y: snap(by), w: 5 * px, h: 3 * px };
      } else lastBfly = null;
    }
  }
  function squirrel(t, treeX, base) {
    var home = treeX - 11 * px, off = 0, run = false, k = 0;
    if (!reduce) {
      if (!sq.next) sq.next = t + rnd(3000, 8000);
      if (!sq.t0 && t > sq.next) sq.t0 = t;
      if (sq.t0) {
        k = (t - sq.t0) / 2600;
        if (k >= 1) { sq.t0 = 0; sq.next = t + rnd(6000, 14000); }
        else { run = true; off = Math.sin(Math.PI * k) * 12 * px; }
      }
    }
    var fr = run ? SQUIRREL[Math.floor(t / 110) % 2] : SQUIRREL[0];
    sprite(fr, SQ_COL, snap(home - off), base - fr.length * px, { flip: run && k < 0.5 });
  }
  function bunny(t, treeX, base) {
    var min = treeX - 26 * px, max = treeX - 11 * px, dy = 0;
    if (!bun.x) bun.x = max;
    bun.x = Math.max(min, Math.min(max, bun.x));
    if (!reduce) {
      var n = Math.floor(t / 900), ph = (t % 900) / 900, moving = n % 7 < 4;
      if (n !== bun.hop) {
        if (bun.hop >= 0 && moving) {
          bun.x += bun.dir * 3 * px;
          if (bun.x <= min || bun.x >= max) { bun.dir *= -1; bun.x = Math.max(min, Math.min(max, bun.x)); }
        }
        bun.hop = n;
      }
      if (moving && ph < 0.5) dy = -Math.round(Math.sin(Math.PI * ph / 0.5) * 3) * px;
    }
    var x = snap(bun.x), y = base - BUNNY.length * px + dy;
    sprite(BUNNY, { W: '#F4F6F8', K: '#3A3F4A', P: '#F7B6D2' }, x, y, { flip: bun.dir > 0 });
    lastBunny = { x: x, y: y, w: 8 * px, h: BUNNY.length * px };
  }
  function chick(t, x, base) {
    var p = reduce ? 9000 : t % 12000, fr = EGG_W, dx = 0;
    if (p >= 5000 && p < 7000) { fr = EGG_CRACK; dx = reduce ? 0 : (Math.floor(t / 120) % 2 ? px : -px); }
    else if (p >= 7000) fr = CHICK;
    sprite(fr, CHICK_COL, x + dx, base - fr.length * px);
  }
  function bees(t, treeX, base) {
    if (reduce) return;
    for (var i = 0; i < 2; i++) {
      var cx = treeX - (9 + i * 12) * px, x = cx + Math.sin(t / 600 + i * 2.1) * 7 * px, y = base - 9 * px + Math.sin(t / 380 + i) * 3 * px;
      sprite(BEE[Math.floor(t / 90) % 2], BEE_COL, snap(x), snap(y), { flip: Math.cos(t / 600 + i * 2.1) < 0 });
    }
  }
  function fireflies(t) {
    for (var i = 0; i < flies.length; i++) {
      var f = flies[i], x = f.x + (reduce ? 0 : Math.sin(t / 3000 + f.ph) * 40), y = f.y + (reduce ? 0 : Math.sin(t / 2300 + f.ph * 2) * 25);
      var a = reduce ? 0.6 : Math.max(0, Math.sin(t / 700 + f.ph * 3));
      if (a < 0.05) continue;
      ctx.globalAlpha = a * 0.25; ctx.fillStyle = '#F7F08A'; ctx.fillRect(snap(x) - px, snap(y) - px, 3 * px, 3 * px);
      ctx.globalAlpha = a; ctx.fillRect(snap(x), snap(y), px, px);
    }
    ctx.globalAlpha = 1;
  }
  function bats(t, dt) {
    if (special !== 'halloween' || reduce) return;
    if (!batList.length) for (var i = 0; i < 3; i++) batList.push({ x: rnd(-W, 0), y: rnd(H * 0.12, H * 0.4), v: rnd(50, 90), ph: rnd(0, 6) });
    for (var j = 0; j < batList.length; j++) {
      var b = batList[j];
      b.x += b.v * dt;
      if (b.x > W + 20) { b.x = rnd(-W * 0.6, -20); b.y = rnd(H * 0.12, H * 0.4); }
      ctx.globalAlpha = 0.9;
      sprite(BAT[Math.floor(t / 140 + b.ph) % 2], BAT_COL, snap(b.x), snap(b.y + Math.sin(t / 300 + b.ph) * 4 * px));
    }
    ctx.globalAlpha = 1;
  }
  /* St. Martin: kleiner Laternenumzug */
  function martin(t) {
    if (special !== 'martin' || reduce) return;
    if (!mart.t0) mart.t0 = t + 3000;
    var k = (t - mart.t0) / 26000;
    if (k < 0) return;
    if (k > 1) { mart.t0 = t + rnd(25000, 50000); return; }
    var b = H - navOff - 2 * px, cols = ['#F2994A', '#F6D25A', '#E5534B', '#B48CF2', '#6EA8FF'];
    for (var i = 0; i < 5; i++) {
      var x = snap(-60 + (W + 160) * k - i * 14 * px), step = Math.floor(t / 250 + i) % 2, bob = step * px;
      if (x < -30 || x > W + 30) continue;
      ctx.fillStyle = '#3A3F4A'; ctx.fillRect(x + (step ? 0 : px), b - 3 * px, px, 3 * px); ctx.fillRect(x + (step ? 2 : px) * px, b - 3 * px, px, 3 * px);
      ctx.fillStyle = i % 2 ? '#5A6B8C' : '#7A4E2D'; ctx.fillRect(x, b - 7 * px - bob, 3 * px, 4 * px);
      ctx.fillStyle = '#F1C29B'; ctx.fillRect(x, b - 9 * px - bob, 3 * px, 2 * px);
      ctx.fillStyle = cols[(i + 2) % 5]; ctx.fillRect(x, b - 10 * px - bob, 3 * px, px);
      ctx.fillStyle = '#7A4E2D'; ctx.fillRect(x + 3 * px, b - 8 * px - bob, px, px); ctx.fillRect(x + 4 * px, b - 9 * px - bob, px, px); ctx.fillRect(x + 5 * px, b - 10 * px - bob, px, px);
      ctx.globalAlpha = 0.25; ctx.fillStyle = '#FFE08A'; ctx.fillRect(x + 4 * px, b - 14 * px - bob, 5 * px, 5 * px);
      ctx.globalAlpha = 1; ctx.fillStyle = cols[i]; ctx.fillRect(x + 5 * px, b - 13 * px - bob, 3 * px, 3 * px);
      ctx.fillStyle = '#FFF1A8'; ctx.fillRect(x + 6 * px, b - 12 * px - bob, px, px);
    }
  }
  /* Antippen: kleine Jahreszeiten-Wolke */
  function tapBurst(x, y, many) {
    if (reduce || lastT - lastBurst < 280) return;
    lastBurst = lastT;
    var n = many || 8, i, cfg;
    if (style === 'winter') cfg = { cols: ['#FFFFFF', '#F4F6F8', '#DDEBFF'], g: 40, sp: 90, life: 0.7 };
    else if (style === 'herbst') cfg = { cols: LEAF_COLORS, g: 90, sp: 110, life: 1.6, up: 60 };
    else if (style === 'ostern') cfg = { cols: PETAL_COLORS.concat(['#F6D25A']), g: 50, sp: 90, life: 1.3, up: 40 };
    else cfg = { cols: ['#F6D25A', '#FFF1A8', '#F4F6F8'], g: 0, sp: 120, life: 0.6 };
    for (i = 0; i < n && extras.length < 420; i++) {
      var a = rnd(0, 6.283), v = rnd(cfg.sp * 0.4, cfg.sp);
      extras.push({ kind: 'bit', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (cfg.up || 0), g: cfg.g, life: rnd(cfg.life * 0.6, cfg.life), col: pick(cfg.cols), sz: style === 'herbst' && Math.random() < 0.5 ? 2 : 1 });
    }
  }
  function hit(r, x, y, pad) { pad = pad || 0; return r && x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad; }

  function draw(t, dt) {
    ctx.clearRect(0, 0, W, H);
    sky(t);
    ambient(t, dt);
    if (style === 'winter') {
      snowCaps();
      firework(t);
      if (xmas) flight(t, dt);
    } else if (style === 'herbst') {
      bats(t, dt);
      martin(t);
    } else if (style === 'sommer' && night) {
      fireflies(t);
    }
    drawExtras(dt);
    if (style === 'winter') sceneWinter(t);
    else sceneLeafy(t);
  }

  /* ---------- Antippen ---------- */
  function onDown(ev) {
    if (style === 'aus') return;
    var x = ev.clientX, y = ev.clientY;
    if (style === 'winter') {
      var s = winterBox();
      if (s.xmas && x >= s.santaX - px && x <= s.santaX + 13 * px && y >= s.base - 16 * px && y <= s.base + s.gh) waveUntil = lastT + 2000;
      if (fly && x >= fly.x0 - 10 && x <= fly.x0 + FLY_W * px + 10 && y >= fly.y0 - 10 && y <= fly.y0 + 12 * px + 10) dropGift(snap(x), fly.y0 + 6 * px);
      var smx = s.treeX - 24 * px;
      if (x >= smx - 6 && x <= smx + 9 * px + 6 && y >= s.base - SNOWMAN.length * px - 6 && y <= s.base + s.gh) {
        var d = daysToXmas();
        sayText = s.xmas && d > 0 ? 'Noch ' + d + (d === 1 ? ' Tag' : ' Tage') + ' bis Heiligabend!' : s.xmas && d >= -2 ? 'Frohe Weihnachten!' : special === 'silvester' ? 'Guten Rutsch!' : pick(['Brrr, kalt heute!', 'Schön warm anziehen!', 'Hab einen guten Tag!']);
        sayUntil = lastT + 3200;
      }
      wipe(x, y);
    } else if (style === 'ostern' && hit(lastBunny, x, y, 10)) {
      if (extras.length < 420) extras.push({ kind: 'egg', x: lastBunny.x + 2 * px, y: lastBunny.y, vx: rnd(-60, 60), vy: -180, g: 420, life: 6, floor: lastBase - EGG.length * px, c: pick(EGG_COLS) });
      bun.hop = -1;
    } else if (style === 'herbst' && hit(lastTree, x, y, 4)) {
      lastBurst = 0; tapBurst(x, y, 22); return;
    } else if (style === 'sommer' && hit(lastBfly, x, y, 14) && !bfl.start) {
      bfl.start = lastT;
    }
    tapBurst(x, y);
  }
  function onMove(ev) {
    var p = ev.touches ? ev.touches[0] : ev;
    if (p) wipe(p.clientX, p.clientY);
  }

  /* ---------- Ablauf ---------- */
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    px = (W < 700 || H < 500) ? 2 : 4;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    refresh();
    makeParts();
    if (style !== 'aus' && reduce) draw(0, 0);
  }
  function refresh() {
    navOff = navOffset();
    if (chosen === 'auto') { var e = autoStyle(); if (e !== style) { style = e; makeParts(); } }
    gifts = giftCount();
    night = isNight();
    advent = adventCount();
    xmas = christmasTime();
    eOff = easterOffset();
    special = style === 'winter' ? specialDay() : style === 'herbst' ? herbstDay() : '';
    collectSnowEls();
  }
  function loop(t) {
    raf = 0;
    if (style === 'aus' || document.hidden) return;
    if (t - last >= 40) {
      var dt = last ? Math.min((t - last) / 1000, 0.1) : 0;
      last = t; lastT = t;
      if (++frame % 30 === 0) refresh();
      draw(t, dt);
    }
    raf = window.requestAnimationFrame(loop);
  }
  function start() {
    canvas.style.display = style === 'aus' ? 'none' : 'block';
    if (style === 'aus') { ctx.clearRect(0, 0, W, H); return; }
    if (reduce) { draw(0, 0); return; }
    last = 0;
    if (!raf) raf = window.requestAnimationFrame(loop);
  }
  function apply(next) {
    if (CHOICES.indexOf(next) < 0) return;
    var eff = effective(next), changed = eff !== style;
    chosen = next; style = eff;
    try { localStorage.setItem(KEY, chosen); } catch (e) {}
    if (changed) { refresh(); makeParts(); start(); } else refresh();
    paintAdmin();
  }

  /* ---------- Einstellung vom Server ---------- */
  var loaded = false, lastFetch = 0, busy = false;
  function signedIn() {
    try { return typeof rpc === 'function' && typeof currentUserProfile !== 'undefined' && !!currentUserProfile; } catch (e) { return false; }
  }
  function fetchStyle() {
    if (busy || !signedIn()) return;
    busy = true; lastFetch = Date.now();
    rpc('app_v49_style_get', {}).then(function (v) { loaded = true; apply(String(v || 'aus')); })
      .catch(function () {}).then(function () { busy = false; });
  }
  function tick() {
    ensureAdmin();
    if (!loaded || Date.now() - lastFetch > 300000) fetchStyle();
  }

  /* ---------- Auswahl für den Admin ---------- */
  var adminBox = null, adminMsg = null, adminBtns = {};
  function ensureAdmin() {
    var host = document.getElementById('saisonAdmin');
    if (!host || adminBox) return;
    adminBox = document.createElement('div');
    adminBox.style.cssText = 'margin-top:16px;padding:14px;background:var(--card2);border-radius:14px;border:1px solid var(--border)';
    var h = document.createElement('h3');
    h.style.cssText = 'margin:0 0 4px;font-size:15px';
    h.textContent = 'Jahreszeiten-Style';
    var sub = document.createElement('div');
    sub.className = 'muted';
    sub.style.cssText = 'font-size:12px;margin-bottom:10px';
    sub.textContent = 'Gilt für alle Nutzer der App. „Automatisch“ wechselt selbst nach Datum: Winter ab dem 1. Advent, Ostern/Frühling, Sommer, Herbst.';
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';
    CHOICES.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = LABEL[s];
      b.addEventListener('click', function () { saveStyle(s); });
      adminBtns[s] = b;
      row.appendChild(b);
    });
    adminMsg = document.createElement('p');
    adminMsg.className = 'muted';
    adminMsg.setAttribute('role', 'status');
    adminMsg.style.cssText = 'margin:8px 0 0;font-size:12px;min-height:1em';
    adminBox.appendChild(h); adminBox.appendChild(sub); adminBox.appendChild(row); adminBox.appendChild(adminMsg);
    host.appendChild(adminBox);
    paintAdmin();
  }
  function paintAdmin() {
    CHOICES.forEach(function (s) {
      var b = adminBtns[s];
      if (!b) return;
      b.className = 'btn small' + (s === chosen ? ' primary' : '');
      b.setAttribute('aria-pressed', s === chosen ? 'true' : 'false');
      if (s === 'auto') b.textContent = chosen === 'auto' ? 'Automatisch (' + LABEL[style] + ')' : 'Automatisch';
    });
  }
  function saveStyle(s) {
    if (typeof rpc !== 'function') return;
    adminMsg.textContent = 'Speichere …';
    rpc('app_v49_style_set', { p_style: s }).then(function () {
      loaded = true; lastFetch = Date.now();
      apply(s);
      adminMsg.textContent = 'Gespeichert: ' + LABEL[s] + (s === 'auto' ? ' (gerade: ' + LABEL[style] + ')' : '') + '. Andere Geräte übernehmen es innerhalb von fünf Minuten.';
    }).catch(function (e) {
      adminMsg.textContent = 'Speichern fehlgeschlagen: ' + (e && e.message ? e.message : 'unbekannter Fehler');
    });
  }

  function init() {
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.id = 'mvSaisonCanvas';
    canvas.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:50;image-rendering:pixelated';
    ctx = canvas.getContext('2d');
    if (!ctx) return;
    document.body.appendChild(canvas);
    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('pointerdown', onDown, { capture: true, passive: true });
    document.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('touchmove', onMove, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      if (Date.now() - lastFetch > 60000) fetchStyle();
      start();
    });
    window.setInterval(tick, 3000);
    tick();
    start();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
