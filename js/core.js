'use strict';
// Shared helpers, note names and the guitar tuning. Loaded before everything that uses them.

const $ = i => document.getElementById(i),
  DAY = 864e5;
const BASE = [40, 45, 50, 55, 59, 64],
  SN = ['low E', 'A', 'D', 'G', 'B', 'high E'],
  ORD = ['sixth', 'fifth', 'fourth', 'third', 'second', 'first'];
const SH = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'],
  FL = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const NAT = new Set([0, 2, 4, 5, 7, 9, 11]),
  GAP = [0, 0, 1, 3, 7, 21];
const pc = (s, f) => (BASE[s] + f) % 12,
  key = (s, f) => s + '-' + f;
const today = (o = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - o);
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
};
