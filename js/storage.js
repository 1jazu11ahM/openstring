'use strict';
// Saved progress and settings (S), merge() and save().

const DEF = { how: 'tap', len: 20, acc: 'sharp', voice: 'off', left: 'no', sens: 'mid', scope: 'path' };
let S = { items: {}, days: {}, course: {}, set: { ...DEF }, wiped: 0 },
  cloud = null,
  timer;
const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
function merge(o) {
  if (!o || typeof o !== 'object') return;
  const w = num(o.wiped);
  if (w < S.wiped) return; // older than our last reset
  if (w > S.wiped) {
    S.items = {};
    S.days = {};
    S.course = {};
    S.wiped = w;
  }
  for (const [k, v] of Object.entries(o.items || {}))
    if (/^[0-5]-(\d|1[01])$/.test(k) && v) {
      const x = {
        b: Math.min(5, Math.max(0, num(v.b) | 0)),
        due: num(v.due),
        n: num(v.n),
        ok: num(v.ok),
        at: num(v.at),
      };
      if (v.m) x.m = 1; // missed in Course, waiting for Practice
      if (!S.items[k] || S.items[k].at < x.at) S.items[k] = x;
    }
  for (const [k, v] of Object.entries(o.course || {}))
    if (/^[a-z0-9]+$/.test(k) && v) {
      const c = S.course[k] || { r: 0, n: 0, at: 0 };
      S.course[k] = {
        r: Math.min(4, Math.max(c.r, num(v.r))),
        n: Math.max(c.n, num(v.n)),
        at: Math.max(c.at, num(v.at)),
      };
    }
  for (const [k, v] of Object.entries(o.days || {})) S.days[k] = Math.max(num(S.days[k]), num(v));
}
try {
  const o = JSON.parse(localStorage.getItem('openstring') || 'null');
  if (o) {
    merge(o);
    S.set = { ...DEF, ...o.set };
  }
} catch {}
function save() {
  try {
    localStorage.setItem('openstring', JSON.stringify(S));
  } catch {}
  scheduleSync();
  clearTimeout(timer);
  if (cloud)
    timer = setTimeout(
      () => cloud.set({ items: S.items, days: S.days, course: S.course, wiped: S.wiped }).catch(() => {}),
      1200
    );
}

const noteName = p =>
  S.set.acc === 'flat' ? FL[p] : S.set.acc === 'both' && !NAT.has(p) ? SH[p] + '/' + FL[p] : SH[p];
const box = k => (S.items[k] ? S.items[k].b : -1);
