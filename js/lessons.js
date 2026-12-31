'use strict';
// The Practice path: which notes each string teaches, streak, and the Practice page.

const naturals = s => [...Array(12).keys()].filter(f => NAT.has(pc(s, f))).map(f => key(s, f));
const PATHS = SN.map((n, s) => ({ n, s, keys: naturals(s) }));
PATHS.push({
  n: 'Sharps',
  s: -1,
  keys: SN.flatMap((_, s) => [...Array(12).keys()].filter(f => !NAT.has(pc(s, f))).map(f => key(s, f))),
});
const share = p => p.keys.reduce((a, k) => a + Math.max(0, Math.min(3, box(k))) / 3, 0) / p.keys.length;
function pathPool() {
  const cur = PATHS.findIndex(p => p.keys.some(k => box(k) < 2));
  const act = cur < 0 ? PATHS : PATHS.slice(0, cur + 1),
    set = new Set(act.flatMap(p => p.keys));
  for (const k in S.items) set.add(k);
  return [...set];
}
function streak() {
  let n = 0,
    o = S.days[today()] ? 0 : 1;
  while (S.days[today(o)]) {
    n++;
    o++;
  }
  return n;
}

// the string being learned now: the first with a note that isn't at least yellow
const current = () => PATHS.findIndex(p => p.keys.some(k => box(k) < 2));
const letter = s => (s < 0 || s > 5 ? '♯' : 'EADGBe'[s]);
function home() {
  const all = PATHS.flatMap(p => p.keys),
    solid = all.filter(k => box(k) >= 3).length,
    due = Object.values(S.items).filter(i => i.due <= Date.now()).length,
    c = current(),
    st = streak();
  $('date').textContent = new Date().toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' });
  $('streak').textContent = st === 1 ? '1 day' : st + ' days';
  $('hero').dataset.s = c < 0 ? 6 : c;
  $('heroT').textContent =
    c < 0 ? 'All strings' : c === 6 ? 'Sharps' : `${PATHS[c].n[0].toUpperCase() + PATHS[c].n.slice(1)} string`;
  $('heroD').textContent =
    (due ? `${due} to review, ` : Object.keys(S.items).length ? 'New notes, ' : 'Your first notes, ') +
    `about ${Math.max(1, Math.round(S.set.len / 6))} min`;
  drawWaves(c < 0 ? 0 : c);
  $('sum').textContent = `${solid} of ${all.length} solid`;
  $('paths').innerHTML = PATHS.map((p, i) => {
    const w = Math.round(share(p) * 100);
    return `<button data-i="${i}" data-s="${i}" aria-label="Practise ${p.n}, ${w}% done"><span class="dot">${letter(p.s)}</span><span>${p.n[0].toUpperCase() + p.n.slice(1)}</span><span class="w"><i style="width:${w}%"></i></span><span>${w}%</span></button>`;
  }).join('');
  const e = upNext(),
    r = Math.min(...EX.map(x => prog(x).r));
  $('hcT').textContent = e.t;
  $('hcD').textContent =
    r < 4
      ? `Course, round ${r + 1}: ${EX.filter(x => prog(x).r > r).length} of ${EX.length} done`
      : 'Course: time for a brush-up';
}
// the picture on the big card: two still strings and the one you're learning, ringing
function drawWaves(s) {
  const w = up => {
    let d = 'M-10 72';
    for (let i = 0; i < 8; i++) d += `q24 ${(i % 2 ? 1 : -1) * (up ? 36 : -36)} 48 0`;
    return d;
  };
  const line = (y, i) => `<path d="M0 ${y}H358" stroke="var(--c${i})" stroke-width="${7 - i * 0.6}"/>`;
  const a = (s + 5) % 6,
    b = (s + 4) % 6;
  $('waves').innerHTML =
    `<g fill="none">${line(20, a)}${line(42, b)}<g class="wave" stroke="currentColor" stroke-width="5"><path d="${w(1)}"/><path d="${w(0)}" opacity=".25"/></g></g>`;
}
function chips(id, list, cur, fn) {
  $(id).innerHTML = list
    .map(([v, l]) => `<button data-v="${v}" aria-pressed="${String(v) === String(cur)}">${l}</button>`)
    .join('');
  $(id).onclick = e => {
    const b = e.target.closest('button');
    if (b) fn(b.dataset.v);
  };
}
