'use strict';
// The Course page and the page shown before an exercise.

const prog = e => S.course[e.id] || { r: 0, n: 0, at: 0 };
const upNext = () => {
  const m = Math.min(...EX.map(e => prog(e).r));
  return m < 4 ? EX.find(e => prog(e).r === m) : [...EX].sort((a, b) => prog(a).at - prog(b).at)[0];
};
let cur = null,
  lvl = 0,
  demoT = 0,
  C = null;
function course() {
  const e = upNext(),
    rd = Math.min(...EX.map(x => prog(x).r));
  $('cr').innerHTML = ROUND.map(
    (l, i) => `<div><i><u style="width:${(100 * EX.filter(x => prog(x).r > i).length) / EX.length}%"></u></i>${l}</div>`
  ).join('');
  $('cnR').textContent =
    rd < 4
      ? `Round ${rd + 1} of 4: ${EX.filter(x => prog(x).r > rd).length} of ${EX.length} done`
      : 'All rounds done. Time for a brush-up.';
  $('cnT').textContent = e.t;
  $('cnD').textContent = e.d;
  $('cnG').onclick = () => openEx(e);
  $('cl').innerHTML = EX.map(
    (x, i) =>
      `<button data-i="${i}" aria-label="${x.t}, ${prog(x).r} of 4 rounds done"><span>${x.t}</span><span>${BPM.map((_, k) => `<s class="${prog(x).r > k ? 'y' : ''}"></s>`).join('')}</span></button>`
  ).join('');
}
$('cl').onclick = ev => {
  const b = ev.target.closest('button');
  if (b) openEx(EX[b.dataset.i]);
};
const cHow = () => (S.set.how === 'mic' ? 'mic' : 'tap');
function openEx(e) {
  cur = e;
  lvl = Math.min(3, prog(e).r);
  show('ex');
  drawEx();
}
function drawEx() {
  clearInterval(demoT);
  demoT = 0;
  $('exW').textContent = 'Watch it';
  $('exE').hidden = true;
  $('exT').textContent = cur.t;
  $('exS').innerHTML = cur.x.map(t => `<li>${t}</li>`).join('');
  chips(
    'exL',
    ROUND.map((l, i) => [i, l]),
    lvl,
    v => {
      lvl = +v;
      drawEx();
    }
  );
  chips(
    'exH',
    [
      ['tap', 'Tap the neck'],
      ['mic', 'Play my guitar'],
    ],
    cHow(),
    v => {
      S.set.how = v;
      save();
      drawEx();
    }
  );
  neck(
    $('neckE'),
    () => null,
    (s, f) => pluck(BASE[s] + f),
    cur.top
  );
}
$('exB').onclick = () => show('course');
$('exW').onclick = () => {
  if (demoT) return drawEx();
  ac();
  drawEx();
  $('exW').textContent = 'Stop';
  $('neckE').scrollIntoView({ block: 'end', behavior: 'smooth' });
  const q = cur.g(0);
  let i = 0;
  const go = () => {
    $('neckE')
      .querySelectorAll('.glow')
      .forEach(b => {
        b.classList.remove('glow');
        b.classList.add('n');
      });
    if (i >= q.length) {
      clearInterval(demoT);
      demoT = 0;
      $('exW').textContent = 'Watch it';
      return;
    }
    if (i && q[i].s === 0 && q[i - 1].s === 0 && q[i].p !== q[i - 1].p && cur.id === 'one')
      $('neckE')
        .querySelectorAll('.n')
        .forEach(b => {
          b.classList.remove('n');
          b.firstChild.textContent = '';
        });
    const x = q[i++],
      b = $('neckE').querySelector(`[data-s="${x.s}"][data-f="${x.f}"]`);
    b.classList.remove('n');
    b.classList.add('glow');
    b.firstChild.textContent = noteName(x.p).split('/')[0];
    pluck(BASE[x.s] + x.f);
  };
  go();
  demoT = setInterval(go, 750);
};
$('exG').onclick = () => run(cur, lvl);
