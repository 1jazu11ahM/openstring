'use strict';
// Connects the pieces and starts the app. Loaded last.

onNote = heard;
onFrame = (rms, f, dead) => {
  const w = Math.max(0, Math.min(100, (20 * Math.log10(rms + 1e-9) + 75) * 1.7)) + '%',
    t = !$('tuner').hidden;
  if (t) {
    $('tl').lastChild.firstChild.style.width = w;
    if (dead) $('tm').textContent = SILENT;
    else tune(rms, f);
  } else {
    $('lvl').firstChild.style.width = w;
    if (dead) $('mict').textContent = SILENT;
  }
};
$('nav').onclick = e => {
  const b = e.target.closest('button');
  if (b) show(b.dataset.v);
};
$('start').onclick = () => start(pathPool());
$('paths').onclick = e => {
  const b = e.target.closest('button');
  if (b) start(PATHS[b.dataset.i].keys);
};
$('dH').onclick = $('opB').onclick = () => show('home');
$('homeTuner').onclick = () => show('tuner');
$('gear').onclick = () => show('opts');
$('homeCourse').onclick = () => openEx(upNext());
$('quit').onclick = () => show(C ? 'course' : 'home');
let ww = innerWidth >= 800;
addEventListener('resize', () => {
  const w = innerWidth >= 800;
  if (w === ww) return;
  ww = w;
  if (!$('map').hidden) map();
  else if (R?.q && !R.q.lock) pose();
  else if (C) {
    runNeck();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && C) show('course');
  else if (document.hidden && mic) show('home');
});
show('home');

// offline support (GitHub Pages only: the claude.ai copy runs in a frame where this is blocked)
if ('serviceWorker' in navigator && window.top === window && /^https?:$/.test(location.protocol))
  navigator.serviceWorker.register('sw.js').catch(() => {});
