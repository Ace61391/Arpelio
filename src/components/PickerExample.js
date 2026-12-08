import FingeringDiagram from './FingeringDiagram';
import { STRETCH } from './stretch';
import { getFingeringsForInstrument } from '@/data/loader';
import { canonicalNoteSlug, primaryWritten, spokenNote, parseNote } from '@/lib/noteSlug';
import { fingeringSentence } from '@/lib/fingeringWords';

// The note picker's empty state on home (design review v46 M1, principle 30): one real answer, a flute G4
// fingering exactly as its note page shows it (the chart's primary fingering, its shorthand and its sentence),
// as a link to that page. Server component; the diagram is aria-hidden and the sentence is its text alternative.
const INSTRUMENT = 'flute';
const NAME = 'Flute';
const NOTE = 'G4'; // Music Specialist: a note with one standard fingering (not B♭, where teachers differ)

export default function PickerExample() {
  const midi = parseNote(NOTE).midi;
  const f = getFingeringsForInstrument(INSTRUMENT).find(x => x.note.midi === midi);
  if (!f) return null;
  const href = `/instruments/${INSTRUMENT}/${canonicalNoteSlug(midi, INSTRUMENT)}`;
  const title = `${NAME} ${spokenNote(primaryWritten(midi, INSTRUMENT)).symbolWithOctave}`;
  // Only the name is link text (no fingering code in the link's name, as on the home cards); the stretched
  // link makes the whole card the target.
  return (
    <div className="group relative mx-auto mt-3 flex max-w-[320px] flex-col items-center gap-1 rounded-card border border-line bg-white px-4 py-3 hover:border-accent transition-colors focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2">
      <span className="text-xs font-semibold text-muted">For example</span>
      <a href={href} className={`text-base font-bold text-ink group-hover:text-accent ${STRETCH}`}>{title}</a>
      <span className="block w-full max-w-[272px] [&_svg]:h-auto [&_svg]:w-full">
        <FingeringDiagram instrumentId={INSTRUMENT} elements={f.primary.elements} size="md" />
      </span>
      <span aria-hidden="true" className="font-mono text-sm font-semibold text-ink">{f.primary.text_notation}</span>
      <span className="text-sm text-body leading-snug [text-wrap:pretty]">{fingeringSentence(INSTRUMENT, f)}</span>
    </div>
  );
}
