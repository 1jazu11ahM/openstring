'use strict';
// The Setup page.

const OPT = [
  [
    'len',
    'Notes per round',
    [
      [10, '10'],
      [20, '20'],
      [40, '40'],
    ],
  ],
  [
    'acc',
    'Sharps or flats',
    [
      ['sharp', 'Sharps'],
      ['flat', 'Flats'],
      ['both', 'Both'],
    ],
  ],
  [
    'voice',
    'Say the note aloud',
    [
      ['off', 'Off'],
      ['on', 'On'],
    ],
  ],
  [
    'sens',
    'Mic sensitivity',
    [
      ['low', 'Low'],
      ['mid', 'Medium'],
      ['high', 'High'],
    ],
  ],
  [
    'left',
    'Left-handed neck',
    [
      ['no', 'No'],
      ['yes', 'Yes'],
    ],
  ],
];
function opts() {
  $('setL').innerHTML = OPT.map(
    ([k, l, o]) =>
      `<div><label for="o-${k}">${l}</label><select id="o-${k}">${o.map(([v, t]) => `<option value="${v}"${String(S.set[k]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`
  ).join('');
  OPT.forEach(
    ([k]) =>
      ($('o-' + k).onchange = e => {
        S.set[k] = e.target.value;
        save();
      })
  );
  $('wipe').textContent = 'Reset my progress';
  armed = false;
}
let armed = false;
$('wipe').onclick = () => {
  if (!armed) {
    armed = true;
    $('wipe').textContent = 'Tap again to erase everything';
    return;
  }
  S.items = {};
  S.days = {};
  S.course = {};
  S.wiped = Date.now();
  save();
  armed = false;
  $('wipe').textContent = 'Progress erased';
};

// Move progress between copies of the app (claude.ai page, Safari, Home Screen app). The code is just the saved data as text.
$('moveOut').onclick = async () => {
  const t = $('moveT');
  t.value = JSON.stringify({ app: 'openstring', items: S.items, days: S.days, course: S.course });
  t.select();
  try {
    await navigator.clipboard.writeText(t.value);
    $('moveM').textContent = 'Copied. Open the other copy of the app, paste it in this box and tap Load.';
  } catch {
    $('moveM').textContent = 'Copy the text in the box, then paste it in the other copy of the app and tap Load.';
  }
};
$('moveIn').onclick = () => {
  try {
    const o = JSON.parse($('moveT').value);
    if (o.app !== 'openstring') throw 0;
    merge({ ...o, wiped: S.wiped });
    save();
    $('moveT').value = '';
    $('moveM').textContent = `Loaded. ${Object.keys(S.items).length} notes started.`;
  } catch {
    $('moveM').textContent = "That doesn't look like a progress code. Copy it again from the other app.";
  }
};
