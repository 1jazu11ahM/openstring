'use strict';
// Plucked-string sound, spoken notes and the microphone.

let AC,
  mic = null,
  onNote = null,
  onFrame = null,
  deaf = 0;
const gate = new NoteGate();
const ac = () => {
  AC ||= new (window.AudioContext || webkitAudioContext)();
  if (AC.state !== 'running') AC.resume().catch(() => {});
  return AC;
};
function pluck(m) {
  if (mic) return;
  try {
    const a = ac(),
      sr = a.sampleRate,
      N = Math.round(sr / (440 * 2 ** ((m - 69) / 12))),
      b = a.createBuffer(1, sr * 1.4, sr),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++)
      d[i] = i < N ? Math.random() * 2 - 1 : i === N ? d[0] : 0.498 * (d[i - N] + d[i - N - 1]);
    const s = a.createBufferSource(),
      g = a.createGain();
    g.gain.setValueAtTime(0.35, a.currentTime);
    g.gain.linearRampToValueAtTime(0, a.currentTime + 1.4);
    s.buffer = b;
    s.connect(g).connect(a.destination);
    s.start();
  } catch {}
}
function say(t) {
  if (S.set.voice !== 'on' || !window.speechSynthesis) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(
      t.replace('♯', ' sharp').replace('♭', ' flat').replace('/', ' or ').replace('♭', ' flat')
    );
    u.lang = 'en-US';
    if (mic) {
      deaf = Date.now() + 4000;
      u.onend = u.onerror = () => {
        deaf = Date.now() + 250;
      };
    }
    speechSynthesis.speak(u);
  } catch {}
}
// Opens the mic. Phones need three things: an audio context made AFTER the mic opens (so sample rates match),
// a source node we keep hold of, and a path to the speakers (muted here) so the browser keeps the sound flowing.
async function micOpen(audio) {
  const st = await navigator.mediaDevices.getUserMedia({ audio }),
    c = new (window.AudioContext || webkitAudioContext)();
  const src = c.createMediaStreamSource(st),
    an = c.createAnalyser(),
    mute = c.createGain();
  an.fftSize = 4096;
  mute.gain.value = 0;
  src.connect(an);
  an.connect(mute);
  mute.connect(c.destination);
  c.resume().catch(() => {});
  mic = { st, c, src, an, mute, full: new Float32Array(4096), floor: 0.002, dead: 0, plain: audio === true };
  mic.iv = setInterval(listen, 33);
}
let opening = false;
async function micOn() {
  if (mic) return true;
  if (opening || !navigator.mediaDevices?.getUserMedia) return false;
  opening = true;
  try {
    if (AC) {
      AC.close().catch(() => {});
      AC = null;
    }
    await micOpen({ echoCancellation: false, noiseSuppression: false, autoGainControl: false });
    return true;
  } catch {
    return false;
  } finally {
    opening = false;
  }
}
function micOff() {
  if (!mic) return;
  clearInterval(mic.iv);
  mic.st.getTracks().forEach(t => t.stop());
  mic.c.close().catch(() => {});
  mic = null;
}
async function micRetry() {
  const v = $('tuner').hidden ? 'round' : 'tuner';
  micOff();
  opening = true;
  try {
    await micOpen(true);
    if ($(v).hidden) micOff();
  } catch {}
  opening = false;
}
function listen() {
  const M = mic;
  if (M.c.state !== 'running') M.c.resume().catch(() => {});
  M.an.getFloatTimeDomainData(M.full);
  const b = M.full.subarray(1024);
  let e = 0;
  for (const x of b) e += x * x;
  const rms = Math.sqrt(e / b.length);
  M.dead = rms < 1e-6 ? M.dead + 1 : 0;
  if (M.dead === 50 && !M.plain) return void micRetry(); // pure silence: reopen with the phone's default settings
  M.floor = rms > 1e-6 ? Math.min(rms, M.floor * 1.002) : M.floor; // learns how loud the quiet room is
  const g = Math.max({ low: 0.01, mid: 0.002, high: 0.0006 }[S.set.sens], Math.min(0.01, M.floor * 2.5));
  const f = rms > g ? detectPitch(b, M.c.sampleRate) : 0;
  onFrame?.(rms, f, M.dead > 50);
  if (Date.now() < deaf) return;
  const n = gate.feed(rms, f, g);
  if (n) onNote?.(n);
}
const SILENT = 'The mic is on but sending no sound. Close other apps using it, then reload the page.';
const NOMIC =
  "The mic isn't available here. Open this page in Safari or Chrome and allow the mic, or answer by tapping.";
