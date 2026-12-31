'use strict';
// The Neck page: notes and progress colours.

let mm = 'notes',
  mn = -1;
function map() {
  chips(
    'mapM',
    [
      ['notes', 'Notes'],
      ['prog', 'My progress'],
    ],
    mm,
    v => {
      mm = v;
      map();
    }
  );
  $('mapN').hidden = mm !== 'notes';
  chips('mapN', [[-1, 'Naturals'], ...SH.map((_, p) => [p, noteName(p)])], mn, v => {
    mn = +v;
    map();
  });
  $('mapT').innerHTML =
    mm === 'prog'
      ? '<div class="key">' +
        ['un Not started', 'b0 Weak', 'b1 Just learning', 'b2 Getting there', 'b3 Solid', 'b4 Strong']
          .map(x => `<span class="${x.slice(0, 2)}"><i></i>${x.slice(3)}</span>`)
          .join('') +
        '</div>'
      : mn < 0
        ? 'Tap any spot to hear it.'
        : `Every ${noteName(mn)} up to fret 12.`;
  neck(
    $('neckM'),
    (s, f) => {
      const p = pc(s, f),
        t = noteName(p).split('/')[0];
      if (mm === 'prog') {
        const b = box(key(s, f % 12));
        return { c: b < 0 ? 'un' : 'b' + Math.min(4, b), t };
      }
      return (mn < 0 ? NAT.has(p) : p === mn) ? { c: 'n', t } : null;
    },
    (s, f, b) => {
      pluck(BASE[s] + f);
      if (!b.firstChild.textContent) {
        b.classList.add('n');
        b.firstChild.textContent = noteName(pc(s, f)).split('/')[0];
      }
    }
  );
}
