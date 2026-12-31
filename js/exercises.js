'use strict';
// The 13 course exercises. Each one makes a list of steps {s: string, f: fret, p: note}.

// Every exercise is a list of steps {s: string, f: fret, p: note}. The runner below plays any list, with or without a metronome.
const BPM = [0, 40, 60, 80],
  ROUND = ['No clock', '40 BPM', '60 BPM', '80 BPM'],
  ALPHA = [0, 2, 4, 5, 7, 9, 11],
  MIX = [9, 5, 2, 11, 7, 0, 4];
const fr = (s, p) => (((p - BASE[s]) % 12) + 12) % 12 || 12; // the one spot between frets 1 and 12
const stp = (s, p) => ({ s, f: fr(s, p), p });
const shuf = a => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const DOWN = [0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0],
  TRIP = [...DOWN, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0];
const rot = (n, c) => [...Array(c)].map((_, i) => MIX[(n * c + i) % 7]);
const walk = s => {
  const fs = [...Array(13).keys()].filter(f => NAT.has(pc(s, f))),
    at = f => ({ s, f, p: pc(s, f) });
  const up = [...fs, ...fs.slice(0, -1).reverse()].map(at),
    rnd = [];
  while (rnd.length < 10)
    for (const f of shuf(fs.slice(1))) if (rnd.length < 10 && rnd.at(-1)?.f !== f) rnd.push(at(f));
  return [...up, ...rnd];
};
const snake = ns => DOWN.flatMap((s, i) => (i % 2 ? [...ns].reverse() : ns).map(p => stp(s, p)));
const across = (ns, path) => path.map((s, i) => stp(s, ns[i % ns.length]));
const phrase = p => {
  const i = ALPHA.indexOf(p);
  return DOWN.flatMap(s => {
    const f0 = fr(s, p) % 12;
    return [0, 1, 2].map(k => {
      const q = ALPHA[(i + k) % 7];
      return { s, f: f0 + ((q - p + 12) % 12), p: q };
    });
  });
};
function octaves(p) {
  let s = fr(0, p) <= fr(1, p) ? 0 : 1,
    f = fr(s, p);
  const up = [{ s, f, p, h: 'Start here.' }],
    back = [];
  for (;;) {
    const [ds, df, h, b] =
      s < 2
        ? [2, 2, '2 frets up, 2 strings thinner.', '2 frets back, 2 strings thicker.']
        : s < 4
          ? [2, 3, '3 frets up, 2 strings thinner.', '3 frets back, 2 strings thicker.']
          : s === 4
            ? [-3, 2, '2 frets up, 3 strings thicker.', '2 frets back, 3 strings thinner.']
            : [-5, 0, 'Same fret, low E string.', 'Same fret, high E string.'];
    if (f + df > 15) break;
    back.unshift({ s, f, p, h: b });
    s += ds;
    f += df;
    up.push({ s, f, p, h });
  }
  return [...up, ...back];
}
const SAY = 'Say each note out loud as you play it.',
  NOPEN = 'Skip open strings. Use frets 1 to 12.';
const EX = [
  ...[0, 1, 2, 3, 4].map(s => ({
    id: 's' + s,
    t: `Walk the ${SN[s]} string`,
    g: () => walk(s),
    hint: 1,
    d: 'Play the natural notes up and down one string, then jump to random ones.',
    x: [
      `Start on the open ${SN[s]} string and play each natural note up to fret 12, then back down.`,
      'Natural notes are 2 frets apart. Only B to C and E to F are 1 fret apart.',
      s
        ? 'Then find 10 random notes on the same string.'
        : 'Then find 10 random notes on it. The high E string has the same notes, so you learn both.',
      SAY,
    ],
  })),
  {
    id: 'one',
    t: 'One note, every string',
    d: 'Find the same note on all six strings, down and back.',
    g: n => rot(n, 3).flatMap(p => DOWN.map(s => stp(s, p))),
    x: [
      'You get one note. Find it on the low E string, then on every string to the high E.',
      'Come back up to the low E. Then you get a new note, three in total.',
      NOPEN,
      SAY,
    ],
  },
  {
    id: 'phrase',
    t: 'Three notes in a row',
    top: 15,
    d: 'Play a short phrase like A B C on every string.',
    g: n => phrase(MIX[n % 7]),
    x: [
      'You get a starting note. Play it and the next two natural notes, like A B C.',
      'Play the same three notes on every string, down and back.',
      SAY,
    ],
  },
  {
    id: 'two',
    t: 'Two notes on each string',
    d: 'Two random notes, both on every string.',
    g: () => snake(shuf(ALPHA).slice(0, 2)),
    x: [
      'You get two random notes. Play both on the low E string, then both on the next string.',
      'The order flips on each string: E A, then A E.',
      NOPEN,
      SAY,
    ],
  },
  {
    id: 'twoalt',
    t: 'Two notes, switching strings',
    d: 'First note on one string, second note on the next.',
    g: () => across(shuf(ALPHA).slice(0, 2), TRIP),
    x: [
      'You get two random notes. Play the first on the low E string and the second on the A string.',
      'Keep switching as you cross the strings, down and back twice.',
      NOPEN,
      SAY,
    ],
  },
  {
    id: 'three',
    t: 'Three notes on each string',
    d: 'Three random notes, all on every string.',
    g: () => snake(shuf(ALPHA).slice(0, 3)),
    x: [
      'Same as two notes on each string, but with three random notes.',
      'The order flips on each string.',
      NOPEN,
      SAY,
    ],
  },
  {
    id: 'threealt',
    t: 'Three notes, switching strings',
    d: 'Three random notes, one per string.',
    g: () => across(shuf(ALPHA).slice(0, 3), TRIP),
    x: [
      'Play note one on the low E string, note two on the A string, note three on the D string, then repeat.',
      'Go down and back twice.',
      NOPEN,
      SAY,
    ],
  },
  {
    id: 'sharp',
    t: 'Add sharps and flats',
    d: 'The same drills with the notes in between.',
    g: () => {
      const [a, b] = shuf([1, 3, 6, 8, 10]);
      return [...DOWN.map(s => stp(s, a)), ...across([b, shuf(ALPHA)[0]], TRIP)];
    },
    x: [
      'A sharp is 1 fret above its natural note. A flat is 1 fret below.',
      'First, find one of them on every string.',
      'Then switch strings between another one and a natural note.',
      SAY,
    ],
  },
  {
    id: 'oct',
    t: 'Octave jumps',
    top: 15,
    hint: 1,
    d: 'Jump the same note up the whole neck with four shapes.',
    g: n => {
      const o = [0, 9, 5, 2, 7, 4, 11, 1, 10, 6, 3, 8];
      return [...octaves(o[(n * 2) % 12]), ...octaves(o[(n * 2 + 1) % 12])];
    },
    x: [
      'From the low E or A string: 2 frets up, 2 strings thinner.',
      'From the D or G string: 3 frets up, 2 strings thinner.',
      'From the B string: 2 frets up, back to the A string.',
      'From the high E string: same fret on the low E.',
      'Go as high as you can, then reverse.',
    ],
  },
];
