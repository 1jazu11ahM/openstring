'use strict';
// Plays an exercise, with or without the metronome, and shows the result.

async function run(e, l) {
  const how = cHow();
  ac();
  if (how === 'mic' && !(await micOn())) {
    if ($('ex').hidden) openEx(e);
    $('exE').textContent = NOMIC;
    $('exE').hidden = false;
    return;
  }
  gate.held = null;
  R = null;
  cur = e;
  lvl = l;
  show('round');
  C = {
    e,
    l,
    how,
    q: e.g(prog(e).n + 1),
    i: -1,
    hit: 0,
    miss: 0,
    wrong: 0,
    back: new Set(),
    done: false,
    beat: l ? 60000 / BPM[l] : 0,
  };
  $('names').hidden = true;
  drawMic(how);
  drawModes();
  $('beat').hidden = !l;
  $('beat').textContent = '';
  runNeck();
  if (!l) return step(0);
  C.t0 = performance.now() + 300 + 4 * C.beat;
  C.click = -4;
  draw(0, true);
  $('qh').textContent = 'Play on the click, after 4 counts.';
  C.iv = setInterval(tick, 20);
}
function stopRun() {
  if (C) {
    clearInterval(C.iv);
    clearTimeout(C.to);
    C = null;
  }
  $('beat').hidden = true;
}
const wipeMarks = () =>
  $('neckR')
    .querySelectorAll('.good,.bad,.glow')
    .forEach(b => {
      b.classList.remove('good', 'bad', 'glow');
      b.firstChild.textContent = '';
    });
const runNeck = () =>
  neck(
    $('neckR'),
    () => null,
    (s, f) => {
      if (C?.how !== 'tap') return;
      pluck(BASE[s] + f);
      judge(s, f);
    },
    C.e.top,
    C.q[Math.max(0, C.i)].s
  );
const label = x => `${noteName(x.p)} on ${SN[x.s]}`;
function draw(i) {
  const x = C.q[i],
    nx = C.q[i + 1],
    nm = noteName(x.p);
  $('ask').className = 'ask';
  $('qn').textContent = nm;
  $('qn').style.fontSize = nm.length > 3 ? '52px' : '';
  $('qs').textContent = `on the ${SN[x.s]} string`;
  $('qh').textContent = !C.l && x.h ? x.h : nx ? 'Next: ' + label(nx) : 'Last one';
  drawProgress(i, C.q.length);
  $('round').dataset.s = $('neckR').dataset.on = x.s;
}
function step(i) {
  if (!C) return;
  if (i >= C.q.length) return endRun();
  C.i = i;
  C.wrong = 0;
  C.done = false;
  wipeMarks();
  draw(i);
  if (!C.l) say(noteName(C.q[i].p));
}
function judge(s, f) {
  if (C.i < 0 || C.done) return;
  const x = C.q[C.i];
  if (s === x.s && f === x.f) return good();
  if (s === x.s && (f - x.f) % 12 === 0) {
    $('qh').textContent = `Right note, but use fret ${x.f} here.`;
    return;
  }
  mark(s, f, 'bad', noteName(pc(s, f)).split('/')[0]);
  bad(s !== x.s ? `That's the ${SN[s]} string.` : `That's ${noteName(pc(s, f))}.`);
}
function good() {
  const x = C.q[C.i],
    me = C,
    i = C.i;
  C.done = true;
  if (C.wrong) C.miss++;
  else C.hit++;
  wipeMarks();
  mark(x.s, x.f, 'good', noteName(x.p).split('/')[0]);
  $('ask').className = 'ask good';
  if (!C.l)
    C.to = setTimeout(() => {
      if (C === me) step(i + 1);
    }, 260);
}
function bad(t) {
  C.wrong++;
  // only a wrong note counts here: being late for the click doesn't mean you forgot it
  const miss = C.q[C.i];
  if (C.wrong === 1 && bringBack(miss.s, miss.f)) C.back.add(label(miss));
  $('ask').className = 'ask bad';
  if (C.l) return;
  $('qh').textContent = t + ' Try again.';
  const x = C.q[C.i],
    w = C.wrong,
    i = C.i,
    me = C;
  if (w >= 2) {
    $('qh').textContent = `It's ${x.f ? 'fret ' + x.f : 'the open string'}.`;
    mark(x.s, x.f, 'glow', noteName(x.p).split('/')[0]);
  }
  setTimeout(() => {
    if (C === me && C.i === i && !C.done)
      $('neckR')
        .querySelectorAll('.bad')
        .forEach(b => {
          b.classList.remove('bad');
          b.firstChild.textContent = '';
        });
  }, 800);
}
function runMic(n) {
  if (C.i < 0) return;
  const x = C.q[C.i],
    want = BASE[x.s] + x.f,
    nm = noteName(((n.midi % 12) + 12) % 12);
  if (C.done) return;
  if (n.midi === want) {
    gate.hold(n.midi);
    $('mict').textContent = 'Heard ' + nm;
    return good();
  }
  if (!n.firm) return;
  gate.hold(n.midi);
  if (n.midi % 12 === x.p) {
    $('mict').textContent = `Heard ${nm}, but in another octave`;
    return;
  }
  $('mict').textContent = 'Heard ' + nm;
  if (!C.l) bad(`That's ${nm}.`); // with the clock on, a stray sound costs nothing
}
function tick() {
  const now = performance.now(),
    ctx = mic ? mic.c : ac(),
    due = C.t0 + C.click * C.beat - now;
  if (due < 100 && C.click < C.q.length) {
    // book the click slightly ahead so it lands on time
    const k = C.click++,
      me = C,
      at = ctx.currentTime + Math.max(0, due) / 1000,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.frequency.value = k < 0 ? 2600 : 2000;
    g.gain.setValueAtTime(0.4, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.025);
    o.connect(g).connect(ctx.destination);
    o.start(at);
    o.stop(at + 0.03);
    if (mic)
      setTimeout(
        () => {
          deaf = Math.max(deaf, Date.now() + 90);
        },
        Math.max(0, due)
      );
    setTimeout(
      () => {
        if (C !== me) return;
        $('beat').classList.add('on');
        $('beat').textContent = k < 0 ? k + 5 : '';
        setTimeout(() => $('beat').classList.remove('on'), 110);
      },
      Math.max(0, due)
    );
  }
  // each note may land from a third of a beat early to two thirds late
  const k = Math.floor((now - C.t0) / C.beat + 0.35);
  if (k < 0 || k === C.i) return;
  if (C.i >= 0 && !C.done) C.miss++;
  step(C.i + 1);
}
function endRun() {
  const { e, l, hit, q, back } = C,
    pct = Math.round((100 * hit) / q.length),
    was = prog(e),
    ok = pct >= 85,
    r = ok ? Math.max(was.r, l + 1) : was.r;
  S.course[e.id] = { r, n: was.n + 1, at: Date.now() };
  S.days[today()] = num(S.days[today()]) + 1;
  save();
  show('cdone');
  const nx = upNext();
  $('cdC').dataset.s = tintOf(e);
  $('cdT').textContent = ok ? `${ROUND[l]}: done` : 'Good practice';
  $('cdA').textContent = pct + '%';
  $('cdL').textContent = l ? 'on time' : 'first try';
  $('cdM').textContent = q.length - hit;
  $('cdS').textContent = l ? BPM[l] : 'Free';
  $('cdW').textContent = ok
    ? 'You got 85% or more, so this round counts.'
    : `You need 85% for this round to count. Try it again${l ? ', or drop one speed' : ''}, or move on and come back.`;
  if (back.size) $('cdW').textContent += ` Practice will ask you again: ${[...back].join(', ')}.`;
  const go = ok || nx !== e ? nx : EX[(EX.indexOf(e) + 1) % EX.length];
  $('cdN').textContent = 'Next: ' + go.t;
  $('cdN').onclick = () => openEx(go);
  $('cdR').onclick = () => run(e, l);
  $('cdB').onclick = () => show('course');
}
