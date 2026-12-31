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

function home() {
  const all = PATHS.flatMap(p => p.keys),
    solid = all.filter(k => box(k) >= 3).length,
    due = Object.values(S.items).filter(i => i.due <= Date.now()).length;
  const cur = PATHS.find(p => p.keys.some(k => box(k) < 2));
  $('sum').textContent = `${solid} of ${all.length} notes solid`;
  const st = streak();
  $('streak').textContent = st;
  $('streakL').textContent = 'day streak';
  $('start').textContent = Object.keys(S.items).length
    ? `Start today's round${due ? ` (${due} due)` : ''}`
    : 'Start with the low E string';
  chips(
    'how',
    [
      ['tap', 'Tap the neck'],
      ['mic', 'Play my guitar'],
      ['name', 'Name the note'],
    ],
    S.set.how,
    v => {
      S.set.how = v;
      save();
      home();
    }
  );
  $('howT').textContent = {
    tap: 'You see a note and a string. Tap the right fret.',
    mic: 'You see a note and a string. Play it, and the mic checks the pitch.',
    name: 'A fret lights up. Pick its name.',
  }[S.set.how];
  $('paths').innerHTML = PATHS.map((p, i) => {
    const w = Math.round(share(p) * 100),
      h = p.s < 0 ? 3 : 8 - p.s;
    return `<button data-i="${i}" aria-label="Practise ${p.n}, ${w}% done"><span>${p === cur ? '<b>' + p.n + '</b>' : p.n}</span><span class="w"><i style="height:${h}px"></i><u style="height:${h}px;width:${w}%"></u>${p === cur ? `<s style="left:clamp(8px,${w}%,calc(100% - 8px))"></s>` : ''}</span><span>${w}%</span></button>`;
  }).join('');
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
