import Link from 'next/link';
import { Fragment } from 'react';
import { notFound } from 'next/navigation';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Breadcrumb from '@/components/Breadcrumb';
import JsonLd from '@/components/JsonLd';
import NoteCell, { STRETCH } from '@/components/NoteCell';
import StaffNote from '@/components/StaffNote';
import FingeringDiagram from '@/components/FingeringDiagram';
import PrintButton from '@/components/PrintButton';
import RelatedLink, { RELATED_LINK } from '@/components/RelatedLink';
import { BTN_PRIMARY } from '@/components/buttons';
import { INSTRUMENTS, chartNameOf } from '@/data/instruments';
import { getInstrumentData } from '@/data/loader';
import { SITE_URL, OG_BASE } from '@/data/site';
import { breadcrumbList } from '@/data/structuredData';
import {
  pageInstrument, titleName, sentenceName, startName, isTransposing, capitalise, notesParam,
} from '@/data/musicPages';
import { allNoteSlugs, noteFromSlug, canonicalNoteSlug, noteTitle, primaryWritten, spokenTitle, otherOctaves } from '@/lib/noteSlug';
import { fingeringSentence, fingeringLabel, alternateWords, fluteBflatName, fingeringPageNote } from '@/lib/fingeringWords';
import { sameConcertPitchOn } from '@/lib/concertChart';
import { noteFacts } from '@/lib/noteFacts';
import { availableScales } from '@/lib/scales';

// /instruments/{id}/{note}: "How to play B♭ (A♯) on flute". One page per chart note at the library's primary
// spelling (docs/team/specs/release-2-note-scale-first-five.md §2). Other spellings of the pitch redirect
// permanently to it (next.config.js, src/data/redirects.json). Anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams({ params }) {
  const p = pageInstrument(params.id);
  return p ? allNoteSlugs(p.fingerings, p.inst.id).map(note => ({ note })) : [];
}

// Diagram family decides the hero layout and the strip cell width.
const FAMILY = { recorder: 'recorder', flute: 'flute', trombone: 'slide' };
const familyOf = id => FAMILY[id] || 'valves';

// Print (one portrait page, 7.5in x 10in): hero and facts side by side, diagrams capped so the alternates
// fit in one compact row under them. Sizes are maxima; the diagram keeps its aspect ratio.
const HERO_PRINT = {
  recorder: 'print:[&_svg]:max-h-[3.6in] print:[&_svg]:w-auto',
  flute: 'print:[&_svg]:max-w-[3in]',
  valves: 'print:[&_svg]:max-w-[2.4in] print:[&_svg]:h-auto',
  slide: 'print:[&_svg]:max-w-[3in]',
};
const ALT_PRINT = { recorder: '', flute: 'print:w-[2.2in]', valves: 'print:w-[1.5in]', slide: 'print:w-[2.2in]' };

function load(params) {
  const p = pageInstrument(params.id);
  if (!p) return null;
  const hit = noteFromSlug(p.fingerings, params.note, p.inst.id);
  if (!hit) return null;
  return { ...p, hit, facts: noteFacts(p.meta, hit.fingering, p.fingerings) };
}

const fingeringWord = id => (id === 'trombone' ? 'Slide Position' : 'Fingering');
const lowerAccidental = w => w.replace(/ (Sharp|Flat|Double Sharp|Double Flat)\b/g, m => m.toLowerCase());
const DESCRIPTION_MAX = 155;

// Title, description and h1 text, shared by the metadata and the page's JSON-LD (Release 4 spec §1).
function pageWords(d) {
  const { inst, hit } = d;
  const id = inst.id;
  const f = hit.fingering;
  const st = spokenTitle(f, id);
  const words = st.secondaryWords ? `${st.words} / ${st.secondaryWords}` : st.words;
  const title = `${titleName(inst)} ${words} ${fingeringWord(id)} (${st.symbolWithOctave})`;
  const who = id === 'recorder' ? 'soprano recorder' : sentenceName(inst);
  const head = st.secondarySymbolWithOctave
    ? `How to play ${lowerAccidental(st.wordsWithOctave)} (${st.symbolWithOctave} / ${st.secondarySymbolWithOctave}) on ${who}.`
    : `How to play ${st.symbolWithOctave} on ${who}.`;
  const sentence = fingeringSentence(id, f);
  const what = id === 'flute' ? 'The keys for each hand in words' : 'The fingering in words';
  const description = [
    `${head} ${sentence} Diagram, staff position and other octaves.`,
    `${head} ${sentence}`,
    `${head} ${what}, a diagram, the note on the staff and other octaves.`,
  ].find(c => c.length <= DESCRIPTION_MAX);
  const h1 = `How to play ${d.facts.title.symbol} on ${sentenceName(inst)}`;
  return { st, title, description, h1, sentence };
}

export function generateMetadata({ params }) {
  const d = load(params);
  if (!d) return { title: 'Note Not Found' };
  const { inst, hit } = d;
  const url = `${SITE_URL}/instruments/${inst.id}/${hit.canonicalSlug}`;
  const { title, description } = pageWords(d);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      ...OG_BASE, title: `${title} | Arpelio`, description, url, type: 'article',
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `${title} — Arpelio` }],
    },
    twitter: { card: 'summary_large_image', title: `${title} | Arpelio`, description, images: ['/og-image.png'] },
  };
}

// "On the 2nd space of the staff." / "Just below the staff."
function staffWords(pos) {
  if (!pos?.words) return null;
  return /^\d/.test(pos.words) ? `On the ${pos.words}.` : `${capitalise(pos.words)}.`;
}

const noteHref = (id, slug) => `/instruments/${id}/${slug}`;
const linkCls = 'font-semibold text-accent hover:underline';
const capFirst = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
const sectionCls = 'mt-10 md:mt-12 print:hidden';
const h2Cls = 'text-xl sm:text-2xl font-bold text-ink tracking-tight mb-3';

function PagerLink({ refNote, id, direction }) {
  const lower = direction === 'lower';
  const box = 'flex flex-col rounded-lg border border-line px-4 py-3';
  if (!refNote) {
    return (
      <div className={`${box} bg-[#f8f9fb] text-muted text-sm justify-center ${lower ? '' : 'text-right'}`}>
        {lower ? 'Lowest note on the chart' : 'Highest note on the chart'}
      </div>
    );
  }
  return (
    <Link href={noteHref(id, refNote.slug)} className={`${box} bg-white hover:border-accent transition-colors ${lower ? '' : 'text-right'}`}>
      <span className="text-xs text-muted">{lower ? <><span aria-hidden="true">←</span> Half step lower</> : <>Half step higher <span aria-hidden="true">→</span></>}</span>
      {' '}
      <span className="text-xl font-bold text-ink">{refNote.title.symbolWithOctave}</span>
    </Link>
  );
}

export default function NotePage({ params }) {
  const d = load(params);
  if (!d) notFound();
  const { inst, meta, fingerings, hit, facts } = d;

  const id = inst.id;
  const f = hit.fingering;
  const family = familyOf(id);
  const recorder = facts.isRecorder;
  const sym = facts.title.symbol;
  // "B♭" from "B♭ (A♯)": the page's primary spelling alone, for short link labels.
  const plainSym = sym.split(' (')[0];
  const symOct = facts.title.symbolWithOctave;
  const chartName = chartNameOf(inst);
  const text = facts.fingering.text;
  const slide = id === 'trombone';
  const url = `${SITE_URL}/instruments/${id}/${facts.slug}`;
  // Every word about the fingering comes from src/lib/fingeringWords.js, never the chart data's prose.
  const { st, description, h1, sentence: fingeringWords } = pageWords(d);
  const bflatName = capFirst(fluteBflatName(f.primary, f));
  const pageNote = fingeringPageNote(id);
  // Music Specialist ruling 2026-12-08: no published single F horn chart reaches these five notes.
  const HORN_HARMONIC_ONLY = ['c-sharp-6', 'd-6', 'e-flat-6', 'e-6', 'f-6'];
  const sourceNote = id === 'french-horn' && HORN_HARMONIC_ONLY.includes(facts.slug)
    ? 'No single F horn chart we could check goes this high; this fingering follows the harmonic series.' : null;
  const octaves = otherOctaves(fingerings, f, id);

  const crumbs = [
    { name: 'Home', href: '/' },
    { name: 'Fingering charts', href: '/instruments' },
    { name: chartName, href: `/instruments/${id}` },
    { name: symOct, href: noteHref(id, facts.slug) },
  ];

  // Facts column
  const factsHeading = recorder ? `Soprano recorder ${symOct} fingering` : slide ? `Trombone ${symOct} slide position` : `${startName(inst)} ${symOct} fingering`;
  const sentence = recorder
    ? 'Alto uses the same finger patterns with different note names.'
    : isTransposing(meta)
      ? facts.transposition.sentence.replace('French Horn', 'French horn')
      : `${startName(inst)} reads at concert pitch: written ${facts.written.symbol} sounds concert ${facts.written.symbol}.`;
  // Trombone: only notes with exactly this position text ("♯2nd" is not "2nd"), and the row names it.
  const same = facts.valves?.sameFingeringNotes || facts.slide?.samePositionNotes.filter(n => n.fingeringText === text) || null;
  const sameLabel = slide ? `Same position (${text})` : 'Same fingering';

  const goodToKnow = [];
  const where = staffWords(facts.staffPosition);
  if (where) goodToKnow.push(where);
  if (facts.flags.sharesFingeringsWith) goodToKnow.push('Cornet, flugelhorn and treble-clef baritone (three valves) use the same fingering for the same written note.');
  if (facts.flags.bbTubaSameValvesOctaveLower) goodToKnow.push('On BB♭ tuba the same note an octave lower uses the same valves (three-valve fingerings).');
  if (facts.firstFive?.isFirstFive) {
    // The sentence ends in plain text and the link follows it, so no element sits before a full stop.
    goodToKnow.push(<>{'One of the first five notes in beginning band. '}<Link href={`/first-five-notes#${id}`} className={linkCls}>First five notes chart</Link></>);
  }

  // Semitone links, only when they differ from the chart neighbours
  const below = facts.semitoneNeighbours.find(n => n.direction === 'below');
  const above = facts.semitoneNeighbours.find(n => n.direction === 'above');
  const extraSemitones = [below, above].filter(n => n && n.slug !== facts.previous?.slug && n.slug !== facts.next?.slug);

  // Alternates with their computed sentence and label (never the data's descriptions). alternateWords returns
  // none on recorder: its alternates are not verified (Music Specialist ruling).
  const alternates = alternateWords(id, f).map(a => ({ ...a, name: capFirst(fluteBflatName(a.fingering, f)) }));

  // Notes around: 2 below, current, 2 above in chart order
  const i = facts.chartIndex;
  const strip = fingerings.slice(Math.max(0, i - 2), i + 3);
  const span = { low: primaryWritten(strip[0].note.midi, id), high: primaryWritten(strip[strip.length - 1].note.midi, id) };
  const stripCellWidth = family === 'flute' || family === 'slide' ? 'w-[168px]' : 'w-[112px]';
  // From md the strip is a five-column grid: a diagram may not be wider than its column.
  const stripDiagram = { recorder: 'w-[52px]', flute: 'w-[150px] md:w-full md:max-w-[150px]', valves: 'w-[92px] md:w-full md:max-w-[92px]', slide: 'w-[150px] md:w-full md:max-w-[150px]' }[family];

  // Concert pitch on other band instruments (hidden instruments and recorder are left out by the library)
  const { others } = sameConcertPitchOn(meta, f, INSTRUMENTS.map(o => ({ ...o, ...getInstrumentData(o.id) })));
  const concertSymOct = facts.concert
    ? (facts.concert.enharmonic ? `${facts.concert.symbolWithOctave} (${facts.concert.enharmonic.symbolWithOctave})` : facts.concert.symbolWithOctave)
    : null;

  const scaleCount = availableScales(meta, fingerings).length;
  const scales = facts.scalesContaining;
  const transposing = isTransposing(meta);

  const sightNotes = notesParam(strip.map(s => primaryWritten(s.note.midi, id)));

  return (
    <>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage', '@id': url, url, name: h1, description, inLanguage: 'en',
            isPartOf: { '@id': `${SITE_URL}/#website` }, breadcrumb: { '@id': `${url}#breadcrumb` },
          },
          { '@id': `${url}#breadcrumb`, ...breadcrumbList(crumbs) },
        ],
      }} />
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 py-6 md:py-8 max-w-[1160px] mx-auto">
        <Breadcrumb items={crumbs} />

        <header className="mb-4 md:mb-6">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight print:text-3xl">{h1}</h1>
          <p className="mt-1 text-base font-semibold text-body">{recorder ? `Soprano recorder ${symOct}` : symOct}</p>
        </header>

        <div className="md:grid md:grid-cols-2 lg:grid-cols-[520px_minmax(0,1fr)] md:gap-8 md:items-start print:grid print:grid-cols-[3.5in_minmax(0,1fr)] print:gap-[0.3in] print:items-start">
          <div className="bg-white border border-line rounded-card p-5 md:p-6 print:border-gray-400 print:p-[0.15in] print:break-inside-avoid">
            <div className={family === 'recorder' ? 'flex items-center justify-center gap-6' : 'flex flex-col items-center gap-4'}>
              <StaffNote note={facts.written.written} clef={facts.clef} width={64} className="w-[128px] h-auto" />
              <div className={`w-full flex justify-center ${HERO_PRINT[family]}`}>
                {/* The fingering in words is shown right under the diagram and is its text alternative, so the
                    drawing itself is aria-hidden (v45 M10). */}
                <FingeringDiagram instrumentId={id} elements={f.primary.elements} size={family === 'recorder' || family === 'valves' ? 'lg' : 'md'} />
              </div>
            </div>
            <p className="mt-4 text-center font-mono text-2xl font-bold text-ink">{text}</p>
            {bflatName && <p className="mt-1 text-center text-sm font-semibold text-body print:text-[10pt]">{bflatName}</p>}
            <p className="mt-2 text-center text-base text-ink leading-snug print:text-[11pt]">{fingeringWords}</p>
            {pageNote && <p className="mt-2 text-center text-sm text-body print:text-[8pt]">{pageNote}</p>}
            {sourceNote && <p className="mt-1 text-center text-sm text-body print:text-[8pt]">{sourceNote}</p>}
          </div>

          <div className="mt-6 md:mt-0 print:mt-0">
            <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight mb-2 print:text-xl">{factsHeading}</h2>
            <p className="text-base text-ink mb-4">{sentence}</p>
            <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm">
              <dt className="font-semibold text-muted">Fingering</dt>
              <dd className="text-ink font-mono">{text}</dd>
              {!recorder && facts.concert && (
                <>
                  <dt className="font-semibold text-muted">Sounds</dt>
                  <dd className="text-ink">concert {facts.concert.symbolWithOctave}{facts.frequency ? ` · ${facts.frequency} Hz` : ''}</dd>
                </>
              )}
              {same && (
                <>
                  <dt className="font-semibold text-muted">{sameLabel}</dt>
                  <dd className="text-ink">
                    {same.length
                      // Each name stays on one line ("B♭3 (A♯3)"); the line may break only between names.
                      ? same.map((n, k) => (
                        <Fragment key={n.slug}>
                          {k > 0 && ' · '}
                          <Link href={noteHref(id, n.slug)} className={`${linkCls} whitespace-nowrap`}>{n.title.symbolWithOctave}</Link>
                        </Fragment>
                      ))
                      : `No other note on this chart uses ${text}.`}
                  </dd>
                </>
              )}
              {octaves.length > 0 && (
                <>
                  <dt className="font-semibold text-muted print:hidden">Other octaves</dt>
                  <dd className="text-ink print:hidden">
                    {/* One octave per line, the fingering never broken inside (v45 M3). */}
                    <ul className="space-y-1">
                      {octaves.map(o => (
                        <li key={o.slug} className="flex flex-wrap items-baseline gap-x-2">
                          <Link href={noteHref(id, o.slug)} className={linkCls}>{o.title}</Link>
                          <span className="font-mono text-sm text-body whitespace-nowrap">{o.fingeringText}</span>
                        </li>
                      ))}
                    </ul>
                  </dd>
                </>
              )}
            </dl>
            {facts.valves && same && same.length > 0 && (
              <p className="mt-3 text-sm text-body">One fingering plays several notes. The player changes between them with lips and air, not fingers.</p>
            )}
            {facts.slide && same && same.length > 0 && (
              <p className="mt-3 text-sm text-body">One slide position plays several notes. The player changes between them with lips and air, not the slide.</p>
            )}
            {goodToKnow.length > 0 && (
              <>
                <h3 className="mt-5 mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">Good to know</h3>
                <ul className="list-disc pl-5 space-y-1 text-sm text-body">
                  {goodToKnow.map((g, k) => <li key={k}>{g}</li>)}
                </ul>
              </>
            )}
          </div>
        </div>

        <nav aria-label="Nearby notes" className="mt-6 grid grid-cols-2 gap-3 print:hidden">
          <PagerLink refNote={facts.previous} id={id} direction="lower" />
          <PagerLink refNote={facts.next} id={id} direction="higher" />
        </nav>
        {extraSemitones.length > 0 && (
          <p className="mt-3 text-sm text-body print:hidden">
            {extraSemitones.map((n, k) => (
              <span key={n.slug}>
                {k > 0 && ' · '}
                Half step {n.direction === 'below' ? 'lower' : 'higher'}: <Link href={noteHref(id, n.slug)} className={linkCls}>{n.title.symbolWithOctave}</Link>
              </span>
            ))}
          </p>
        )}

        {alternates.length > 0 && (
          <section className="mt-10 md:mt-12 print:mt-[0.25in] print:break-inside-avoid">
            <h2 className={`${h2Cls} print:text-[13pt] print:mb-[0.08in]`}>{slide ? `Alternate positions for ${symOct}` : `Alternate fingerings for ${symOct}`}</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 print:flex print:flex-wrap print:gap-[0.12in]">
              {alternates.map(alt => (
                <li key={alt.index} className="bg-white border border-line rounded-card p-4 flex flex-col items-center gap-2 print:border-gray-400 print:break-inside-avoid print:p-[0.06in] print:gap-[0.04in]">
                  {alt.name && <span className="text-sm font-bold text-ink print:text-[9pt]">{alt.name}</span>}
                  <div className={`w-full flex justify-center ${ALT_PRINT[family]}`}>
                    {/* aria-hidden: the sentence below is its text alternative (v45 M10). */}
                    <FingeringDiagram instrumentId={id} elements={alt.fingering.elements} size="md" />
                  </div>
                  <span className="font-mono text-sm text-ink print:text-[9pt]">{alt.text}</span>
                  {/* Printed too (QA v45 Q4). In print the card is as wide as its diagram: w-0 min-w-full keeps the
                      sentence from widening it, so the alternates stay side by side in one row. */}
                  <p className="text-sm text-body text-center leading-snug print:text-[8pt] print:leading-tight print:w-0 print:min-w-full">{alt.sentence}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={sectionCls}>
          <h2 className={h2Cls}>Notes around {symOct}</h2>
          <ol className="flex gap-3 overflow-x-auto snap-x pb-2 -mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0 md:grid md:grid-cols-5 md:overflow-visible">
            {strip.map(s => {
              const t = noteTitle(s.note.midi, id);
              const current = s === f;
              const sLabel = fingeringLabel(id, s.primary, spokenTitle(s, id).symbolWithOctave);
              return (
                <li key={s.note.written} className={`snap-start shrink-0 ${stripCellWidth} md:w-auto`}>
                  <NoteCell
                    instrumentId={id} clef={facts.clef} label={t.symbolWithOctave} written={primaryWritten(s.note.midi, id)}
                    elements={s.primary.elements} text={s.primary.text_notation} span={span} layout="column"
                    diagramClass={stripDiagram} staffClass="h-[72px] w-auto" staffWidth={52}
                    href={noteHref(id, canonicalNoteSlug(s.note.midi, id))} current={current} srLabel={sLabel}
                    classes={{ name: 'text-sm font-bold text-ink text-center leading-tight' }}
                    className={`h-full bg-white border rounded-card p-3 flex flex-col items-center gap-1.5 hover:border-accent transition-colors ${current ? 'border-accent bg-accent-light' : 'border-line'}`}
                  />
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-sm">
            <Link href={`/instruments/${id}`} className={linkCls}>See all {fingerings.length} notes on the {chartName} →</Link>
          </p>
        </section>

        {others.length > 0 && (
          <section className={sectionCls}>
            <h2 className={h2Cls}>Concert {concertSymOct} on other band instruments</h2>
            {/* The related-link look, with the fingering on a second line outside the link text. */}
            <ul className="flex flex-wrap gap-2">
              {others.map(o => (
                <li key={o.id} className="group relative inline-flex min-h-11 flex-col justify-center rounded-lg border border-line bg-white px-4 py-1.5 hover:border-accent transition-colors focus-within:ring-2 focus-within:ring-accent">
                  <Link href={noteHref(o.id, o.slug)} className={`${STRETCH} block text-sm font-semibold text-ink group-hover:text-accent`}>
                    {`${o.shortName === 'French Horn' ? 'French horn' : o.shortName}: reads ${o.title.symbolWithOctave}`}
                  </Link>
                  <span className="block font-mono text-xs text-muted mt-0.5">{o.fingeringText}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={sectionCls}>
          <h2 className={h2Cls}>{startName(inst)} scales with {symOct}</h2>
          {scales.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {scales.map(s => (
                <li key={s.concertKey.slug}>
                  <Link href={`/scales/${id}/${s.concertKey.slug}`} className={RELATED_LINK}>
                    {transposing ? `Concert ${s.concertKey.name} (written ${s.writtenKey.name})` : `${s.concertKey.name} scale`}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-body max-w-prose">
              {symOct} is outside the one-octave scales on Arpelio.{' '}
              <Link href={`/scales/${id}`} className={linkCls}>All {scaleCount} {sentenceName(inst)} scales</Link>
            </p>
          )}
        </section>

        <section className={sectionCls}>
          <h2 className={h2Cls}>Practice and print</h2>
          {/* One primary and one secondary action; navigation goes in a related-link row (v45 M2). */}
          <div className="flex flex-wrap gap-3">
            <Link href={`/builder?instrument=${id}&mode=fill&notes=${notesParam([f.note.written])}`} className={BTN_PRIMARY}>
              Make a worksheet with {symOct}
            </Link>
            <PrintButton label="Print this fingering" variant="secondary" />
          </div>
          <h3 className="mt-6 mb-3 text-base font-bold text-ink">More for {sentenceName(inst)}</h3>
          <ul className="flex flex-wrap gap-2">
            <li><RelatedLink href={`/instruments/${id}`}>{chartName}</RelatedLink></li>
            {facts.firstFive?.isFirstFive && (
              <li><RelatedLink href={`/first-five-notes#${id}`}>Beginning band first five notes</RelatedLink></li>
            )}
            <li><RelatedLink href={`/sight-reading?inst=${id}&notes=${sightNotes}`}>Sight-read {plainSym} and nearby notes</RelatedLink></li>
          </ul>
        </section>

        <p className="hidden print:block mt-6 text-[8pt] text-muted">arpelio.com/instruments/{id}/{facts.slug}</p>
      </main>
      <Footer />
    </>
  );
}

