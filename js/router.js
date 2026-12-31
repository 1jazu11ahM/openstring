'use strict';
// Tabs, and switching between pages with show().

const V = ['home', 'course', 'ex', 'cdone', 'round', 'done', 'map', 'tuner', 'opts'],
  NAV = [
    ['home', 'Today', '<path class="fill" d="M7 4.500v15l13-7.500z"/>'],
    ['course', 'Course', '<path d="M4 6h16M4 12h16M4 18h9"/>'],
    ['map', 'Neck', '<path d="M7 3v18M12 3v18M17 3v18M4 9h16M4 16h16"/>'],
    ['tuner', 'Tuner', '<path d="M4 17a8.5 8.5 0 0 1 16 0M12 17l3.5-6"/>'],
    // Setup: in the sidebar on wide screens, behind the button on Today on phones
    [
      'opts',
      'Setup',
      '<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.5"/><circle cx="8" cy="16" r="2.5"/>',
    ],
  ];
$('nav').innerHTML =
  '<span class="brand">Open String</span>' +
  NAV.map(
    ([v, l, d]) => `<button data-v="${v}"><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>${l}</button>`
  ).join('');
function show(v) {
  clearInterval(demoT);
  if (v !== 'round') {
    stopRun();
    R = null;
    try {
      speechSynthesis.cancel();
    } catch {}
    micOff();
    $('tb').textContent = 'Turn on mic';
    $('tl').hidden = true;
  }
  V.forEach(x => ($(x).hidden = x !== v));
  $('nav').hidden = v === 'round';
  document
    .querySelectorAll('nav button')
    .forEach(b =>
      b.dataset.v === (v === 'ex' || v === 'cdone' ? 'course' : v)
        ? b.setAttribute('aria-current', 'page')
        : b.removeAttribute('aria-current')
    );
  (({ home, map, opts, course })[v] || (() => {}))();
  scrollTo(0, 0);
}
