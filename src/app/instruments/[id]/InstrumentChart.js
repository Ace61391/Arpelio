'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import StaffNote from '@/components/StaffNote';
import FingeringDiagram from '@/components/FingeringDiagram';
import KeyReference from '@/components/KeyReference';
import Breadcrumb from '@/components/Breadcrumb';
import RelatedLink from '@/components/RelatedLink';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/buttons';
import { getInstrument, VISIBLE_INSTRUMENTS, chartNameOf, chartTitleOf, chartSubtitleOf } from '@/data/instruments';
import { getInstrumentData } from '@/data/loader';

// The chart data's prose is shown only when SHOW_DATA_PROSE (chartProse.js) is true; the words shown instead
// are computed on the server from the fingerings themselves (src/lib/fingeringWords.js) and arrive in noteLinks.
import { SHOW_DATA_PROSE, BEGINNER_FILTER_INSTRUMENTS, showAlternatesOn } from './chartProse';

// Compact phone layouts by family (below sm; design reviews v43 "Chart pages" and v45 H4/H5): valves and
// recorder two cards across; flute and trombone (long diagrams) one row per note in fixed columns: the name
// line spans the row, then a 52px staff column and the diagram in the rest, so every row's diagram has the
// same x and width whatever the note is called (at 375 the diagram is about 265px wide).
// head: the wrapper around name line and staff (on phones a column of its own, except in rows where its
// children are grid items). name: the name line. staff/diagram/print: extra classes for those parts.
const PHONE = {
  valve: {
    grid: 'grid-cols-2 gap-3', card: 'p-3 sm:p-4', button: '', head: 'flex flex-col items-center gap-2 max-sm:gap-1 sm:contents',
    name: 'flex-wrap justify-center', staff: '', text: '', alt: '',
  },
  recorder: {
    grid: 'grid-cols-2 gap-3', card: 'p-3 sm:p-4', button: '', head: 'flex flex-col items-center gap-2 max-sm:gap-1 sm:contents',
    name: 'flex-nowrap justify-center whitespace-nowrap', text: 'max-sm:text-sm', alt: '',
    // print (H2): 12 cards to a Letter page, so 27 notes fill 3 pages
    staff: 'print:!h-[0.35in]', diagram: 'print:[&_svg]:!h-[1.3in] print:[&_svg]:!w-auto',
  },
  row: {
    grid: 'grid-cols-1 gap-3', card: 'px-2 py-3 sm:p-4',
    button: 'max-sm:grid max-sm:grid-cols-[52px_minmax(0,1fr)] max-sm:gap-x-2 max-sm:gap-y-1 max-sm:items-center',
    head: 'contents', name: 'flex-nowrap whitespace-nowrap justify-center max-sm:col-span-2 max-sm:justify-start',
    staff: 'max-sm:col-start-1', text: '',
    // an alternate in an opened phone row is never wider than the row's own diagram
    alt: 'max-sm:w-full max-sm:max-w-[260px] max-sm:mx-auto',
  },
};
const familyOf = id => (id === 'recorder' ? 'recorder' : id === 'flute' || id === 'trombone' ? 'row' : 'valve');
const PILL = 'inline-flex items-center rounded-full border min-h-10 sm:min-h-9 px-4 text-sm font-semibold whitespace-nowrap transition-colors';
const pillCls = on => `${PILL} ${on ? 'border-accent bg-accent-light text-accent' : 'border-line bg-white text-body hover:border-[#c9ced8]'}`;

const OCTAVE_FILTERS = [
  { id: 'all', label: 'All notes' },
  { id: 'beginner', label: 'Beginner' },
  { id: '1', label: '1st octave' },
  { id: '2', label: '2nd octave' },
  { id: '3', label: '3rd octave' },
];

// The interactive chart. page.js (server) renders it with the metadata and JSON-LD, and passes noteLinks:
// for each chart entry (keyed by the chart's written name) the note page's href, its names in the library's
// primary spelling (label "B♭4 (A♯4)", primary "B♭4", secondary "A♯4"), the fingering sentence and the
// alternates' words ({ text, sentence, label, name }), so the word and spelling rules stay on the server and
// the client bundle does not carry them.
export default function InstrumentChart({ id, noteLinks = {}, scalesHref = null, firstFiveHref = null, scalesLabel = '', allNotesTable = null }) {
  const instMeta = getInstrument(id);
  const instData = getInstrumentData(id);
  const [octaveFilter, setOctaveFilter] = useState('all');
  const [selectedNote, setSelectedNote] = useState(null);
  const [holeStyle, setHoleStyle] = useState('double');

  // Memoised so the filters below do not recompute on every render (instData is a static import per id).
  const fingerings = useMemo(() => instData?.fingerings || [], [instData]);

  const availableOctaves = useMemo(() => {
    const octaves = new Set();
    fingerings.forEach(f => {
      const o = (f.octave || f.register || '').toLowerCase();
      if (o.includes('1st') || o.includes('chalumeau') || o.includes('low')) octaves.add('1');
      if (o.includes('2nd') || o.includes('clarion') || o.includes('mid') || o.includes('palm')) octaves.add('2');
      if (o.includes('3rd') || o.includes('altissimo') || o.includes('high') || o.includes('upper')) octaves.add('3');
    });
    return octaves;
  }, [fingerings]);

  const filteredNotes = useMemo(() => {
    return fingerings.filter(f => {
      if (octaveFilter === 'all') return true;
      if (octaveFilter === 'beginner') return f.pedagogy?.beginner_note;
      const o = (f.octave || f.register || '').toLowerCase();
      if (octaveFilter === '1') return o.includes('1st') || o.includes('chalumeau') || o.includes('low');
      if (octaveFilter === '2') return o.includes('2nd') || o.includes('clarion') || o.includes('mid') || o.includes('palm');
      if (octaveFilter === '3') return o.includes('3rd') || o.includes('altissimo') || o.includes('high') || o.includes('upper');
      return true;
    });
  }, [fingerings, octaveFilter]);

  if (!instMeta || !instData) {
    return (
      <>
        <Nav />
        <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 py-20 max-w-[1160px] mx-auto text-center">
          <h1 className="text-2xl font-bold text-ink mb-4">Instrument not found</h1>
          <Link href="/instruments" className="text-accent font-semibold">← Back to instruments</Link>
        </main>
        <Footer />
      </>
    );
  }

  const clef = instMeta.clef;
  const otherCharts = VISIBLE_INSTRUMENTS.filter(i => i.id !== id);
  const instWord = instMeta.shortName === 'French Horn' ? 'French horn' : instMeta.shortName.toLowerCase();
  const filterName = OCTAVE_FILTERS.find(o => o.id === octaveFilter)?.label || 'All notes';
  const words = f => noteLinks[f.note.written] || {};
  // Alternates as the page shows them: the server's computed words when present, else (recorder, whose
  // alternates have no verified words) the diagram and text fingering only.
  const phone = PHONE[familyOf(id)];
  // Recorder shows none while SHOW_RECORDER_ALTERNATES is false (chartProse.js): no badge, no panel.
  const altsOf = f => (!showAlternatesOn(id) ? [] : words(f).alternates || (f.alternates || []).map(a => ({ text: a.text_notation, sentence: null, name: null })));
  const showBeginner = BEGINNER_FILTER_INSTRUMENTS.includes(id);

  return (
    <>
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 py-8 max-w-[1160px] mx-auto print:p-0">
        {/* Same three steps as the BreadcrumbList JSON-LD in page.js */}
        <Breadcrumb className="mb-4 text-sm" items={[
          { name: 'Home', href: '/' },
          { name: 'Fingering charts', href: '/instruments' },
          { name: chartNameOf(instMeta), href: `/instruments/${id}` },
        ]} />

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8 print:mb-3">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight mb-1 print:text-2xl">{chartTitleOf(instMeta)}</h1>
            {/* Two lines reserved on phones: a one-line subtitle near the edge (trumpet at 375) can take two lines
                in the fallback font, and the page shifted when the web font arrived (QA v45 Q2). */}
            <p className="text-sm text-body max-w-prose max-sm:min-h-10">{chartSubtitleOf(instMeta)}</p>
            <p className="hidden print:block text-sm text-ink mt-1">Showing: {filterName} ({filteredNotes.length} notes)</p>
          </div>
          <div className="flex gap-2 flex-wrap print:hidden">
            <Link href={`/builder?instrument=${id}&mode=reference`} className={BTN_PRIMARY}>
              Build a printable chart
            </Link>
            <Link href={`/builder?instrument=${id}&mode=identify`} className={BTN_SECONDARY}>
              Create a quiz
            </Link>
          </div>
        </div>

        {/* The printed chart is the cards: the key reference stays on screen so a chart fits fewer sheets. */}
        <div className="print:hidden"><KeyReference instrumentId={id} /></div>

        <div className="flex flex-wrap items-center gap-2 mb-8 print:hidden">
          {OCTAVE_FILTERS.filter(f => f.id === 'all' || (f.id === 'beginner' ? showBeginner : availableOctaves.has(f.id))).map(f => (
            <button key={f.id} type="button" onClick={() => setOctaveFilter(f.id)} aria-pressed={octaveFilter === f.id}
              className={pillCls(octaveFilter === f.id)}>
              {f.label}
            </button>
          ))}
          <span className="text-sm text-muted self-center ml-1">{filteredNotes.length} notes</span>

          {id === 'recorder' && (
            <div className="flex items-center gap-2 sm:ml-auto">
              <button type="button" onClick={() => setHoleStyle('double')} aria-pressed={holeStyle === 'double'} className={pillCls(holeStyle === 'double')}>
                Double holes
              </button>
              <button type="button" onClick={() => setHoleStyle('single')} aria-pressed={holeStyle === 'single'} className={pillCls(holeStyle === 'single')}>
                Single holes
              </button>
            </div>
          )}
        </div>

        {/* Cards in a row share a height; an opened card spans the whole row, so it never stretches neighbours. */}
        <div className={`grid ${phone.grid} sm:grid-cols-2 md:grid-cols-3 sm:gap-4 print:grid-cols-4 print:gap-2`}>
          {filteredNotes.map(f => {
            const isSelected = selectedNote === f.note.written;
            const w = words(f);
            const alts = altsOf(f);
            const altCount = alts.length;
            // An opened card with alternates spans the row from sm up (v45 H3): the primary keeps one column's
            // width on the left and the alternates sit beside it in the same column width.
            const open = isSelected && altCount > 0;
            return (
              <div key={f.note.written}
                className={`bg-white border rounded-card ${phone.card} flex flex-col items-center gap-2 transition-colors print:p-1.5 print:gap-1 print:break-inside-avoid ${
                  open ? 'col-span-full sm:grid sm:grid-cols-2 md:grid-cols-3 sm:gap-x-4 sm:items-start print:col-span-1 print:flex' : ''
                } ${
                  isSelected ? 'border-accent ring-1 ring-accent' : 'border-line hover:border-[#c9ced8] hover:shadow-sm'
                }`}>
                {/* A real button (keyboard and screen readers) that opens the alternates; spans with block/flex
                    classes keep the layout, since a button may only contain phrasing content. */}
                <button type="button"
                  onClick={() => setSelectedNote(isSelected ? null : f.note.written)}
                  aria-pressed={isSelected}
                  className={`w-full flex flex-col items-center gap-2 print:gap-1 cursor-pointer rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${phone.button}`}>
                  {/* On phones (row layout) this is the left column; from sm up it dissolves (contents) into the card. */}
                  <span className={phone.head}>
                    <span className={`flex items-baseline gap-x-2 ${phone.name}`}>
                      <span className="block text-xl font-bold text-ink print:text-base">{w.primary || f.note.display}</span>
                      {w.secondary && <span className="text-xs font-semibold text-muted">{w.secondary}</span>}
                      {altCount > 0 && (
                        <span className="self-center text-xs font-semibold text-accent bg-accent-light px-1.5 py-0.5 rounded-full whitespace-nowrap print:hidden">
                          +{altCount} alt
                        </span>
                      )}
                    </span>
                    <StaffNote note={w.written || f.note.written} clef={clef} width={52} className={`print:h-[0.4in] print:w-auto ${phone.staff}`} />
                  </span>
                  <span className={`flex justify-center w-full min-w-0 [&_svg]:max-w-full [&_svg]:h-auto ${phone.diagram || ''}`}>
                    <FingeringDiagram instrumentId={id} elements={f.primary.elements} size="md" holeStyle={holeStyle} />
                  </span>
                  <span className={`block font-mono text-sm text-body text-center whitespace-nowrap max-sm:col-span-2 ${phone.text}`}>{f.primary.text_notation}</span>
                  {w.sentence && <span className="block text-xs text-body text-center leading-snug max-sm:col-span-2 print:text-[7pt] print:leading-tight">{w.sentence}</span>}
                </button>

                {open && (
                  <div className="block w-full mt-2 pt-3 border-t border-line sm:mt-0 sm:pt-0 sm:border-t-0 sm:border-l sm:pl-4 md:col-span-2 print:mt-2 print:pt-2 print:pl-0 print:border-l-0 print:border-t">
                    <span className="block text-xs font-semibold text-muted mb-2 text-center whitespace-nowrap">Alternate fingerings</span>
                    <span className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 print:grid-cols-1">
                      {alts.map((alt, i) => (
                        <span key={i} className={`flex flex-col items-center gap-1 ${phone.alt}`}>
                          {alt.name && <span className="block text-xs font-bold text-ink">{alt.name}</span>}
                          {/* The sentence below is the text alternative, so the drawing is aria-hidden (v45 M10). */}
                          <span className="flex justify-center w-full min-w-0 [&_svg]:max-w-full [&_svg]:h-auto">
                            <FingeringDiagram instrumentId={id} elements={f.alternates[i].elements} size="md" holeStyle={holeStyle} />
                          </span>
                          <span className="block font-mono text-xs text-body">{alt.text}</span>
                          {alt.sentence && <span className="block text-xs text-body text-center leading-snug">{alt.sentence}</span>}
                          {SHOW_DATA_PROSE && f.alternates[i].description && (
                            <span className="block text-xs text-muted text-center italic">{f.alternates[i].description}</span>
                          )}
                        </span>
                      ))}
                    </span>
                  </div>
                )}

                {w.href && (
                  <Link href={w.href} className={`mt-auto inline-flex items-center min-h-10 text-sm font-semibold text-accent hover:underline print:hidden ${open ? 'sm:col-start-1 sm:justify-self-center' : ''}`}>
                    More about {w.primary}<span aria-hidden="true"> →</span>
                  </Link>
                )}
              </div>
            );
          })}
        </div>

        {/* Every note in plain text: rendered on the server (AllNotesTable.js) and passed in */}
        {allNotesTable}

        {filteredNotes.length === 0 && (
          <div className="text-center py-16 text-muted">
            <p className="text-base font-semibold mb-2">No notes match this filter</p>
            <button type="button" onClick={() => setOctaveFilter('all')} className="inline-flex items-center min-h-11 text-accent font-semibold">Show all notes</button>
          </div>
        )}

        {/* Crawlable internal links: the other charts, and the tools that use this instrument */}
        <section className="mt-14 border-t border-line pt-10 print:hidden" aria-labelledby="more-for-instrument">
          <h2 id="more-for-instrument" className="text-xl sm:text-2xl font-bold text-ink tracking-tight mb-4">
            More for {instWord}
          </h2>
          <ul className="flex flex-wrap gap-2 mb-10">
            <li><RelatedLink href={`/sight-reading?inst=${id}`}>Sight-reading exercises for {instWord}</RelatedLink></li>
            {scalesHref && <li><RelatedLink href={scalesHref}>{scalesLabel}</RelatedLink></li>}
            {firstFiveHref && <li><RelatedLink href={firstFiveHref}>Beginning band first five notes</RelatedLink></li>}
            <li><RelatedLink href="/import">Add fingerings to your own music</RelatedLink></li>
          </ul>

          <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight mb-4">Other fingering charts</h2>
          <ul className="flex flex-wrap gap-2">
            {otherCharts.map(other => (
              <li key={other.id}><RelatedLink href={`/instruments/${other.id}`}>{chartNameOf(other)}</RelatedLink></li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
