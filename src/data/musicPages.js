// Server-side glue for the note, scale and first-five pages: which instruments have pages, their data, and
// the names pages print. Music facts come from src/lib; this file only looks things up and words them.
// The libraries do not filter hidden instruments (clarinet, saxophone): everything here does.
import { INSTRUMENTS } from './instruments';
import { getInstrumentData } from './loader';
import { NON_BAND_INSTRUMENTS } from '@/lib/concertChart';
import { availableScales } from '@/lib/scales';
import { transpositionInterval } from '@/lib/noteSlug';

export const PAGE_INSTRUMENTS = INSTRUMENTS.filter(i => !i.hidden);
export const BAND_INSTRUMENTS = PAGE_INSTRUMENTS.filter(i => !NON_BAND_INSTRUMENTS.includes(i.id));

/** { inst, meta, fingerings } for a visible instrument, or null (unknown or hidden). */
export function pageInstrument(id) {
  const inst = PAGE_INSTRUMENTS.find(i => i.id === id);
  const data = inst ? getInstrumentData(id) : null;
  if (!inst || !data) return null;
  return { inst, meta: data.instrument, fingerings: data.fingerings };
}

/** Name for titles: "Trumpet", "French Horn", "Tuba". */
export const titleName = inst => inst.shortName;
/** Name inside a sentence: "trumpet", "French horn". */
export const sentenceName = inst => (inst.id === 'french-horn' ? 'French horn' : inst.shortName.toLowerCase());
/** Name at the start of a sentence: "Trumpet", "French horn". */
export const startName = inst => { const s = sentenceName(inst); return s[0].toUpperCase() + s.slice(1); };

/** The one test for "this instrument transposes", used by every page: the library's transposition interval
 *  (null at concert pitch; noteFacts and scaleFor use the same offset). Recorder is at concert pitch in the data. */
export const isTransposing = meta => transpositionInterval(meta.concert_pitch_offset) !== null;
export const isBand = id => !NON_BAND_INSTRUMENTS.includes(id);

/** First letter upper-case: register names are cased differently across the data files. */
export const capitalise = s => (s ? String(s)[0].toUpperCase() + String(s).slice(1) : s);

/** Comma-separated note list for a URL parameter, '#' encoded. */
export const notesParam = names => names.map(n => encodeURIComponent(n)).join(',');

/** 'B♭ major' -> 'B♭' (the key names in src/lib/scales.js end in " major"). */
export const keyTonic = key => key.name.replace(/ major$/, '');

/** Every scale page: [{ inst, meta, fingerings, scales: availableScales(...) }] for visible instruments, in INSTRUMENTS order. */
export function scalePages() {
  return PAGE_INSTRUMENTS.map(inst => {
    const p = pageInstrument(inst.id);
    return { inst, meta: p.meta, fingerings: p.fingerings, scales: availableScales(p.meta, p.fingerings) };
  });
}

/** Short label of one scale for link lists: "Concert B♭ major (written C major)" or "B♭ major". */
export const scaleLabel = (meta, s) => (isTransposing(meta)
  ? `Concert ${s.concertKey.name} (written ${s.writtenKey.name})`
  : s.concertKey.name);
