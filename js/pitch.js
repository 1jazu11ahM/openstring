'use strict';
// Pitch detection: turns microphone sound into notes. No page code here, so it can be tested on its own.

// YIN pitch detection: finds the time shift at which the wave best matches itself.
function detectPitch(buf, rate) {
  const maxT = Math.min(Math.floor(rate / 70), buf.length >> 1),
    minT = Math.floor(rate / 1000),
    W = buf.length - maxT;
  const d = new Float32Array(maxT + 1);
  let sum = 0;
  for (let t = 1; t <= maxT; t++) {
    let s = 0;
    for (let i = 0; i < W; i += 2) {
      const x = buf[i] - buf[i + t];
      s += x * x;
    }
    sum += s;
    d[t] = sum ? (s * t) / sum : 1;
  }
  for (let t = minT; t < maxT; t++)
    if (d[t] < 0.15) {
      while (t + 1 < maxT && d[t + 1] < d[t]) t++;
      const a = d[t - 1],
        b = d[t],
        c = d[t + 1],
        q = a + c - 2 * b;
      return rate / (t + (q ? (a - c) / (2 * q) : 0));
    }
  return 0;
}
// Turns noisy frames into note events. Right answers need 3 steady frames, wrong ones 8,
// and a note still ringing from the last question is ignored until it is plucked again.
class NoteGate {
  constructor() {
    this.cand = null;
    this.n = 0;
    this.held = null;
    this.low = 1;
  }
  feed(rms, freq, gate) {
    if (rms < gate) {
      this.cand = null;
      this.n = 0;
      this.held = null;
      this.low = rms;
      return null;
    }
    if (rms > this.low * 1.7) {
      this.held = null;
      this.cand = null;
      this.n = 0;
      this.low = rms;
    }
    this.low = Math.min(this.low, rms);
    if (!freq) return null;
    const m = Math.round(69 + 12 * Math.log2(freq / 440));
    if (m === this.cand) this.n++;
    else {
      this.cand = m;
      this.n = 1;
    }
    if (m === this.held) return null;
    // same note in another octave: usually the old note misheard, unless the sound also got louder (a new pluck)
    if (this.held !== null && (m - this.held) % 12 === 0 && rms < this.low * 1.25) {
      this.n = 0;
      return null;
    }
    return this.n === 3 ? { midi: m, firm: false } : this.n === 8 ? { midi: m, firm: true } : null;
  }
  hold(m) {
    this.held = m;
  }
}
