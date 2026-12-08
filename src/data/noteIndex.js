// Server-side index of every note page, by instrument: what the note picker (home, /fingerings) and the
// /fingerings lists print. Names and URLs come from src/lib/noteSlug.js only (primary spelling, chart order,
// lowest note first); nothing here reads the chart data's free text. Hidden instruments are left out.
import { VISIBLE_INSTRUMENTS, chartNameOf, labelOf } from './instruments';
import { getFingeringsForInstrument } from './loader';
import { canonicalNoteSlug, primaryWritten, spokenNote } from '@/lib/noteSlug';

// Music Specialist rulings (2026-12-08), shown under the note heading; flute has none.
export const PICKER_CAPTIONS = {
  recorder: 'Soprano recorder, English (Baroque) fingering.',
  'bb-trumpet': 'Notes are written pitch, as in your part.',
  'french-horn': 'Notes are written pitch, as in your part. These are F horn fingerings; on a double horn, keep the thumb valve up.',
  trombone: 'Notes are concert pitch in bass clef, as in your part.',
  euphonium: 'Notes are concert pitch in bass clef. Treble-clef baritone parts are written a ninth higher and are not charted here.',
  'bb-tuba': 'Notes are concert pitch in bass clef. Fingerings are for three-valve BB♭ tuba.',
};

/** [{ id, label, chartName, chartHref, caption, notes: [{ href, label: 'B♭4', spoken: 'B flat 4', pc }] }] */
export function noteIndex() {
  return VISIBLE_INSTRUMENTS.map(inst => {
    const seen = new Set();
    const notes = [];
    for (const f of getFingeringsForInstrument(inst.id)) {
      const slug = canonicalNoteSlug(f.note.midi, inst.id);
      if (seen.has(slug)) continue;
      seen.add(slug);
      const s = spokenNote(primaryWritten(f.note.midi, inst.id));
      notes.push({
        href: `/instruments/${inst.id}/${slug}`,
        label: s.symbolWithOctave,
        spoken: s.plainWithOctave,
        pc: ((f.note.midi % 12) + 12) % 12,
      });
    }
    return {
      id: inst.id,
      label: labelOf(inst),
      chartName: chartNameOf(inst),
      chartHref: `/instruments/${inst.id}`,
      caption: PICKER_CAPTIONS[inst.id] || null,
      notes,
    };
  });
}
