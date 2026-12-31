'use strict';
// Tabs, and switching between pages with show().

const V = ['home', 'course', 'ex', 'cdone', 'round', 'done', 'map', 'tuner', 'opts'],
  NAV = [
    ['home', 'Practice'],
    ['course', 'Course'],
    ['map', 'Neck'],
    ['tuner', 'Tuner'],
    ['opts', 'Setup'],
  ];
$('nav').innerHTML = NAV.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('');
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
