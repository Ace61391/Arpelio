// Compact vertical fingering column printed under each note.
//
// Every key that changes the note must be visible, or two different notes look
// identical (e.g. flute G vs G#, D vs D#; clarinet E3 vs B4). So besides the
// main tone holes we draw:
//   * side levers that sit next to a finger (flute G# and Eb) as small ovals,
//     always outlined so their absence is visible too;
//   * a register / octave key mark above the column (clarinet, saxophone);
//   * any other key that is used (foot keys, palm keys, low keys, Bb thumb,
//     trill keys) as a small labelled chip under the column.
//
// fingeringColumnSVG() returns plain SVG markup so the score page can draw the
// columns inside the engraved (printable) SVG pages.

const COLUMN_SLOTS = {
  flute:        ['thumb', 'L1', 'L2', 'L3', 'R1', 'R2', 'R3'],
  recorder:     ['thumb', 'L1', 'L2', 'L3', 'R1', 'R2', 'R3', 'R4'],
  clarinet:     ['thumb', 'L1', 'L2', 'L3', 'R1', 'R2', 'R3'],
  saxophone:    ['L1', 'L2', 'L3', 'R1', 'R2', 'R3'],
  'bb-trumpet': ['valve-1', 'valve-2', 'valve-3'],
  'french-horn':['valve-1', 'valve-2', 'valve-3'],
  euphonium:    ['valve-1', 'valve-2', 'valve-3'],
  'bb-tuba':    ['valve-1', 'valve-2', 'valve-3'],
};

// lever key drawn beside a main slot: { key: [slot it sits next to, label] }
const SIDE_KEYS = {
  flute: { 'G#': ['L3', 'G♯'], Eb: ['R3', 'E♭'] },
};

// thumb register/octave key, drawn above the column
const TOP_KEY = {
  clarinet: ['register', 'R'],
  saxophone: ['octave', '8va'],
};

// other keys, shown as chips under the column only when pressed (in this order)
// Ids follow src/components/diagrams/keymaps.mjs (tests check every charted key is drawable).
const CHIP_KEYS = {
  flute: {
    Bb: 'B♭ th', 'Bb-lever': 'B♭ lev', 'D-trill': 'D tr', 'D#-trill': 'D♯ tr', C: 'C', 'C#': 'C♯', B: 'B',
  },
  clarinet: {
    'A-key': 'A', 'throat-G#': 'G♯', 'C#-key': 'C♯', 'L-sliver': 'L sl', 'R-sliver': 'R sl',
    'side-1': 'S1', 'side-2': 'S2', 'side-3': 'S3', 'side-4': 'S4',
    'L4-E': 'L E', 'L4-C': 'L F', 'L4-Cs': 'L F♯', 'R4-E': 'R E', 'R4-C': 'R F', 'R4-Cs': 'R F♯', 'R4-Eb': 'R A♭',
  },
  saxophone: {
    'front-F': 'front F', bis: 'bis', 'side-Bb': 'side B♭', 'side-C': 'side C', 'side-E': 'side E', 'G#': 'G♯',
    'palm-D': 'palm D', 'palm-Eb': 'palm E♭', 'palm-F': 'palm F',
    'low-Eb': 'E♭', 'low-C': 'C', 'low-C#': 'C♯', 'low-B': 'B', 'low-Bb': 'B♭',
  },
};

const INK = '#1a1d23';
const OPEN = '#c2c7d0'; // light gray for un-pressed holes
const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif";

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Height of the tallest column this instrument's fingerings produce at a given
 *  width (used to leave enough room between systems). */
export function fingeringColumnHeight(instrumentId, width = 16, fingerings = []) {
  if (instrumentId === 'trombone') return width + 3;
  const slots = COLUMN_SLOTS[instrumentId] || ['L1', 'L2', 'L3', 'R1', 'R2', 'R3'];
  const top = TOP_KEY[instrumentId] ? 9 : 0;
  const chipKeys = Object.keys(CHIP_KEYS[instrumentId] || {});
  const maxChips = Math.max(0, ...fingerings.map(f => f.primary.elements.filter(e => chipKeys.includes(e)).length));
  const h = top + 6 + (slots.length - 1) * 10 + 8 + maxChips * 8;
  return Math.ceil(h * (width / 14));
}

/** SVG markup for one fingering column. Returns { svg, width, height, reach } in px. */
export function fingeringColumnSVG(instrumentId, elements = [], width = 16) {
  // Trombone: slide position number (circles can't represent a position)
  if (instrumentId === 'trombone') {
    const posEl = elements.find(e => e.startsWith('pos-'));
    const pos = posEl ? posEl.replace('pos-', '') : '–';
    const size = width + 3;
    return {
      width: size, height: size, reach: size / 2,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="${size}" height="${size}">`
        + `<circle cx="10" cy="10" r="8.5" fill="none" stroke="${INK}" stroke-width="1.1"/>`
        + `<text x="10" y="14" text-anchor="middle" font-size="12" font-weight="700" font-family="${FONT}" fill="${INK}">${esc(pos)}</text></svg>`,
    };
  }

  const slots = COLUMN_SLOTS[instrumentId] || ['L1', 'L2', 'L3', 'R1', 'R2', 'R3'];
  const set = new Set(elements);
  const side = SIDE_KEYS[instrumentId] || {};
  const top = TOP_KEY[instrumentId];
  const chips = Object.entries(CHIP_KEYS[instrumentId] || {}).filter(([k]) => set.has(k)).map(([, label]) => label);

  const r = 4, gap = 10, padY = 3;
  const hasSide = Object.keys(side).length > 0;
  const colX = 7;                     // centre of the main circles
  const w = hasSide ? 22 : 14;        // viewBox width (side levers need a little more)
  const topH = top ? 9 : 0;
  const mainH = padY * 2 + (slots.length - 1) * gap + r * 2;
  const chipH = 8;
  const h = topH + mainH + chips.length * chipH;
  const scale = width / 14;
  const parts = [];

  if (top) {
    if (set.has(top[0])) {
      parts.push(`<rect x="${colX - 6}" y="0.5" width="12" height="7" rx="1.5" fill="${INK}"/>`
        + `<text x="${colX}" y="6" text-anchor="middle" font-size="5.5" font-weight="700" font-family="${FONT}" fill="#fff">${esc(top[1])}</text>`);
    } else {
      parts.push(`<rect x="${colX - 6}" y="0.5" width="12" height="7" rx="1.5" fill="none" stroke="${OPEN}" stroke-width="0.8"/>`);
    }
  }
  slots.forEach((slot, i) => {
    const cy = topH + padY + r + i * gap;
    if (set.has(`${slot}-half`)) {
      parts.push(`<circle cx="${colX}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="1"/>`
        + `<path d="M ${colX} ${cy - r} A ${r} ${r} 0 0 1 ${colX} ${cy + r} Z" fill="${INK}"/>`);
    } else if (set.has(slot)) {
      parts.push(`<circle cx="${colX}" cy="${cy}" r="${r}" fill="${INK}"/>`);
    } else {
      parts.push(`<circle cx="${colX}" cy="${cy}" r="${r}" fill="none" stroke="${OPEN}" stroke-width="1.2"/>`);
    }
    const lever = Object.entries(side).find(([, [next]]) => next === slot);
    if (lever) {
      const on = set.has(lever[0]);
      parts.push(`<ellipse cx="${colX + r + 5}" cy="${cy + 2}" rx="2.6" ry="1.8" fill="${on ? INK : 'none'}" stroke="${on ? INK : OPEN}" stroke-width="0.9"><title>${esc(lever[1][1])} key</title></ellipse>`);
    }
  });
  // Recorder: bell closed against the knee (high C♯). Sits in the bottom padding, so the column keeps its size.
  if (set.has('bell')) parts.push(`<rect x="${colX - r}" y="${topH + mainH - 2.4}" width="${r * 2}" height="1.8" rx="0.9" fill="${INK}"/>`);
  chips.forEach((label, i) => {
    parts.push(`<text x="${colX}" y="${topH + mainH + i * chipH + 6}" text-anchor="middle" font-size="6" font-weight="700" font-family="${FONT}" fill="${INK}">${esc(label)}</text>`);
  });

  const pw = +(w * scale).toFixed(2), ph = +(h * scale).toFixed(2);
  // chip labels are centred on the column and can be wider than it ("palm E♭")
  const labelHalf = Math.max(0, ...chips.map(l => l.length * 6 * 0.62 / 2));
  return {
    width: pw, height: ph,
    reach: +(Math.max(colX, w - colX, labelHalf) * scale).toFixed(2), // px from centre to the furthest ink
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${pw}" height="${ph}" overflow="visible" role="img" aria-label="${esc(elements.join(' ') || 'all open')}">${parts.join('')}</svg>`,
  };
}

/** Every element id the column can show for an instrument (main holes, half-holes, side levers, register key, chips). */
export function drawableKeys(instrumentId) {
  if (instrumentId === 'trombone') return new Set(['pos-1', 'pos-2', 'pos-3', 'pos-4', 'pos-5', 'pos-6', 'pos-7']);
  const slots = COLUMN_SLOTS[instrumentId] || [];
  return new Set([
    ...slots, ...slots.map(k => `${k}-half`),
    ...Object.keys(SIDE_KEYS[instrumentId] || {}),
    ...(TOP_KEY[instrumentId] ? [TOP_KEY[instrumentId][0]] : []),
    ...Object.keys(CHIP_KEYS[instrumentId] || {}),
    ...(instrumentId === 'recorder' ? ['bell'] : []),
  ]);
}

/** x offset (px) of the main column's centre inside the drawn SVG, for centring under a notehead. */
export function fingeringColumnCentre(instrumentId, width = 16) {
  if (instrumentId === 'trombone') return (width + 3) / 2;
  return 7 * (width / 14);
}

