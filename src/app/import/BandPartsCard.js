'use client';
// The band parts card on /import (Release 3 spec, section 1c): summary, warnings, options, the parts table.
// Loaded on demand with the band-pack library; all state lives in the import page.
import { NOTATION_PROGRAMS } from '@/data/structuredData';
import { BTN_SECONDARY, CHECKBOX, LABEL, HELP } from '@/components/buttons';

// Row actions: the same height as every other mobile control (44px).
const ROW_BTN = 'inline-flex items-center justify-center min-h-11 px-4 text-sm font-semibold rounded-lg whitespace-nowrap transition-colors';

// 'C#6' -> 'C♯6', 'Bb4' -> 'B♭4'
const prettyNote = n => String(n).replace(/^([A-G])(#|b)/, (m, l, a) => l + (a === '#' ? '♯' : '♭'));
function unmatchedNames(list) {
  const names = list.map(prettyNote);
  return names.length > 8 ? `${names.slice(0, 8).join(', ')} and ${names.length - 8} more` : names.join(', ');
}

/** The summary sentence under the band parts heading (spec 1c). */
function packSentence(s, multiPart, empty) {
  const n = s.ok;
  let text;
  if (empty || s.notes === 0) text = `No notes were found in this part.${multiPart ? ' Choose the part with the melody below.' : ''}`;
  else if (s.withUnmatched === 0) text = `${n} parts made. Every note in every part has a fingering.`;
  else if (s.withUnmatched === n) text = `${n} parts made. Every part has notes outside its instrument's chart, so the melody may be wider than one instrument can play. The parts still print, and those notes are marked.`;
  else text = `${n} parts made. ${s.complete} ${s.complete === 1 ? 'has' : 'have'} a fingering for every note; ${s.withUnmatched} ${s.withUnmatched === 1 ? 'has' : 'have'} notes outside the chart.`;
  if (s.failed) text += ` ${s.failed} could not be made.`;
  return text;
}

export default function BandPartsCard({
  pack, summary, busy, title, multiPart, scoreParts, from, onFrom, recorder, onRecorder,
  viewing, onView, onDownloadPart, onZip, onClose, saved, titleRef, viewButtonRefs,
}) {
  // No notes to make parts from (pack.empty from the library; otherwise every part has 0 notes):
  // no ZIP and no per-part buttons (spec 1f).
  const empty = Boolean(pack.empty) || summary.notes === 0 || pack.parts.every(p => !p.ok || !p.total);
  return (
    <section id="band-parts" aria-labelledby="band-parts-title" aria-busy={busy ? 'true' : undefined}
      className="no-print bg-white border border-line rounded-2xl p-4 sm:p-6 mb-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between mb-4">
        <div className="min-w-0">
          <h2 id="band-parts-title" ref={titleRef} tabIndex={-1} className="text-xl sm:text-2xl font-bold text-ink tracking-tight focus:outline-none">
            {title ? `Band parts: ${title}` : 'Band parts'}
          </h2>
          {summary.ok > 0 && (
            <p role="status" aria-live="polite" className="text-sm text-body mt-1 max-w-[620px]">
              {saved || packSentence(summary, multiPart, empty)}
            </p>
          )}
          {summary.ok > 0 && !empty && (
            <p className="text-sm text-body mt-1 max-w-[620px]">Choose View and print on each part below, then print as many copies as that section needs.</p>
          )}
        </div>
        <div className="flex flex-col gap-1.5 md:items-end">
          {summary.ok > 0 && !empty && (
            <>
              <button type="button" onClick={onZip} disabled={summary.ok === 0} data-download="band-zip" className={`${BTN_SECONDARY} w-full sm:w-auto`}>
                Download all parts (.zip)
              </button>
              <p className="text-sm text-body md:text-right max-w-[320px]">
                MusicXML for {NOTATION_PROGRAMS}, one file per instrument. The files do not contain the fingering diagrams. Print each part below to get them.
              </p>
            </>
          )}
          <button type="button" onClick={onClose} data-action="close-band-parts" className="inline-flex items-center min-h-11 text-sm font-semibold text-accent hover:underline self-start md:self-end">
            Close band parts
          </button>
        </div>
      </div>

      {summary.ok === 0 ? (
        <div role="alert" className="text-sm text-error bg-error-light rounded-lg px-4 py-3">
          No band parts could be made. {pack.warnings[0]} Export the score again from your notation program as uncompressed MusicXML (.musicxml or .xml).
        </div>
      ) : (
        <>
          {pack.warnings.length > 0 && (
            <div className="rounded-lg border border-warm bg-warm-light px-4 py-3 text-sm text-ink mb-4">
              <p className="font-semibold">About this score</p>
              <ul className="mt-1 list-disc pl-5 space-y-1 text-body">
                {pack.warnings.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
              <p className="mt-2 text-body">
                Each instrument gets a copy of the same single line. Arpelio does not split a full score into separate band parts, and it does not pick one note out of a chord.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-end gap-x-6 gap-y-3 mb-4">
            {multiPart && (
              <label className="block">
                <span className={LABEL}>Make the parts from</span>
                <select value={from || ''} onChange={e => onFrom(e.target.value)} data-pack-from
                  className="min-h-11 w-56 max-w-full rounded-lg border border-control bg-white px-3 text-base text-ink">
                  {scoreParts.map(p => <option key={p.id} value={p.id}>{p.name || p.id}</option>)}
                </select>
                <span className={`block ${HELP}`}>Pick the part that has the melody.</span>
              </label>
            )}
            <label className="flex items-center gap-3 min-h-11 text-sm text-ink cursor-pointer">
              <input type="checkbox" checked={recorder} onChange={e => onRecorder(e.target.checked)} className={CHECKBOX} data-pack-recorder />
              <span>Also make a recorder part <span className="text-muted">(soprano recorder, for general music)</span></span>
            </label>
          </div>

          <div className="overflow-x-auto border border-line rounded-card">
            <table className="w-full text-sm border-collapse">
              <caption className="sr-only">Band parts made from {title || 'this score'}: how many notes have a fingering, and what you can do with each part</caption>
              <thead className="bg-[#f8f9fb] text-xs font-semibold uppercase tracking-wide text-muted">
                <tr>
                  <th scope="col" className="text-left font-semibold px-3 py-2">Part</th>
                  <th scope="col" className="hidden sm:table-cell text-left font-semibold px-3 py-2 w-[130px]">Fingerings</th>
                  <th scope="col" className="px-3 py-2 w-[130px] sm:w-[280px]"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {pack.parts.map(p => {
                  const isViewing = viewing === p.id;
                  const hasNotes = !empty && p.ok && p.total > 0;
                  return (
                    <tr key={p.id} data-pack-part={p.id} className={`border-t border-line align-top ${isViewing ? 'bg-accent-light/40' : ''}`}>
                      <th scope="row" className="text-left font-normal px-3 py-3">
                        <span className="block font-bold text-ink">{p.name}</span>
                        {/* Phones: the count only where notes are off the chart (the status line says "every note" otherwise) */}
                        {hasNotes && !p.complete && <span className="sm:hidden block text-xs font-semibold text-body mt-0.5 font-sans tabular-nums">{p.matched}/{p.total} with fingerings</span>}
                        <span className={`block text-xs mt-1 ${p.ok ? 'text-body' : 'text-error'}`}>{p.message}</span>
                        {p.ok && p.unmatched.length > 0 && (
                          <span className="block text-xs text-[#8a6413] mt-1">Not on the chart: {unmatchedNames(p.unmatched)}</span>
                        )}
                      </th>
                      <td className="hidden sm:table-cell px-3 py-3">
                        {hasNotes ? (
                          <>
                            <span className="font-sans tabular-nums font-semibold text-ink">{p.matched}/{p.total}</span>
                            {p.complete ? (
                              <span className="block text-xs mt-0.5 text-[#15803d]"><span aria-hidden="true">✓ </span>Every note</span>
                            ) : (
                              <span className="block text-xs mt-0.5 text-[#8a6413]">{p.unmatchedCount} not on chart</span>
                            )}
                          </>
                        ) : (
                          <span className="block text-xs mt-0.5 text-muted">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col sm:flex-row gap-2 sm:justify-end">
                          {!p.ok && <span className="text-sm text-muted">Not made</span>}
                          {hasNotes && (
                            <>
                              <button ref={el => { viewButtonRefs.current[p.id] = el; }} onClick={() => onView(p)}
                                aria-label={`View and print the ${p.name} part`} aria-current={isViewing ? 'true' : undefined} data-pack-view={p.id}
                                className={`${ROW_BTN} border border-accent text-accent hover:bg-accent-light ${isViewing ? 'bg-accent-light' : 'bg-white'}`}>
                                {isViewing ? 'Viewing' : 'View and print'}
                              </button>
                              <button onClick={() => onDownloadPart(p)} aria-label={`Download the ${p.name} part as MusicXML`} data-pack-download={p.id}
                                className={`${ROW_BTN} border border-accent text-accent bg-white hover:bg-accent-light`}>
                                MusicXML
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-3 space-y-1 text-sm text-muted max-w-prose">
            {!empty && <p>Print one part at a time, so you can set the number of copies for each section.</p>}
            {pack.parts.some(p => p.ok && p.unmatchedCount > 0) && (
              <p>Notes outside an instrument&rsquo;s chart print with the note name and &ldquo;n/a&rdquo; instead of a fingering. Change them in your notation program, or pick a different octave, before handing the part out.</p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
