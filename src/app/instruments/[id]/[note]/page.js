import Link from 'next/link';
import { notFound } from 'next/navigation';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Breadcrumb from '@/components/Breadcrumb';
import JsonLd from '@/components/JsonLd';
import NoteCell from '@/components/NoteCell';
import StaffNote from '@/components/StaffNote';
import FingeringDiagram from '@/components/FingeringDiagram';
import { INSTRUMENTS, chartNameOf } from '@/data/instruments';
import { getInstrumentData } from '@/data/loader';
import { SITE_URL } from '@/data/site';
import { breadcrumbList } from '@/data/structuredData';
import {
  pageInstrument, titleName, sentenceName, startName, isTransposing, capitalise, notesParam,
} from '@/data/musicPages';
import { allNoteSlugs, noteFromSlug, canonicalNoteSlug, noteTitle, primaryWritten } from '@/lib/noteSlug';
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

export function generateMetadata({ params }) {
  const d = load(params);
  if (!d) return { title: 'Note Not Found' };
  const { inst, facts, hit } = d;
  const url = `${SITE_URL}/instruments/${inst.id}/${hit.canonicalSlug}`;
  const name = titleName(inst);
  const title = `${name} ${facts.title.symbolWithOctave} ${fingeringWord(inst.id)} – How to Play ${facts.title.symbol} on ${name}`;
  const plain = facts.secondary ? `${facts.written.plain} (${facts.secondary.plain})` : facts.written.plain;
  const ascii = facts.title.secondary ? `${facts.title.primary}/${facts.title.secondary}` : facts.title.primary;
  const who = facts.isRecorder ? 'soprano recorder' : sentenceName(inst);
  const how = inst.id === 'trombone' ? 'slide position' : 'fingering';
  const sounds = facts.transposition ? ` ${facts.transposition.sentencePlain}` : '';
  const description = `How to play ${plain} (${ascii}) on ${who}: the ${how} is ${facts.fingering.text}.${sounds} Diagram, staff position and nearby notes.`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${title} | Arpelio`, description, url, type: 'article',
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
const otherCls = 'block text-sm font-semibold text-[#4a5060] px-4 py-3 rounded-lg border border-[#e5e8ed] bg-white hover:border-accent hover:text-accent transition-colors';
const sectionCls = 'mt-10 md:mt-12 print:hidden';
const h2Cls = 'text-xl font-extrabold text-[#1a1d23] tracking-tight mb-3';

function PagerLink({ refNote, id, direction }) {
  const lower = direction === 'lower';
  const box = 'flex flex-col rounded-lg border border-[#e5e8ed] px-4 py-3';
  if (!refNote) {
    return (
      <div className={`${box} bg-[#f8f9fb] text-[#7a8294] text-sm justify-center ${lower ? '' : 'text-right'}`}>
        {lower ? 'Lowest note on the chart' : 'Highest note on the chart'}
      </div>
    );
  }
  return (
    <Link href={noteHref(id, refNote.slug)} className={`${box} bg-white hover:border-accent transition-colors ${lower ? '' : 'text-right'}`}>
      <span className="text-xs text-[#7a8294]">{lower ? '← Half step lower' : 'Half step higher →'}</span>
      <span className="text-lg font-bold text-[#1a1d23]">{refNote.title.symbolWithOctave}</span>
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
  const symOct = facts.title.symbolWithOctave;
  const chartName = chartNameOf(inst);
  const name = titleName(inst);
  const text = facts.fingering.text;
  const description = facts.fingering.description;
  // Recorder descriptions are not printed (Music Specialist: two were wrong or confusing).
  const showDescription = !recorder && description && description.toLowerCase().replace(/\s*position$/, '') !== text.toLowerCase();
  const slide = id === 'trombone';

  const crumbs = [
    { name: 'Home', href: '/' },
    { name: 'Fingering charts', href: '/instruments' },
    { name: chartName, href: `/instruments/${id}` },
    { name: symOct, href: noteHref(id, facts.slug) },
  ];

  // Facts column
  const factsHeading = recorder ? `Soprano recorder ${symOct} fingering` : slide ? `Trombone ${symOct} slide position` : `${name} ${symOct} fingering`;
  const sentence = recorder
    ? 'Alto recorder uses the same fingerings with different note names.'
    : isTransposing(meta)
      ? facts.transposition.sentence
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

  // Alternates: diagram and text fingering only (their descriptions are not printed). None on recorder:
  // its alternates are not verified (Music Specialist ruling).
  const alternates = recorder ? [] : (f.alternates || []);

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
      <JsonLd data={{ '@context': 'https://schema.org', ...breadcrumbList(crumbs) }} />
      <Nav />
      <main className="px-6 md:px-8 py-6 md:py-8 max-w-[1160px] mx-auto">
        <Breadcrumb items={crumbs} />

        <h1 className="text-2xl md:text-3xl font-extrabold text-[#1a1d23] tracking-tight mb-4 md:mb-6">
          How to play {sym} on {sentenceName(inst)}
          <span className="block mt-1 text-base font-semibold text-[#4a5060] tracking-normal">
            {recorder ? `Soprano recorder ${symOct}` : symOct}
          </span>
        </h1>

        <div className="md:grid md:grid-cols-2 lg:grid-cols-[520px_minmax(0,1fr)] md:gap-8 md:items-start print:grid print:grid-cols-[3.5in_minmax(0,1fr)] print:gap-[0.3in] print:items-start">
          <div className="bg-white border border-[#e5e8ed] rounded-card p-5 md:p-6 print:border-gray-400 print:p-[0.15in] print:break-inside-avoid">
            <div className={family === 'recorder' ? 'flex items-center justify-center gap-6' : 'flex flex-col items-center gap-4'}>
              <StaffNote note={facts.written.written} clef={facts.clef} width={64} className="w-[128px] h-auto" />
              <div className={`w-full flex justify-center ${HERO_PRINT[family]}`}>
                <FingeringDiagram instrumentId={id} elements={f.primary.elements} size={family === 'recorder' || family === 'valves' ? 'lg' : 'md'} />
              </div>
            </div>
            <p className="mt-4 text-center font-mono text-2xl font-bold text-[#1a1d23]">{text}</p>
            {showDescription && <p className="mt-1 text-center text-sm text-[#4a5060]">{description}</p>}
          </div>

          <div className="mt-6 md:mt-0 print:mt-0">
            <h2 className="text-lg font-extrabold text-[#1a1d23] tracking-tight mb-2">{factsHeading}</h2>
            <p className="text-base text-[#1a1d23] mb-4">{sentence}</p>
            <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm">
              <dt className="font-semibold text-[#7a8294]">Fingering</dt>
              <dd className="text-[#1a1d23] font-mono">{text}</dd>
              {!recorder && facts.concert && (
                <>
                  <dt className="font-semibold text-[#7a8294]">Sounds</dt>
                  <dd className="text-[#1a1d23]">concert {facts.concert.symbolWithOctave}{facts.frequency ? ` · ${facts.frequency} Hz` : ''}</dd>
                </>
              )}
              {same && (
                <>
                  <dt className="font-semibold text-[#7a8294]">{sameLabel}</dt>
                  <dd className="text-[#1a1d23]">
                    {same.length
                      ? same.map((n, k) => (
                        <span key={n.slug}>
                          {k > 0 && ' · '}
                          <Link href={noteHref(id, n.slug)} className={linkCls}>{n.title.symbolWithOctave}</Link>
                        </span>
                      ))
                      : `No other note on this chart uses ${text}.`}
                  </dd>
                </>
              )}
            </dl>
            {facts.valves && same && same.length > 0 && (
              <p className="mt-3 text-sm text-[#4a5060]">One fingering plays several notes. The player changes between them with lips and air, not fingers.</p>
            )}
            {facts.slide && same && same.length > 0 && (
              <p className="mt-3 text-sm text-[#4a5060]">One slide position plays several notes. The player changes between them with lips and air, not the slide.</p>
            )}
            {goodToKnow.length > 0 && (
              <>
                <h3 className="mt-5 mb-1.5 text-xs font-bold uppercase tracking-wide text-[#7a8294]">Good to know</h3>
                <ul className="list-disc pl-5 space-y-1 text-sm text-[#4a5060]">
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
          <p className="mt-3 text-sm text-[#4a5060] print:hidden">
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
              {alternates.map((alt, k) => (
                <li key={k} className="bg-white border border-[#e5e8ed] rounded-card p-4 flex flex-col items-center gap-2 print:border-gray-400 print:break-inside-avoid print:p-[0.06in] print:gap-[0.04in]">
                  <div className={`w-full flex justify-center ${ALT_PRINT[family]}`}>
                    <FingeringDiagram instrumentId={id} elements={alt.elements} size="md" />
                  </div>
                  <span className="font-mono text-sm text-[#1a1d23] print:text-[9pt]">{alt.text_notation}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={sectionCls}>
          <h2 className={h2Cls}>Notes around {symOct}</h2>
          <ol className="flex gap-3 overflow-x-auto snap-x pb-2 -mx-6 px-6 md:mx-0 md:px-0 md:grid md:grid-cols-5 md:overflow-visible">
            {strip.map(s => {
              const t = noteTitle(s.note.midi, id);
              const current = s === f;
              return (
                <li key={s.note.written} className={`snap-start shrink-0 ${stripCellWidth} md:w-auto`}>
                  <NoteCell
                    instrumentId={id} clef={facts.clef} label={t.symbolWithOctave} written={primaryWritten(s.note.midi, id)}
                    elements={s.primary.elements} text={s.primary.text_notation} span={span} layout="column"
                    diagramClass={stripDiagram} staffClass="h-[72px] w-auto" staffWidth={52}
                    href={noteHref(id, canonicalNoteSlug(s.note.midi, id))} current={current}
                    classes={{ name: 'text-sm font-bold text-[#1a1d23] text-center leading-tight' }}
                    className={`h-full bg-white border rounded-card p-3 flex flex-col items-center gap-1.5 hover:border-accent transition-colors ${current ? 'border-accent bg-accent-light' : 'border-[#e5e8ed]'}`}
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
            <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {others.map(o => (
                <li key={o.id}>
                  <Link href={noteHref(o.id, o.slug)} className={otherCls}>
                    {`${o.shortName}: reads ${o.title.symbolWithOctave} · `}<span className="font-mono">{o.fingeringText}</span>
                  </Link>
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
                  <Link href={`/scales/${id}/${s.concertKey.slug}`} className={otherCls}>
                    {transposing ? `Concert ${s.concertKey.name} (written ${s.writtenKey.name})` : `${s.concertKey.name} scale`}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#4a5060] max-w-prose">
              {symOct} is outside the one-octave scales on Arpelio.{' '}
              <Link href={`/scales/${id}`} className={linkCls}>All {scaleCount} {sentenceName(inst)} scales</Link>
            </p>
          )}
        </section>

        <section className={sectionCls}>
          <h2 className={h2Cls}>Practice and print</h2>
          <div className="flex flex-wrap gap-3">
            <Link href={`/builder?instrument=${id}&mode=fill&notes=${notesParam([f.note.written])}`}
              className="bg-accent hover:bg-accent-hover text-white rounded-lg px-5 py-2.5 font-bold text-sm transition-colors">
              Make a worksheet with {symOct}
            </Link>
            <Link href={`/sight-reading?inst=${id}&notes=${sightNotes}`}
              className="border border-accent text-accent rounded-lg px-4 py-2.5 text-sm font-semibold hover:bg-accent-light transition-colors">
              Sight-reading with {sym} and nearby notes
            </Link>
            <Link href={`/instruments/${id}`}
              className="border border-accent text-accent rounded-lg px-4 py-2.5 text-sm font-semibold hover:bg-accent-light transition-colors">
              Full {chartName}
            </Link>
            {facts.firstFive?.isFirstFive && (
              <Link href={`/first-five-notes#${id}`}
                className="border border-accent text-accent rounded-lg px-4 py-2.5 text-sm font-semibold hover:bg-accent-light transition-colors">
                Beginning band first five notes
              </Link>
            )}
          </div>
        </section>

        <p className="hidden print:block mt-6 text-[8pt] text-[#6b7385]">arpelio.com/instruments/{id}/{facts.slug}</p>
      </main>
      <Footer />
    </>
  );
}

