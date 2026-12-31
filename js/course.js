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
    rd < 4 ? `Next, exercise ${EX.indexOf(e) + 1} of ${EX.length}` : 'All rounds done. Brush up on this one';
  $('cn').dataset.s = tintOf(e);
  $('cnT').textContent = e.t;
  $('cnD').textContent = e.d;
  $('cnP').innerHTML = sketch(e);
  $('cnH').onclick = () => openEx(e);
  $('cnG').onclick = () => run(e, Math.min(3, prog(e).r));
  $('cnC').textContent = rd < 4 ? `Round ${rd + 1}: ${EX.filter(x => prog(x).r > rd).length} done` : '';
  $('cl').innerHTML = EX.map(
    (x, i) =>
      `<button data-i="${i}" data-s="${i < 5 ? i : 6}" aria-label="${x.t}, ${prog(x).r} of 4 rounds done"><span class="dot">${i < 5 ? letter(i) : i + 1}</span><span>${x.t}</span><span class="pips">${BPM.map((_, k) => `<s class="${prog(x).r > k ? 'y' : ''}"></s>`).join('')}</span></button>`
  ).join('');
}
// string exercises wear their string's colour, the others take turns
const tintOf = e => (EX.indexOf(e) < 5 ? EX.indexOf(e) : [3, 4, 5, 0, 3, 4, 5, 0][EX.indexOf(e) - 5]);
// a small picture of where the exercise goes on the neck (low E at the bottom, like tabs)
function sketch(e) {
  const top = e.top || 12,
    y = s => 67 - s * 12,
    seen = new Set();
  let o = [0, 1, 2, 3, 4, 5]
    .map(s => `<path d="M0 ${y(s)}H124" stroke="currentColor" stroke-width="2.5" opacity=".35"/>`)
    .join('');
  for (const x of e.g(0).slice(0, 18)) {
    const k = x.s + '-' + x.f;
    if (seen.has(k)) continue;
    seen.add(k);
    o += `<circle cx="${7 + (x.f / top) * 110}" cy="${y(x.s)}" r="5" fill="currentColor"/>`;
  }
  return o;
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
      ['tap', ICON.tap + 'Tap'],
      ['mic', ICON.mic + 'Guitar'],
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
