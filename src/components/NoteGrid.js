// Every note of one instrument as links to its note pages, lowest first (spec Release 5, 1.2). Server
// component, no JS. Each note keeps a fixed column by pitch class: from md a row is one octave, C to B;
// below md an octave takes two rows (C–F, then F♯–B), so partial octaves line up with full ones.
// The class names are written out in full so Tailwind finds them.
const COL = [
  'col-start-1 md:col-start-1', 'col-start-2 md:col-start-2', 'col-start-3 md:col-start-3',
  'col-start-4 md:col-start-4', 'col-start-5 md:col-start-5', 'col-start-6 md:col-start-6',
  'col-start-1 md:col-start-7', 'col-start-2 md:col-start-8', 'col-start-3 md:col-start-9',
  'col-start-4 md:col-start-10', 'col-start-5 md:col-start-11', 'col-start-6 md:col-start-12',
];

const CHIP = 'flex min-h-11 items-center justify-center whitespace-nowrap rounded-lg border border-line bg-white px-1 text-sm font-semibold text-ink hover:border-accent hover:text-accent';

// group: one entry of noteIndex() (src/data/noteIndex.js).
export default function NoteGrid({ group, className = '' }) {
  return (
    <ul aria-label={`${group.label} notes`} className={`grid grid-cols-6 md:grid-cols-12 gap-1.5 ${className}`}>
      {group.notes.map(n => (
        <li key={n.href} className={COL[n.pc]}>
          <a href={n.href} className={CHIP}>
            <span aria-hidden="true">{n.label}</span>
            <span className="sr-only">{n.spoken}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
