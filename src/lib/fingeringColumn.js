// Compact vertical fingering column printed under each note on the import page.
//
// Same visual language as the chart diagrams (src/components/diagrams, colours
// from diagramStyle.js): the instrument body drawn behind the keys, open keys
// white with an ink outline, pressed keys filled. Each column is the chart
// diagram turned upright (mouthpiece at the top) and shrunk to fit under a note:
//   * recorder: thumb hole beside the body above hole 1, a divider between the
//     hands, holes 6 and 7 as pairs (larger on the left), bell bar for high C♯;
//   * flute: thumb keys (B♭, B) beside L1-L2, G♯ lever beside L3, B♭ lever and
//     trill keys beside the right hand, E♭ after R3, foot keys under the tube;
//   * valves: three numbered pistons; trombone: the numbered slide position.
// Every key that changes the note must be visible, or two notes look identical,
// so keys a compact drawing has no room for (clarinet and sax side, palm and
// pinky keys) are shown as small labelled chips under the column when pressed.
//
// fingeringColumnSVG() returns plain SVG markup so the score page can draw the
// columns inside the engraved (printable) SVG pages.

import { INK, EDGE, SOFT } from '../components/diagrams/diagramStyle.js';

const VALVES = ['valve-1', 'valve-2', 'valve-3'];
const LAYOUT = {
  recorder:     { colX: 11.4, w: 17.6, slots: ['L1', 'L2', 'L3', 'R1', 'R2'], pairs: ['R3', 'R4'], divideAfter: 2, thumb: 'side' },
  flute:        { colX: 10, w: 20, slots: ['L1', 'L2', 'L3', 'R1', 'R2', 'R3'], divideAfter: 2, flute: true },
  clarinet:     { colX: 7, w: 14, slots: ['thumb', 'L1', 'L2', 'L3', 'R1', 'R2', 'R3'], divideAfter: 3 },
  saxophone:    { colX: 7, w: 14, slots: ['L1', 'L2', 'L3', 'R1', 'R2', 'R3'], divideAfter: 2 },
  'bb-trumpet': { colX: 7, w: 14, valves: true },
  'french-horn':{ colX: 7, w: 14, valves: true },
  euphonium:    { colX: 7, w: 14, valves: true },
  'bb-tuba':    { colX: 7, w: 14, valves: true },
};

// thumb register/octave key, drawn above the column
const TOP_KEY = {
  clarinet: ['register', 'R'],
  saxophone: ['octave', '8va'],
};

// Flute keys around the tube: [data id, side (-1 left, +1 right), y offset from a main key, shape]
const FLUTE_SIDE = [
  ['Bb', -1, ['L1', -2], 'thumbBb'],
  ['thumb', -1, ['L1', 5.5], 'thumbB'],
  ['G#', 1, ['L3', -2], 'lever'],
  ['Bb-lever', -1, ['R1', -4.5], 'oval'],
  ['D-trill', -1, ['R1', 4.5], 'oval'],
  ['D#-trill', -1, ['R2', 4.5], 'oval'],
  ['Eb', 1, ['R3', 3], 'lever'],
];
const FLUTE_FOOT = ['C#', 'C', 'B']; // side by side under the tube, C♯ nearest the player

// other keys, shown as chips under the column only when pressed (in this order)
// Ids follow src/components/diagrams/keymaps.mjs (tests check every charted key is drawable).
const CHIP_KEYS = {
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

const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const R = 3.8;      // main hole radius
const GAP = 9.5;    // centre-to-centre between main holes
const STROKE = 1.1; // key outline

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const keyStyle = on => `fill="${on ? INK : '#fff'}" stroke="${INK}" stroke-width="${STROKE}"`;
const bodyStyle = `fill="${SOFT}" stroke="${EDGE}" stroke-width="0.8"`;
const circle = (cx, cy, r, on) => `<circle cx="${cx}" cy="${cy}" r="${r}" ${keyStyle(on)}/>`;
// upper half filled: a pinched thumb / half-covered hole, as on the chart diagrams
const halfCircle = (cx, cy, r) => circle(cx, cy, r, false)
  + `<path d="M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy} Z" fill="${INK}" stroke="${INK}" stroke-width="${STROKE}" stroke-linejoin="round"/>`;

function trombone(elements, width) {
  const posEl = elements.find(e => e.startsWith('pos-'));
  const pos = posEl ? posEl.replace('pos-', '') : '–';
  const size = width + 3;
  return {
    width: size, height: size, left: size / 2, right: size / 2, centre: size / 2,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="${size}" height="${size}" role="img" aria-label="slide position ${esc(pos)}">`
      + `<circle cx="10" cy="10" r="8.6" fill="${posEl ? INK : '#fff'}" stroke="${INK}" stroke-width="1.4"/>`
      + `<text x="10" y="14.2" text-anchor="middle" font-size="12" font-weight="700" font-family="${FONT}" fill="${posEl ? '#fff' : INK}">${esc(pos)}</text></svg>`,
  };
}

function valves(set) {
  const parts = [];
  const r = 5.6, gap = 12.6, top = 1;
  parts.push(`<rect x="2.5" y="${top + 1}" width="9" height="${2 * gap + 2 * r - 2}" rx="4.5" ${bodyStyle}/>`);
  VALVES.forEach((v, i) => {
    const on = set.has(v);
    const cy = top + r + i * gap;
    parts.push(circle(7, cy, r, on)
      + `<text x="7" y="${cy + 2.7}" text-anchor="middle" font-size="7.6" font-weight="700" font-family="${FONT}" fill="${on ? '#fff' : INK}">${i + 1}</text>`);
  });
  return { parts, h: top + 2 * r + 2 * gap + 2 };
}

function holes(layout, set, y0) {
  const { colX, slots, pairs = [], divideAfter } = layout;
  const parts = [];
  const ys = {};
  let y = y0 + 3 + R;
  slots.forEach((slot, i) => {
    ys[slot] = y;
    y += GAP + (i === divideAfter ? 3 : 0);
  });
  pairs.forEach(slot => { ys[slot] = y - 1; y += GAP - 1.5; });
  const bodyTop = y0, bodyBottom = Math.max(...Object.values(ys)) + R + 2;

  // body behind the keys
  if (layout.thumb === 'side') {
    // recorder: beak, body, flared foot
    parts.push(`<path d="M${colX - 3} ${bodyTop - 3} Q${colX} ${bodyTop - 4.5} ${colX + 3} ${bodyTop - 3} L${colX + 5} ${bodyTop + 1} H${colX - 5} Z" ${bodyStyle}/>`);
    parts.push(`<path d="M${colX - 5} ${bodyTop + 1} H${colX + 5} L${colX + 4.7} ${bodyBottom} L${colX + 6} ${bodyBottom + 3} H${colX - 6} L${colX - 4.7} ${bodyBottom} Z" ${bodyStyle}/>`);
  } else {
    parts.push(`<rect x="${colX - 5}" y="${bodyTop}" width="10" height="${bodyBottom - bodyTop}" rx="5" ${bodyStyle}/>`);
  }
  // divider between the hands
  if (divideAfter != null && slots[divideAfter + 1]) {
    const dy = (ys[slots[divideAfter]] + ys[slots[divideAfter + 1]]) / 2;
    parts.push(`<path d="M${colX - 4.5} ${dy} H${colX + 4.5}" stroke="${INK}" stroke-width="0.9" stroke-linecap="round"/>`);
  }
  // recorder thumb hole: beside the body, a little above hole 1
  if (layout.thumb === 'side') {
    const ty = ys[slots[0]] - 2.5;
    parts.push(`<path d="M${3 + 2.6} ${ty} H${colX - 5}" stroke="${EDGE}" stroke-width="0.7" stroke-dasharray="1 1"/>`);
    parts.push(set.has('thumb-half') ? halfCircle(3, ty, 2.6) : circle(3, ty, 2.6, set.has('thumb')));
  }
  for (const slot of slots) {
    parts.push(set.has(`${slot}-half`) ? halfCircle(colX, ys[slot], R) : circle(colX, ys[slot], R, set.has(slot)));
  }
  // recorder holes 6 and 7: a pair, the larger on the left; a half-hole covers the larger one
  for (const slot of pairs) {
    const full = set.has(slot), half = set.has(`${slot}-half`);
    parts.push(circle(colX - 2.2, ys[slot] + 0.6, 2.5, full || half) + circle(colX + 2.9, ys[slot] - 0.6, 2, full));
  }
  return { parts, ys, bottom: bodyBottom + (layout.thumb === 'side' ? 3 : 0) };
}

function fluteKeys(layout, set, ys, bottom) {
  const { colX } = layout;
  const parts = [];
  for (const [id, side, [anchor, dy], shape] of FLUTE_SIDE) {
    const on = set.has(id);
    const x = colX + side * 7.6;
    const y = ys[anchor] + dy;
    if (shape === 'thumbBb') parts.push(`<rect x="${x - 2}" y="${y - 2}" width="4" height="4" rx="1.6" ${keyStyle(on)}/>`);
    else if (shape === 'thumbB') parts.push(`<rect x="${x - 2}" y="${y - 3.8}" width="4" height="9" rx="2" ${keyStyle(on)}/>`);
    else if (shape === 'oval') parts.push(`<ellipse cx="${x}" cy="${y}" rx="2.2" ry="1.5" ${keyStyle(on)}/>`);
    else parts.push(`<rect x="${x - 2}" y="${y - 3}" width="4" height="6" rx="2" ${keyStyle(on)} transform="rotate(-18 ${x} ${y})"/>`);
  }
  // foot keys side by side under the tube
  const fy = bottom + 2.5;
  FLUTE_FOOT.forEach((id, i) => {
    const x = colX - 6 + i * 6;
    parts.push(`<rect x="${x - 2.4}" y="${fy}" width="4.8" height="3.2" rx="1.6" ${keyStyle(set.has(id))}/>`);
  });
  return { parts, bottom: fy + 4 };
}

/** SVG markup for one fingering column. Returns { svg, width, height, centre, left, right } in px;
 *  left/right are how far ink reaches either side of the centre (for spacing notes). */
export function fingeringColumnSVG(instrumentId, elements = [], width = 16) {
  if (instrumentId === 'trombone') return trombone(elements, width);
  const layout = LAYOUT[instrumentId] || LAYOUT.saxophone;
  const set = new Set(elements);
  const top = TOP_KEY[instrumentId];
  const chips = Object.entries(CHIP_KEYS[instrumentId] || {}).filter(([k]) => set.has(k)).map(([, label]) => label);
  const { colX, w } = layout;
  const parts = [];

  let y = 0;
  if (top) {
    const on = set.has(top[0]);
    parts.push(`<rect x="${colX - 6}" y="0.5" width="12" height="7" rx="2" ${keyStyle(on)}/>`
      + `<text x="${colX}" y="6" text-anchor="middle" font-size="5.5" font-weight="700" font-family="${FONT}" fill="${on ? '#fff' : INK}">${esc(top[1])}</text>`);
    y = 10;
  } else if (layout.thumb === 'side') {
    y = 5; // room for the recorder beak
  }

  let bottom;
  if (layout.valves) {
    const v = valves(set);
    parts.push(...v.parts);
    bottom = v.h;
  } else {
    const hl = holes(layout, set, y);
    parts.push(...hl.parts);
    bottom = hl.bottom;
    if (layout.flute) {
      const fk = fluteKeys(layout, set, hl.ys, bottom);
      parts.push(...fk.parts);
      bottom = fk.bottom;
    }
    // recorder: bell closed against the knee (high C♯)
    if (layout.thumb === 'side') {
      if (set.has('bell')) parts.push(`<rect x="${colX - 6}" y="${bottom + 1}" width="12" height="2.2" rx="1.1" fill="${INK}"/>`);
      bottom += 4;
    }
  }

  const chipH = 8;
  chips.forEach((label, i) => {
    parts.push(`<text x="${colX}" y="${bottom + 1 + i * chipH + 6}" text-anchor="middle" font-size="6" font-weight="700" font-family="${FONT}" fill="${INK}">${esc(label)}</text>`);
  });
  const h = bottom + (chips.length ? 2 + chips.length * chipH : 1);

  const scale = width / 14;
  const pw = +(w * scale).toFixed(2), ph = +(h * scale).toFixed(2);
  // chip labels are centred on the column and can be wider than it ("palm E♭")
  const labelHalf = Math.max(0, ...chips.map(l => l.length * 6 * 0.62 / 2));
  return {
    width: pw, height: ph,
    centre: +(colX * scale).toFixed(2),
    left: +(Math.max(colX, labelHalf) * scale).toFixed(2),
    right: +(Math.max(w - colX, labelHalf) * scale).toFixed(2),
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${pw}" height="${ph}" overflow="visible" role="img" aria-label="${esc(elements.join(' ') || 'all open')}">${parts.join('')}</svg>`,
  };
}

/** Height of the tallest column this instrument's fingerings produce at a given
 *  width (used to leave enough room between systems). */
export function fingeringColumnHeight(instrumentId, width = 16, fingerings = []) {
  const all = [[], ...fingerings.map(f => f.primary.elements)];
  return Math.ceil(Math.max(...all.map(els => fingeringColumnSVG(instrumentId, els, width).height)));
}

/** Every element id the column can show for an instrument (main holes, half-holes, side keys, register key, chips). */
export function drawableKeys(instrumentId) {
  if (instrumentId === 'trombone') return new Set(['pos-1', 'pos-2', 'pos-3', 'pos-4', 'pos-5', 'pos-6', 'pos-7']);
  const layout = LAYOUT[instrumentId];
  if (!layout) return new Set();
  if (layout.valves) return new Set(VALVES);
  const holesAll = [...layout.slots, ...(layout.pairs || [])];
  return new Set([
    ...holesAll, ...holesAll.map(k => `${k}-half`),
    ...(layout.thumb === 'side' ? ['thumb', 'thumb-half', 'bell'] : []),
    ...(layout.flute ? [...FLUTE_SIDE.map(k => k[0]), ...FLUTE_FOOT] : []),
    ...(TOP_KEY[instrumentId] ? [TOP_KEY[instrumentId][0]] : []),
    ...Object.keys(CHIP_KEYS[instrumentId] || {}),
  ]);
}

/** x offset (px) of the main column's centre inside the drawn SVG, for centring under a notehead. */
export function fingeringColumnCentre(instrumentId, width = 16) {
  if (instrumentId === 'trombone') return (width + 3) / 2;
  return (LAYOUT[instrumentId] || LAYOUT.saxophone).colX * (width / 14);
}
