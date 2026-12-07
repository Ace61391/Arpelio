// Engrave an OSMD-loaded part as printable US Letter pages with a fingering
// column under every note.
//
//   setupEngraving(osmd, instrumentId, fingerings, display)   before render
//   engraveFingerings(osmd, { instrumentId, fingeringFor, title, instrumentName, fingerings, display, footnote })
//     -> { total, matched, pages, notes }
//
// display (optional) fades the support for sight-reading practice:
//   hints: 'all' (a column under every note), 'first' (only the first time each
//          note appears), 'none';  names: note name above each note (default true).
//   marks: false -> no per-note marks at all (rhythm sheets: no name, column or red n/a).
// footnote (optional): one line centred at the foot of every page, e.g. how to read the counts.
//
// Layout follows standard part-preparation practice (MOLA guidelines; Gould,
// "Behind Bars"): a 9 mm staff (parts use at least 7 mm; students read larger),
// 0.75 in side and 0.5 in top/bottom margins, bar numbers at system starts,
// the instrument name on page 1, and a running header and page number on later
// pages. The fingering rows are part of the engraving, so nothing may collide:
// see qa/js/engraving_lint.mjs, which checks every page for overlaps.

// relative path (same module as '@/lib/fingeringColumn') so plain node can import this file for tests
import { fingeringColumnHeight, fingeringColumnSVG, fingeringColumnCentre } from './fingeringColumn.js';

const PAGE_WIDTH_IN = 8.5;
const ZOOM = 0.7;                 // OSMD default staff space x 0.7 -> 9 mm staff on Letter
const S = 1 / ZOOM;               // our drawings are sized in OSMD user units; keep their printed size
const COLUMN_W = 14 * S;          // fingering column width (about 4.5 mm printed)
const LABEL_SIZE = 9 * S;         // note-name label (about 8 pt printed)
const LABEL_H = LABEL_SIZE + 4 * S;
const UNIT = 10;                  // OSMD unit -> SVG user units
const NS = 'http://www.w3.org/2000/svg';
const FONT = 'system-ui, -apple-system, Segoe UI, sans-serif';

// OSMD page width in units: container px / (10 * zoom)
const unitsPerInch = (osmd) => (osmd.GraphicSheet?.MusicPages?.[0]?.PositionAndShape?.Size?.width || 96) / PAGE_WIDTH_IN;

/** Minimum centre-to-centre distance between neighbouring columns (no touching). */
// (each column's own width is added per note pair in engraveFingerings; this is the floor, which also keeps note names apart)
function minColumnPitch() {
  return COLUMN_W * 1.15;
}

const DEFAULT_DISPLAY = { hints: 'all', names: true };

/**
 * display with defaults filled in. marks: false (rhythm sheets) means no per-note
 * marks at all: no note names, no columns and no red "n/a" for notes without a
 * fingering; layout then reserves no fingering row (as hints 'none', names false).
 */
export function resolveDisplay(display) {
  const d = { ...DEFAULT_DISPLAY, ...display };
  return d.marks === false ? { ...d, hints: 'none', names: false } : d;
}

/** Height of the row drawn under each system (note names + fingering columns). */
function blockHeight(instrumentId, fingerings, { hints, names }) {
  return (names ? LABEL_H : 0) + (hints === 'none' ? 0 : fingeringColumnHeight(instrumentId, COLUMN_W, fingerings));
}

/** Engraving rules; call after osmd.load() and before the first render. */
export function setupEngraving(osmd, instrumentId, fingerings = [], display = DEFAULT_DISPLAY) {
  osmd.zoom = ZOOM;
  const upi = 96 / PAGE_WIDTH_IN; // page width in units is 672 px / (10 * 0.7) = 96
  const blockUnits = blockHeight(instrumentId, fingerings, resolveDisplay(display)) / UNIT;
  const r = osmd.EngravingRules;
  r.MinNoteDistance = Math.max(r.MinNoteDistance || 2, (minColumnPitch() + 4) / UNIT);
  // room under every system for its fingering row, plus slurs/ledger notes OSMD's skyline misses
  r.MinSkyBottomDistBetweenSystems = blockUnits + 4;
  r.RenderMeasureNumbersOnlyAtSystemStart = true;
  r.PageLeftMargin = 0.75 * upi;
  r.PageRightMargin = 0.75 * upi;
  r.PageTopMargin = 0.75 * upi;               // leaves room for the running header on pages 2+
  r.PageBottomMargin = 0.5 * upi + blockUnits + 2; // the last row of fingerings stays on the sheet
  r.SheetTitleHeight = 4;
  r.StaffLineWidth = 0.12;
}

// Spell an OSMD pitch exactly as engraved, e.g. "Eb5".
const LETTER = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };
function spellPitch(pitch) {
  const letter = LETTER[pitch.FundamentalNote ?? 0] ?? 'C';
  const alter = pitch.AccidentalHalfTones ?? 0;
  const acc = alter > 0 ? '#'.repeat(alter) : 'b'.repeat(-alter);
  return `${letter}${acc}${(pitch.Octave ?? 0) + 3}`; // OSMD octave -> scientific
}

// "F#4" -> "F♯", "Bb3" -> "B♭"
export function prettyNoteName(n) {
  const m = /^([A-G])(#{1,2}|b{1,2})?/.exec(n);
  if (!m) return n;
  return m[1] + ({ '#': '♯', '##': '𝄪', b: '♭', bb: '𝄫' }[m[2] || ''] || '');
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Every note that gets a fingering, in page-SVG user coordinates. Walks the
 *  graphical measures (the playback cursor stops early on multi-bar rests). */
function collectNotes(osmd) {
  const out = [];
  for (const row of osmd.GraphicSheet?.MeasureList || []) {
    for (const gm of row || []) {
      const system = gm?.ParentMusicSystem;
      if (!system) continue;
      for (const se of gm.staffEntries || []) {
        for (const gve of se.graphicalVoiceEntries || []) {
          const gn = (gve.notes || [])[0]; // single-line parts: one column per chord
          const sn = gn?.sourceNote;
          if (!sn || sn.isRest() || sn.IsGraceNote) continue;
          const tie = sn.NoteTie; // tied continuation: held, not re-fingered
          if (tie && tie.StartNote && tie.StartNote !== sn) continue;
          const pitch = sn.Pitch;
          const el = pitch && gn.getSVGGElement?.();
          if (!el?.ownerSVGElement) continue;
          const bb = (el.querySelector('.vf-notehead') || el).getBBox();
          out.push({ svg: el.ownerSVGElement, system, writtenNote: spellPitch(pitch), x: bb.x + bb.width / 2, noteBottom: bb.y + bb.height });
        }
      }
    }
  }
  return out;
}

/** y of each system's fingering row: below everything drawn for that system.
 *  OSMD's bounds include dynamics but not slurs, so the drawn ink is measured too. */
function rowBaselines(notes) {
  const base = new Map();
  for (const o of notes) {
    const ps = o.system.PositionAndShape;
    const sysBottom = (ps.AbsolutePosition.y + ps.BorderMarginBottom) * UNIT;
    base.set(o.system, Math.max(base.get(o.system) ?? 0, sysBottom, o.noteBottom));
  }
  const systemsBySvg = new Map();
  for (const o of notes) {
    if (!systemsBySvg.has(o.svg)) systemsBySvg.set(o.svg, new Set());
    systemsBySvg.get(o.svg).add(o.system);
  }
  for (const [svg, systems] of systemsBySvg) {
    const boxes = [];
    for (const e of svg.querySelectorAll('path, text, rect, line, polygon, ellipse, circle')) {
      if (e.closest('.arpelio-overlay')) continue;
      try { const b = e.getBBox(); if (b.width || b.height) boxes.push(b); } catch { /* not rendered */ }
    }
    for (const sys of systems) {
      const top = sys.PositionAndShape.AbsolutePosition.y * UNIT;
      const staffBottom = top + 4 * UNIT;
      let bottom = base.get(sys);
      // ink that starts within this staff's reach (slurs, ties, stems, ledger notes);
      // things starting further down belong to the next system (its bar number)
      for (const b of boxes) {
        if (b.y >= top - UNIT && b.y <= staffBottom + 3 * UNIT && b.y + b.height < staffBottom + 26 * UNIT) {
          bottom = Math.max(bottom, b.y + b.height);
        }
      }
      base.set(sys, bottom);
    }
  }
  return base;
}

function placeRows(notes) {
  const base = rowBaselines(notes);
  for (const o of notes) o.y = base.get(o.system) + 0.8 * UNIT;
  return notes;
}

function overlayLayer(svg) {
  let layer = svg.querySelector(':scope > g.arpelio-overlay');
  if (!layer) {
    layer = document.createElementNS(NS, 'g');
    layer.setAttribute('class', 'arpelio-overlay');
    svg.appendChild(layer);
  }
  return layer;
}

function drawColumn(layer, o, instrumentId, fingering, { column = true, names = true } = {}) {
  if (fingering && !column && !names) return;
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'arpelio-fingering');
  g.setAttribute('transform', `translate(${o.x.toFixed(1)},${o.y.toFixed(1)})`);
  const label = `<text x="0" y="${LABEL_SIZE}" text-anchor="middle" font-size="${LABEL_SIZE.toFixed(1)}" font-weight="700" fill="#3a3f4a" font-family="${FONT}">`;
  if (fingering) {
    const name = names ? `${label}${esc(prettyNoteName(o.writtenNote))}</text>` : '';
    let col = '';
    if (column) {
      const cx = fingeringColumnCentre(instrumentId, COLUMN_W);
      col = fingeringColumnSVG(instrumentId, fingering.primary.elements, COLUMN_W).svg
        .replace('<svg ', `<svg x="${(-cx).toFixed(1)}" y="${(names ? LABEL_H : 0).toFixed(1)}" `);
    }
    g.innerHTML = name + col;
  } else {
    g.innerHTML = `${label.replace('#3a3f4a', '#c0392b')}${esc(prettyNoteName(o.writtenNote))}</text>`
      + `<text x="0" y="${(LABEL_H + LABEL_SIZE).toFixed(1)}" text-anchor="middle" font-size="${(LABEL_SIZE * 0.85).toFixed(1)}" fill="#c0392b" font-family="${FONT}">n/a</text>`;
    g.appendChild(Object.assign(document.createElementNS(NS, 'title'), { textContent: 'Outside this instrument’s fingering chart' }));
  }
  layer.appendChild(g);
}

/** Running header (title, instrument) and page number on pages 2+ (MOLA). */
function drawPageHeaders(osmd, svgs, title, instrumentName) {
  const upi = unitsPerInch(osmd);
  const size = 9 * S;
  svgs.forEach((svg, i) => {
    if (i === 0) return;
    const vb = svg.viewBox.baseVal;
    const y = 0.45 * upi * UNIT;
    const left = 0.75 * upi * UNIT, right = vb.width - left;
    const head = [title, instrumentName].filter(Boolean).join(' — ');
    overlayLayer(svg).insertAdjacentHTML('beforeend',
      `<g class="arpelio-header"><text x="${left.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size.toFixed(1)}" font-style="italic" fill="#1a1d23" font-family="Georgia, 'Times New Roman', serif">${esc(head)}</text>`
      + `<text x="${right.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="end" font-size="${size.toFixed(1)}" fill="#1a1d23" font-family="Georgia, 'Times New Roman', serif">${i + 1}</text></g>`);
  });
}

/**
 * The footnote line for one page (SVG markup): centred, 0.3 in above the bottom
 * edge, about 8 pt, in the running header's font. width/height: the page SVG's
 * viewBox; upi: OSMD units per inch.
 */
export function footnoteSVG(text, { width, height, upi }) {
  const y = height - 0.3 * upi * UNIT;
  return `<g class="arpelio-footnote"><text x="${(width / 2).toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="${(8 * S).toFixed(1)}" fill="#4a5060" font-family="Georgia, 'Times New Roman', serif">${esc(text)}</text></g>`;
}

/** The footnote on every page (inside the page SVG, so it prints on the same sheet). */
function drawFootnotes(osmd, svgs, text) {
  const upi = unitsPerInch(osmd);
  for (const svg of svgs) {
    const vb = svg.viewBox.baseVal;
    overlayLayer(svg).insertAdjacentHTML('beforeend', footnoteSVG(text, { width: vb.width, height: vb.height, upi }));
  }
}

/**
 * Render, space so no two columns touch, then draw columns and page headers.
 * Optional, off by default: display.marks === false (no per-note marks; fingeringFor
 * may then be omitted) and footnote (a line at the foot of every page).
 */
export function engraveFingerings(osmd, { instrumentId, fingeringFor, title, instrumentName, fingerings = [], display = DEFAULT_DISPLAY, footnote = '' }) {
  const { hints, names, marks } = resolveDisplay(display);
  const fingeringOf = fingeringFor || (() => null);
  const blockH = blockHeight(instrumentId, fingerings, { hints, names });
  // which notes get a column: every note, or only the first time each pitch appears
  const seen = new Set();
  const columnFor = o => {
    if (hints === 'none') return false;
    if (hints === 'all') return true;
    if (seen.has(o.writtenNote)) return false;
    seen.add(o.writtenNote);
    return true;
  };
  const pitch = hints === 'none' ? (names ? LABEL_SIZE * 1.6 : 0) : minColumnPitch();
  const r = osmd.EngravingRules;
  osmd.render();
  let notes = collectNotes(osmd);
  // Centre-to-centre room two neighbouring columns need: the right-hand reach of
  // one plus the left-hand reach of the next (the recorder thumb hole only sticks
  // out to the left; sax palm-key chips are wide on both sides).
  const extent = new Map();
  const extentOf = o => {
    if (!extent.has(o.writtenNote)) {
      const f = hints === 'none' ? null : fingeringOf(o.writtenNote);
      extent.set(o.writtenNote, f ? fingeringColumnSVG(instrumentId, f.primary.elements, COLUMN_W) : { left: pitch / 2, right: pitch / 2 });
    }
    return extent.get(o.writtenNote);
  };
  // VexFlow packs beamed 16ths tighter than a column is wide: widen and re-render
  for (let attempt = 0; attempt < 5; attempt++) {
    let worst = null;
    for (let i = 1; i < notes.length; i++) {
      if (notes[i].system !== notes[i - 1].system) continue;
      const gap = notes[i].x - notes[i - 1].x;
      const need = Math.max(pitch, extentOf(notes[i - 1]).right + extentOf(notes[i]).left + 2);
      if (gap < need && (!worst || gap / need < worst.gap / worst.need)) worst = { gap, need };
    }
    if (!worst) break;
    r.VoiceSpacingMultiplierVexflow = (r.VoiceSpacingMultiplierVexflow || 0.85) * Math.min(1.6, (worst.need + 2) / Math.max(8, worst.gap));
    osmd.render();
    notes = collectNotes(osmd);
  }
  placeRows(notes);
  // A row pushed down by low slurs or ledger notes must still clear the bottom
  // margin; if one does not, reserve more space at the page foot and re-render.
  const safeBottom = svg => svg.viewBox.baseVal.height - 0.5 * unitsPerInch(osmd) * UNIT;
  for (let attempt = 0; attempt < 3; attempt++) {
    const overflow = Math.max(0, ...notes.map(o => o.y + blockH - safeBottom(o.svg)));
    if (overflow <= 0) break;
    r.PageBottomMargin += overflow / UNIT + 1;
    osmd.render();
    notes = placeRows(collectNotes(osmd));
  }

  let matched = 0;
  for (const o of notes) {
    const fingering = fingeringOf(o.writtenNote);
    if (fingering) matched++;
    if (marks !== false) drawColumn(overlayLayer(o.svg), o, instrumentId, fingering, { column: columnFor(o), names });
  }
  const svgs = [...osmd.container.querySelectorAll(':scope svg')].filter(s => !s.parentElement.closest('svg'));
  // The first system is never numbered (it is bar 1, or a pickup "bar 0").
  svgs[0]?.querySelector('.measure-number')?.remove();
  drawPageHeaders(osmd, svgs, title, instrumentName);
  if (footnote) drawFootnotes(osmd, svgs, footnote);
  return {
    total: notes.length, matched, pages: svgs.length,
    // where each note sits, in order, for a playback highlight
    notes: notes.map(o => ({ svg: o.svg, x: o.x, top: o.system.PositionAndShape.AbsolutePosition.y * UNIT - 2 * UNIT, bottom: o.y + blockH })),
  };
}
