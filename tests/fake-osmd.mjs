// Fake OSMD sheet + fake SVG DOM for engraveFingerings tests (not a test file itself).
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
// ---------------------------------------------------------------- fake DOM

export class El {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; this.innerHTML = ''; this.html = []; this.textContent = ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  appendChild(c) { this.children.push(c); c.parent = this; return c; }
  insertAdjacentHTML(_, h) { this.html.push(h); }
  get outer() {
    const a = Object.entries(this.attrs).map(([k, v]) => ` ${k}="${v}"`).join('');
    return `<${this.tag}${a}>${this.innerHTML}${this.children.map(c => c.outer).join('')}${this.html.join('')}${this.textContent}</${this.tag}>`;
  }
}
globalThis.document = { createElementNS: (_, tag) => new El(tag) };

const UNIT = 10;
function fakeSvg() {
  const svg = new El('svg');
  svg.viewBox = { baseVal: { width: 960, height: 1242 } };
  svg.parentElement = { closest: () => null };
  svg.querySelectorAll = () => [];
  svg.querySelector = sel => (sel === ':scope > g.arpelio-overlay' ? svg.children.find(c => c.attrs.class === 'arpelio-overlay') || null : null);
  return svg;
}

const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** systems: [[ 'C4', 'Eb4', null (rest), ... ] per system], pages of 2 systems. */
export function fakeOsmd(systems) {
  const svgs = [];
  const MeasureList = [];
  systems.forEach((notes, si) => {
    if (si % 2 === 0) svgs.push(fakeSvg());
    const svg = svgs[svgs.length - 1];
    const system = { PositionAndShape: { AbsolutePosition: { y: 10 + (si % 2) * 30 }, BorderMarginBottom: 6 } };
    const staffEntries = notes.map((n, i) => {
      const m = n && /^([A-G])(#|b)?(\d)$/.exec(n);
      const sourceNote = {
        isRest: () => !n, IsGraceNote: false, NoteTie: null,
        Pitch: m ? { FundamentalNote: LETTER_PC[m[1]], AccidentalHalfTones: m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0, Octave: Number(m[3]) - 3 } : null,
      };
      const head = { getBBox: () => ({ x: 100 + i * 40, y: system.PositionAndShape.AbsolutePosition.y * UNIT + 20, width: 12, height: 9 }) };
      const el = { ownerSVGElement: svg, querySelector: () => head, getBBox: head.getBBox };
      return { graphicalVoiceEntries: [{ notes: [{ sourceNote, getSVGGElement: () => el }] }] };
    });
    MeasureList.push([{ ParentMusicSystem: system, staffEntries }]);
  });
  return {
    EngravingRules: {},
    render() {},
    GraphicSheet: { MeasureList, MusicPages: [{ PositionAndShape: { Size: { width: 96 } } }] },
    container: { querySelectorAll: () => svgs },
    svgs,
  };
}

const fluteFingerings = JSON.parse(readFileSync(new URL('../src/data/flute.json', import.meta.url))).fingerings;
const byName = new Map(fluteFingerings.map(f => [f.note.written, f]));
export const SYSTEMS = [['C4', 'D4', null, 'E4', 'F#4'], ['G4', 'A#4', 'C8', 'D4'], ['B4', 'C5', 'C5'], ['D#4']];

export function run(engrave, opts = {}) {
  const osmd = fakeOsmd(SYSTEMS);
  engrave.setupEngraving(osmd, 'flute', fluteFingerings, opts.display);
  const res = engrave.engraveFingerings(osmd, {
    instrumentId: 'flute', fingeringFor: n => byName.get(n) || null,
    title: 'Sight-Reading — Flute', instrumentName: 'Sheet K7Q2M', fingerings: fluteFingerings, ...opts,
  });
  const drawn = osmd.svgs.map(s => s.outer).join('\n');
  const notes = res.notes.map(({ x, top, bottom }) => [x, top, bottom].map(v => +v.toFixed(3)));
  return { osmd, res, drawn, notes, rules: { ...osmd.EngravingRules } };
}
export const sha = s => createHash('sha256').update(s).digest('hex').slice(0, 16);


/** Short hashes of everything the engraver produced for one run. */
export function fingerprint(engrave, opts) {
  const r = run(engrave, opts);
  return { drawn: sha(r.drawn), notes: sha(JSON.stringify(r.notes)), rules: sha(JSON.stringify(r.rules)), total: r.res.total, matched: r.res.matched, pages: r.res.pages };
}
