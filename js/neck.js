'use strict';
// Draws the guitar neck.

function neck(el, cell, tap, top = 12, on) {
  // on = the string being asked about: the others fade back
  if (on === undefined) delete el.dataset.on;
  else el.dataset.on = on;
  const wide = innerWidth >= 800,
    left = S.set.left === 'yes',
    cols = [],
    W = [5, 4.2, 3.4, 2.6, 2, 1.6];
  el.className = 'neck ' + (wide ? 'h' : 'v') + (left ? ' left' : '');
  el.style.gridTemplateColumns = wide
    ? left
      ? `repeat(${top},1fr) 60px`
      : `60px repeat(${top},1fr)`
    : left
      ? 'repeat(6,1fr) 30px'
      : '30px repeat(6,1fr)';
  el.style.gridTemplateRows = wide ? 'repeat(6,1fr) 26px' : `repeat(${top + 1},minmax(0,1fr))`;
  el.classList.toggle('long', top > 12);
  for (let f = 0; f <= top; f++) {
    const fc = left ? top + 1 - f : f + 1;
    cols.push(`<em style="grid-area:${wide ? `7/${fc}` : `${f + 1}/${left ? 7 : 1}`}">${f || ''}</em>`);
    for (let s = 0; s < 6; s++) {
      const c = cell(s, f) || {},
        sc = left ? 6 - s : s + 2;
      cols.push(
        `<button data-s="${s}" data-f="${f}" class="f${f} ${[3, 5, 7, 9, 12, 15].includes(f) ? 'mk' : ''} ${f === top ? 'last' : ''} ${c.c || ''}" aria-label="${SN[s]} string, ${f ? 'fret ' + f : 'open'}" style="--w:${W[s]}px;grid-area:${wide ? `${6 - s}/${fc}` : `${f + 1}/${sc}`}"><span>${c.t || ''}</span></button>`
      );
    }
  }
  el.innerHTML = cols.join('');
  el.onclick = e => {
    const b = e.target.closest('button');
    if (b) tap(+b.dataset.s, +b.dataset.f, b);
  };
}
const at = (s, f) => $('neckR').querySelector(`[data-s="${s}"][data-f="${f}"]`);
function mark(s, f, c, t) {
  const b = at(s, f);
  if (b) {
    b.classList.add(c);
    b.firstChild.textContent = t || '';
  }
}
