'use strict';
// A practice round: picks notes with spaced repetition and checks answers.

let R = null;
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
  let how = S.set.how;
  ac();
  if (how === 'mic') {
    if (!(await micOn())) {
      how = 'tap';
      R = null;
      show('home');
      $('howT').textContent = NOMIC;
      return;
    }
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
  $('prog').style.width = (100 * R.i) / R.len + '%';
  $('cnt').textContent = `${R.i + 1}/${R.len}`;
  const nm = noteName(R.q.p),
    byName = R.how === 'name';
  $('ask').className = 'ask';
  $('qn').textContent = byName ? (R.q.fresh ? nm : '?') : nm;
  $('qn').style.fontSize = nm.length > 3 ? '40px' : '';
  $('qs').textContent = byName ? 'Which note is lit?' : `on the ${SN[s]} string`;
  $('qh').textContent = R.q.fresh ? (f ? `New note. It's at fret ${f}.` : `New note. It's the open string.`) : '';
  neck(
    $('neckR'),
    () => null,
    (s2, f2) => {
      if (R.how !== 'tap' || !R.q || R.q.lock) return;
      pluck(BASE[s2] + f2);
      answer(s2 === R.q.s && f2 % 12 === R.q.f, s2, f2);
    }
  );
  if (R.q.fresh || byName) mark(s, f, 'glow', R.q.fresh ? nm : '');
  $('names').hidden = !byName;
  $('micbar').hidden = R.how !== 'mic';
  $('mict').textContent = 'Listening';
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
$('names').onclick = e => {
  const b = e.target.closest('button');
  if (!b || !R?.q || R.q.lock) return;
  const ok = +b.dataset.p === R.q.p;
  if (ok) pluck(BASE[R.q.s] + R.q.f);
  answer(ok, null, null, noteName(+b.dataset.p));
};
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
      if (it.b <= 1 || it.due <= now) it.b = Math.min(5, it.b + (quick || it.b < 2 ? 1 : 0));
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
