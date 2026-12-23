/* V62: Aufgeräumtes Menü – Gruppen statt langer Liste, jeder sieht nur was er braucht,
   Ausbildung (Berichtsheft + Azubi-Überstunden) als ein Menüpunkt mit zwei Reitern.
   Gilt für das „Mehr“-Menü am Handy und die Seitenleiste am PC. Reine Anzeige – ändert keine Daten. */
(function () {
  'use strict';
  if (window.__mvMenu62) return;
  window.__mvMenu62 = true;

  const GROUPS = [
    ['', ['startseite']],
    ['Meine Arbeit', ['stundenzettel', 'bericht', 'meineAenderungen', 'wochenplan', 'notizen']],
    ['Ausbildung', ['berichtsheft', 'azubiot']],
    ['Lager & Material', ['lager', 'baustellen', 'fahrzeuge', 'nachbestellen']],
    ['Prüfen & Auswerten', ['pruefbereich', 'statistik', 'historie']]
  ];
  /* Nur für Admin und E-Meister sichtbar */
  const LEAD_ONLY = ['nachbestellen', 'historie'];

  const css = document.createElement('style');
  css.textContent = `.mv62-hide{display:none!important}
.mv62-tabs{display:flex;gap:6px;margin:0 0 12px;background:#121c2b;border:1px solid #2a3a52;border-radius:12px;padding:4px}
.mv62-tabs button{flex:1;border:0;background:transparent;color:#9daec5;font:inherit;font-weight:700;padding:9px 6px;border-radius:9px;cursor:pointer}
.mv62-tabs button.on{background:#24364f;color:#fff}`;
  document.head.append(css);

  const lead = () => (typeof isAdmin !== 'undefined' && isAdmin) || (typeof isMeister !== 'undefined' && isMeister);
  const loggedIn = () => typeof currentUserProfile !== 'undefined' && !!currentUserProfile;
  const shown = el => el && !el.hidden && !el.classList.contains('mv62-hide') && getComputedStyle(el).display !== 'none';

  const AREAS = [
    { box: () => document.getElementById('moreSheet'), item: k => document.querySelector(`#moreSheet [data-more-key="${k}"]`), cap: 'v38-more-cap', after: box => box.querySelector('.v38-grip') },
    { box: () => document.querySelector('.desk31-sidebar .v38-nav'), item: k => document.querySelector(`.desk31-sidebar .v38-nav [data-desk="${k}"]`), cap: 'v38-cap', after: () => null }
  ];

  function arrange(a) {
    const box = a.box(); if (!box) return;
    /* alte Überschriften einmalig ausblenden */
    box.querySelectorAll('.' + a.cap + ':not([data-mv62])').forEach(c => c.classList.add('mv62-hide'));
    let prev = a.after(box);
    const place = el => {
      const want = prev ? prev.nextSibling : box.firstChild;
      if (el !== want) box.insertBefore(el, want);
      prev = el;
    };
    GROUPS.forEach(([title, keys], gi) => {
      let cap = null;
      if (title) {
        cap = box.querySelector(`[data-mv62="${gi}"]`);
        if (!cap) { cap = document.createElement('div'); cap.className = a.cap; cap.dataset.mv62 = gi; cap.textContent = title; }
        place(cap);
      }
      const items = keys.map(a.item).filter(Boolean);
      items.forEach(place);
      if (cap) { const any = items.some(shown); if (cap.hidden === any) cap.hidden = !any; }
    });
    /* Rest (Testbereich, Profil …) unter „Konto“ */
    let rest = box.querySelector('[data-mv62="rest"]');
    if (!rest) { rest = document.createElement('div'); rest.className = a.cap; rest.dataset.mv62 = 'rest'; rest.textContent = 'Konto & Sonstiges'; }
    place(rest);
    let n = rest.nextElementSibling, any = false;
    while (n) { if (shown(n) && !n.classList.contains(a.cap)) { any = true; break; } n = n.nextElementSibling; }
    if (rest.hidden === any) rest.hidden = !any;
  }

  function roles() {
    const isLead = lead();
    LEAD_ONLY.forEach(k => AREAS.forEach(a => { const el = a.item(k); if (el) el.classList.toggle('mv62-hide', loggedIn() && !isLead); }));
    /* Ausbildung: ein Menüpunkt. Wer das Berichtsheft hat, erreicht die Überstunden über den Reiter. */
    AREAS.forEach(a => {
      const az = a.item('berichtsheft'), ot = a.item('azubiot');
      if (!az || !ot) return;
      const azOn = !az.hidden;
      ot.classList.toggle('mv62-hide', azOn);
      const s = az.querySelector('span'); if (s && azOn && s.textContent !== 'Ausbildung') s.textContent = 'Ausbildung';
      /* Zähler der Überstunden (Ausbilder als Monteur) mit anzeigen */
      const ob = ot.querySelector('[data-ot-badge]'), ab = az.querySelector('[data-az-badge]');
      if (azOn && ob && ab && !ob.hidden && ab.hidden) { ab.textContent = ob.textContent; ab.hidden = false; ab.dataset.mv62ot = '1'; }
      else if (ab && ab.dataset.mv62ot && (ob?.hidden ?? true)) { ab.hidden = true; delete ab.dataset.mv62ot; }
    });
  }

  /* Reiter oben auf beiden Ausbildungs-Seiten */
  function tabs() {
    const both = typeof window.azIsAzubi === 'function' && (window.azIsAzubi() || (typeof window.azCanReview === 'function' && window.azCanReview()));
    [['berichtsheft', 0], ['azubiot', 1]].forEach(([id, on]) => {
      const sec = document.getElementById(id); if (!sec) return;
      let bar = sec.querySelector(':scope > .mv62-tabs');
      if (!both) { bar?.remove(); return; }
      if (!bar) {
        bar = document.createElement('div'); bar.className = 'mv62-tabs';
        const azubi = window.azIsAzubi();
        bar.innerHTML = `<button type="button" data-go="berichtsheft"${on === 0 ? ' class="on"' : ''}>${azubi ? 'Berichtsheft' : 'Berichtshefte'}</button><button type="button" data-go="azubiot"${on === 1 ? ' class="on"' : ''}>Überstunden</button>`;
        bar.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { if (b.dataset.go !== id) navigateApp(b.dataset.go); });
      }
      if (sec.firstElementChild !== bar) sec.prepend(bar);
    });
  }

  let busy = false;
  const run = () => {
    if (busy) return; busy = true;
    try { roles(); AREAS.forEach(arrange); tabs(); } catch (e) { console.warn('Menü:', e.message); }
    busy = false;
  };
  if (typeof v52Every === 'function') v52Every(run, 1000); else setInterval(run, 1000);
  window.addEventListener('load', run);
  /* Seiten bauen ihren Inhalt neu – Reiter sofort wieder einsetzen */
  new MutationObserver(() => { if (!busy) tabs(); }).observe(document.documentElement, { childList: true, subtree: false });
  const watch = () => ['berichtsheft', 'azubiot'].forEach(id => { const s = document.getElementById(id); if (s && !s.dataset.mv62w) { s.dataset.mv62w = '1'; new MutationObserver(() => { if (!busy) tabs(); }).observe(s, { childList: true }); } });
  if (typeof v52Every === 'function') v52Every(watch, 2000); else setInterval(watch, 2000);
})();
