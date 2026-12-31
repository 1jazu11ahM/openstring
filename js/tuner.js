'use strict';
// The Tuner page.

let sm = [];
function tune(rms, f) {
  if (!f) return;
  sm.push(f);
  if (sm.length > 5) sm.shift();
  const v = [...sm].sort((a, b) => a - b)[sm.length >> 1];
  const x = 69 + 12 * Math.log2(v / 440);
  let s = 0;
  BASE.forEach((b, i) => {
    if (Math.abs(b - x) < Math.abs(BASE[s] - x)) s = i;
  });
  const c = Math.round((x - BASE[s]) * 100);
  $('tn').textContent = SH[BASE[s] % 12];
  $('tp').style.left = 50 + Math.max(-48, Math.min(48, c)) + '%';
  $('tp').style.background = Math.abs(c) <= 5 ? 'var(--ok)' : '';
  $('tm').textContent =
    `${SN[s]} string: ` +
    (Math.abs(c) <= 5 ? 'in tune' : c < 0 ? `${-c} cents flat, tighten` : `${c} cents sharp, loosen`);
}
$('tb').onclick = async () => {
  if (mic) {
    micOff();
    $('tb').textContent = 'Turn on mic';
    $('tl').hidden = true;
    return;
  }
  const ok = await micOn();
  $('tl').hidden = !ok;
  sm = [];
  $('tb').textContent = ok ? 'Turn off mic' : 'Turn on mic';
  $('tm').textContent = ok ? 'Pluck one string.' : NOMIC;
};
