'use strict';
// A practice round: picks notes with spaced repetition and checks answers.

let R = null,
  notice = ''; // a one-time message shown above the neck
function choose() {
  const now = Date.now(),
    pool = R.pool.filter(k => !R.last.includes(k)),
    src = pool.length ? pool : R.pool;
  const learning = R.pool.filter(k => box(k) >= 0 && box(k) <= 1).length;
  const w = src.map(k => {
    const i = S.items[k];
    return !i ? (learning < 4 ? 4 : 0) : i.b <= 1 ? 5 : i.due <= now ? 4 : 0.3;
  });
  // new notes are taught in neck order, lowest string first
  const fresh = src.find(k => !S.items[k]);
  src.forEach((k, i) => {
    if (!S.items[k] && k !== fresh) w[i] = 0;
  });
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < src.length; i++) if ((r -= w[i]) < 0) return src[i];
  return src[0];
}
async function start(pool) {
  ac();
  let how = S.set.how;
  if (how === 'mic' && !(await micOn())) {
    how = 'tap';
    notice = NOMIC;
  }
  $('beat').hidden = true;
  R = { pool, how, i: 0, last: [], first: 0, asked: 0, ms: 0, timed: 0, up: 0, miss: {}, len: +S.set.len };
  gate.held = null;
  show('round');
  next();
}
function next() {
  if (!R) return;
  if (R.i >= R.len) return finish();
  const k = choose(),
    [s, f] = k.split('-').map(Number);
  R.last = [k, ...R.last].slice(0, Math.min(2, R.pool.length - 1));
  R.q = { k, s, f, p: pc(s, f), wrong: 0, fresh: !S.items[k], t: performance.now(), lock: false };
  drawProgress(R.i, R.len);
  pose();
}
function drawProgress(i, n) {
  $('prog').parentNode.style.setProperty('--n', n);
  $('prog').style.width = (100 * i) / n + '%';
  $('cnt').textContent = `${i + 1}/${n}`;
}
// shows the current question in the current mode (tap, guitar or name)
function pose() {
  const { s, f } = R.q;
  R.q.t = performance.now();
  $('round').dataset.s = s;
  const nm = noteName(R.q.p),
    byName = R.how === 'name';
  $('ask').className = 'ask';
  $('qn').textContent = byName ? (R.q.fresh ? nm : '?') : nm;
  $('qn').style.fontSize = nm.length > 3 ? '52px' : '';
  $('qs').textContent = byName ? 'Which note is lit?' : `on the ${SN[s]} string`;
  $('qh').textContent = R.q.fresh
    ? f
      ? `New note. It's at fret ${f}.`
      : `New note. It's the open string.`
    : { tap: 'Tap the right fret', mic: 'Play it on your guitar', name: 'Pick its name below' }[R.how];
  neck(
    $('neckR'),
    () => null,
    (s2, f2) => {
      if (R.how !== 'tap' || !R.q || R.q.lock) return;
      pluck(BASE[s2] + f2);
      answer(s2 === R.q.s && f2 % 12 === R.q.f, s2, f2);
    },
    12,
    s
  );
  drawModes();
  if (R.q.fresh || byName) mark(s, f, 'glow', R.q.fresh ? nm : '');
  $('names').hidden = !byName;
  drawMic(R.how);
  if (byName) {
    const acc = R.pool.some(k2 => {
      const [a, b] = k2.split('-').map(Number);
      return !NAT.has(pc(a, b));
    });
    const ps = [...Array(12).keys()].filter(p => acc || NAT.has(p));
    $('names').className = acc ? '' : 'seven';
    $('names').innerHTML = ps.map(p => `<button data-p="${p}">${noteName(p)}</button>`).join('');
  } else say(`${nm}, ${ORD[s]} string`);
}
function drawMic(how) {
  $('micbar').hidden = how !== 'mic' && !notice;
  $('lvl').hidden = how !== 'mic';
  $('mict').textContent = notice || 'Listening';
  notice = '';
}
const ICON = {
  tap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 12V5a2 2 0 0 1 4 0v6l5 1.500c1 .3 1.5 1 1.300 2L18 21h-7l-5-6c1-1.5 2-1 3 0z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  name: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l5-14h1l5 14M7 14h7"/></svg>',
};
// Tap / Guitar / Name at the bottom of the practice screen. Course exercises have no Name mode.
function drawModes() {
  const list = [
    ['tap', ICON.tap + 'Tap'],
    ['mic', ICON.mic + 'Guitar'],
  ];
  if (R) list.push(['name', ICON.name + 'Name']);
  chips('modes', list, (R || C).how, setMode);
}
async function setMode(v) {
  const run = R || C;
  if (!run || run.how === v) return;
  if (v === 'mic') {
    if (!(await micOn())) {
      notice = NOMIC;
      return drawMic(run.how);
    }
    if (run !== (R || C)) return micOff(); // the round ended while the phone was asking
  } else micOff();
  gate.held = null;
  run.how = S.set.how = v;
  save();
  if (R && !R.q.lock) pose();
  else {
    drawModes();
    drawMic(v);
  }
}
$('names').onclick = e => {
  const b = e.target.closest('button');
  if (!b || !R?.q || R.q.lock) return;
  const ok = +b.dataset.p === R.q.p;
  if (ok) pluck(BASE[R.q.s] + R.q.f);
  answer(ok, null, null, noteName(+b.dataset.p));
};
// Called when a note is missed in Course: Practice asks for it again now. The colour stays the same.
// Notes not started yet, or still at level 0-1 (always asked), need nothing.
function bringBack(s, f) {
  const it = S.items[key(s, f % 12)];
  if (!it || it.b < 2) return false;
  it.due = it.at = Date.now();
  it.m = 1;
  save();
  return true;
}
function heard(n) {
  if (C) return runMic(n);
  if (!R || R.how !== 'mic' || !R.q || R.q.lock) return;
  const want = BASE[R.q.s] + R.q.f,
    ok = n.midi === want || (R.q.f === 0 && n.midi === want + 12),
    nm = noteName(((n.midi % 12) + 12) % 12);
  if (ok) {
    gate.hold(n.midi);
    $('mict').textContent = 'Heard ' + nm;
    return answer(true, R.q.s, R.q.f);
  }
  if (!n.firm) return;
  gate.hold(n.midi);
  if (n.midi % 12 === R.q.p) {
    $('mict').textContent = `Heard ${nm}, but in another octave`;
    return;
  }
  $('mict').textContent = 'Heard ' + nm;
  const f = n.midi - BASE[R.q.s];
  answer(false, R.q.s, f >= 0 && f <= 12 ? f : null, nm);
}
function answer(ok, s, f, said) {
  const q = R.q,
    nm = noteName(q.p);
  if (!ok) {
    q.wrong++;
    $('ask').className = 'ask bad';
    if (f != null) {
      mark(s, f, 'bad', noteName(pc(s, f)));
      const b = at(s, f);
      setTimeout(() => {
        if (b?.isConnected && R?.q === q && !q.lock) {
          b.classList.remove('bad');
          b.firstChild.textContent = '';
        }
      }, 900);
    }
    $('qh').textContent =
      f != null && s !== q.s ? `That's the ${SN[s]} string.` : `That's ${said || noteName(pc(s, f))}. Try again.`;
    if (q.wrong >= 2) {
      $('qh').textContent = q.f ? `It's ${nm}, fret ${q.f}.` : `It's ${nm}, the open string.`;
      mark(q.s, q.f, 'glow', nm);
    }
    return;
  }
  q.lock = true;
  const ms = performance.now() - q.t,
    now = Date.now(),
    it = S.items[q.k] || { b: 0, due: 0, n: 0, ok: 0, at: 0 },
    was = it.b;
  const back = it.m; // here because of a Course miss: a right answer keeps the level, it doesn't raise it
  delete it.m;
  if (!q.fresh) {
    it.n++;
    R.asked++;
    if (ms < 30000) {
      R.ms += ms;
      R.timed++;
    }
    if (!q.wrong) {
      it.ok++;
      R.first++;
      const quick = ms < (R.how === 'mic' ? 7000 : 4500);
      if (!back && (it.b <= 1 || it.due <= now)) it.b = Math.min(5, it.b + (quick || it.b < 2 ? 1 : 0));
    } else {
      it.b = Math.max(0, it.b - 2);
      R.miss[q.k] = 1;
    }
    if (it.b > was) R.up++;
    if (it.due <= now || it.b !== was) it.due = now + GAP[it.b] * DAY;
  }
  it.at = now;
  S.items[q.k] = it;
  S.days[today()] = num(S.days[today()]) + 1;
  save();
  $('ask').className = 'ask good';
  $('qn').textContent = nm;
  $('qh').textContent = q.wrong ? 'Got it.' : q.fresh ? 'Now remember it.' : `${(ms / 1000).toFixed(1)} seconds`;
  const b = at(q.s, f != null ? f : q.f);
  b.classList.remove('glow');
  b.classList.add('good');
  b.firstChild.textContent = nm;
  R.i++;
  const r = R;
  setTimeout(
    () => {
      if (R === r && !$('round').hidden) next();
    },
    q.wrong || q.fresh ? 1100 : 750
  );
}
function finish() {
  const r = R;
  R = null;
  micOff();
  $('dC').dataset.s = r.q ? r.q.s : 0;
  $('dT').textContent = r.asked && r.first / r.asked >= 0.9 ? 'Clean round' : 'Round done';
  $('dA').textContent = r.asked ? Math.round((100 * r.first) / r.asked) + '%' : '–';
  $('dS').textContent = r.timed ? (r.ms / r.timed / 1000).toFixed(1) + 's' : '–';
  $('dU').textContent = r.up;
  const m = Object.keys(r.miss).map(k => {
    const [s, f] = k.split('-').map(Number);
    return `${noteName(pc(s, f))} on ${SN[s]} (${f ? 'fret ' + f : 'open'})`;
  });
  $('dW').textContent = m.length
    ? 'To watch: ' + m.join(', ') + '. These come back first.'
    : 'No misses. Solid notes now wait longer before they return.';
  $('again').onclick = () => start(r.pool);
  show('done');
}
