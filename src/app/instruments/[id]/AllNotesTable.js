import Link from 'next/link';
import { SHOW_DATA_PROSE, showAlternatesOn } from './chartProse';

// Every note of the chart in plain text, rendered on the server: readable without the filters, and by search
// engines and screen readers. noteLinks is the same per-note object InstrumentChart gets (page.js): names,
// the fingering sentence and the alternates' words, all computed from src/lib/fingeringWords.js. On recorder
// there are no computed alternate words, so its alternates show as text fingerings only (orchestrator decision 3).
const TH = 'px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted bg-[#f8f9fb]';

export default function AllNotesTable({ id, fingerings, noteLinks, instWord }) {
  const words = f => noteLinks[f.note.written] || {};
  const altsOf = f => words(f).alternates || (f.alternates || []).map(a => ({ text: a.text_notation, sentence: null, name: null }));
  // No Alternates column on recorder while SHOW_RECORDER_ALTERNATES is false (chartProse.js).
  const withAlts = showAlternatesOn(id);
  return (
    <section className="mt-14 print:hidden" aria-labelledby="all-notes">
      <h2 id="all-notes" className="text-xl sm:text-2xl font-bold text-ink tracking-tight mb-2">
        All {fingerings.length} {instWord} {id === 'trombone' ? 'slide positions' : 'fingerings'}
      </h2>
      <p className="text-sm text-body mb-5 max-w-prose">
        {withAlts
          ? 'The complete written range, lowest to highest, with each fingering in words and its alternates.'
          : 'The complete written range, lowest to highest, with each fingering in words.'}
      </p>
      {/* Below sm each row is stacked (note and fingering on line 1, the words under them), so nothing scrolls
          sideways (DESIGN-PRINCIPLES "Tables"). */}
      <div className="sm:overflow-x-auto border border-line rounded-card bg-white">
        <table className="w-full text-sm text-left max-sm:block">
          <thead className="max-sm:hidden">
            <tr>
              <th scope="col" className={TH}>Note</th>
              <th scope="col" className={TH}>Fingering</th>
              <th scope="col" className={TH}>In words</th>
              {withAlts && <th scope="col" className={TH}>Alternates</th>}
              {SHOW_DATA_PROSE && <th scope="col" className={TH}>Teaching notes</th>}
            </tr>
          </thead>
          <tbody className="max-sm:block">
            {fingerings.map(f => {
              const notes = SHOW_DATA_PROSE ? [...(f.pedagogy?.practice_tips || []), ...(f.pedagogy?.common_errors || []).map(e => `Common error: ${e}`)] : [];
              const w = words(f);
              const alts = withAlts ? altsOf(f) : [];
              return (
                <tr key={f.note.written} className="border-t border-[#eef0f4] align-top max-sm:grid max-sm:grid-cols-[auto_1fr] max-sm:gap-x-3 max-sm:gap-y-1 max-sm:px-4 max-sm:py-3 max-sm:first:border-t-0">
                  <th scope="row" className="sm:px-4 sm:py-3 font-bold text-ink whitespace-nowrap">
                    {noteLinks[f.note.written] ? (
                      <Link href={noteLinks[f.note.written].href}
                        className="inline-flex items-center min-h-6 min-w-6 font-bold text-ink hover:text-accent underline-offset-2 hover:underline">
                        {noteLinks[f.note.written].label}
                      </Link>
                    ) : (f.note.display_with_octave || f.note.written)}
                  </th>
                  <td className="sm:px-4 sm:py-3 font-mono text-ink whitespace-nowrap">{f.primary.text_notation}</td>
                  <td className="sm:px-4 sm:py-3 text-body sm:min-w-[220px] max-sm:col-span-2">{w.sentence || '—'}</td>
                  {withAlts && <td className={`sm:px-4 sm:py-3 text-body sm:min-w-[200px] max-sm:col-span-2 ${alts.length ? '' : 'max-sm:hidden'}`}>
                    {alts.length > 0 && <span className="sm:hidden font-semibold text-ink">Alternates: </span>}
                    {alts.length ? alts.map((a, i) => (
                      <span key={i} className="block">
                        {a.name && `${a.name}: `}<span className="font-mono">{a.text}</span>{a.sentence && ` – ${a.sentence}`}
                      </span>
                    )) : '—'}
                  </td>}
                  {SHOW_DATA_PROSE && <td className="sm:px-4 sm:py-3 text-body sm:min-w-[220px] max-sm:col-span-2">{notes.join(' ') || '—'}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
