import Link from 'next/link';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/buttons';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import NotePicker from '@/components/NotePicker';
import PickerExample from '@/components/PickerExample';
import RelatedLink from '@/components/RelatedLink';
import { VISIBLE_INSTRUMENTS, labelOf } from '@/data/instruments';
import { getFingeringsForInstrument } from '@/data/loader';
import FingeringDiagram from '@/components/FingeringDiagram';
import { STRETCH } from '@/components/stretch';
import InstrumentTile from '@/components/InstrumentTile';
import InstrumentRow from '@/components/InstrumentRow';
import { SITE_URL, SITE_NAME, HOME_DESCRIPTION } from '@/data/site';
import { IMPORT_APP, BUILDER_APP, NOTATION_PROGRAMS } from '@/data/structuredData';
import { parseNote, primaryWritten, spokenNote } from '@/lib/noteSlug';

// Release 5 spec, section 1. The description comes from the root layout (HOME_DESCRIPTION).
export const metadata = {
  title: { absolute: 'Fingering Charts for Recorder, Flute and Brass | Arpelio' },
  alternates: { canonical: SITE_URL },
};

const SECTION = 'mt-12 md:mt-16';
const INNER = 'mx-auto max-w-[1160px] px-4 sm:px-6 md:px-8';
const H2 = 'text-xl sm:text-2xl font-bold tracking-tight text-ink';
const LINK = 'text-accent font-semibold underline underline-offset-4 decoration-accent/40 hover:decoration-accent';

// Sample notes on the instrument cards, written pitch (Music Specialist ruling, 2026-12-08).
const SAMPLES = {
  recorder: ['B4', 'A4'],
  flute: ['C5', 'D5'],
  'bb-trumpet': ['C4', 'D4'],
  'french-horn': ['F4', 'G4'],
  trombone: ['Bb2', 'D3'],
  euphonium: ['Bb2', 'C3'],
  'bb-tuba': ['Bb1', 'C2'],
};

const PRINT_CARDS = [
  { title: 'Reference chart', desc: 'The notes you choose, each with its diagram and staff position.', href: '/builder?mode=reference' },
  { title: 'Quiz: identify the note', desc: 'Students see a fingering and write the note name.', href: '/builder?mode=identify' },
  { title: 'Quiz: fill the chart', desc: 'Students see a note and fill in the blank diagram.', href: '/builder?mode=fill' },
  { title: 'Scale sheets', desc: 'Major scales in all twelve concert keys (six on recorder), with a fingering under every note.', href: '/scales' },
  { title: 'First five notes', desc: 'Concert B♭ to F for brass and flute.', href: '/first-five-notes' },
];

function InstrumentCard({ inst }) {
  const fingerings = getFingeringsForInstrument(inst.id);
  const samples = (SAMPLES[inst.id] || [])
    .map(name => fingerings.find(f => f.note.midi === parseNote(name).midi))
    .filter(Boolean);
  const isHorizontal = inst.id === 'flute' || inst.id === 'trombone';

  return (
    // The whole card is clickable through the stretched link at the bottom; only its words are link text,
    // so the diagrams' fingering codes stay out of the link's name.
    <div className="relative bg-white border border-line rounded-card p-4 sm:p-5 hover:border-[#c9ced8] hover:shadow-sm transition-colors flex flex-col focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2">
      <InstrumentTile inst={inst} compact />
      {samples.length > 0 && (
        <div className={`${isHorizontal ? 'flex flex-col gap-3' : 'flex gap-4 justify-center'} items-center my-2 flex-1`}>
          {samples.map(f => (
            <div key={f.note.midi} className="flex flex-col items-center gap-1">
              <span className="text-sm font-bold text-ink">{spokenNote(primaryWritten(f.note.midi, inst.id)).symbolWithOctave}</span>
              <div className={isHorizontal ? 'overflow-x-auto max-w-full' : ''}>
                <FingeringDiagram instrumentId={inst.id} elements={f.primary.elements} size="sm" />
              </div>
              <span className="text-xs text-muted font-mono">{f.primary.text_notation}</span>
            </div>
          ))}
        </div>
      )}
      <Link href={`/instruments/${inst.id}`} className={`inline-flex min-h-11 items-center self-start text-sm font-semibold text-accent mt-auto ${STRETCH}`}>
        Open the chart<span className="sr-only"> for {labelOf(inst)}</span>
      </Link>
    </div>
  );
}

export default function Home() {
  const visible = VISIBLE_INSTRUMENTS;
  // Derived from the data so the copy can never drift from it.
  const instrumentCount = visible.length;
  const trumpet = getFingeringsForInstrument('bb-trumpet');
  const trumpetRange = trumpet.length
    ? `${spokenNote(primaryWritten(trumpet[0].note.midi, 'bb-trumpet')).symbolWithOctave} to ${spokenNote(primaryWritten(trumpet[trumpet.length - 1].note.midi, 'bb-trumpet')).symbolWithOctave}`
    : null;

  // Structured data — claims only what the site actually provides.
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: HOME_DESCRIPTION,
        inLanguage: 'en',
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'Arpelio',
        url: SITE_URL,
        logo: { '@type': 'ImageObject', url: `${SITE_URL}/apple-icon.png`, width: 180, height: 180 },
      },
      IMPORT_APP,
      BUILDER_APP,
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none">

        {/* 1. Hero with the note picker */}
        <section className={`${INNER} pt-6 md:pt-12 text-center`}>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-ink max-w-3xl mx-auto text-balance">
            Fingering charts for recorder, flute and brass
          </h1>
          <p className="mt-4 text-base sm:text-lg leading-relaxed text-body max-w-prose mx-auto text-pretty print:hidden">
            Pick an instrument, then a note, to see its fingering. Print charts and quizzes for class, or add fingerings under your own music.
          </p>
          <NotePicker className="mt-6 mx-auto max-w-3xl" example={<PickerExample />} />
          {/* The picker is the call to action: no filled button in the first screen (design review v46 H1). */}
          <p className="mt-4 text-sm text-body print:hidden">
            Or <Link href="/instruments" className={LINK}>see all fingering charts</Link>
          </p>
        </section>

        {/* 2. Trust line (wording: Music Specialist ruling, 2026-12-08) */}
        <div className={INNER}>
          <p className="mt-8 text-sm text-body text-center max-w-prose mx-auto text-pretty print:hidden">
            Main fingerings are checked against independent charts and, for brass, the harmonic series. Free, no account.{' '}
            <Link href="/faq#accuracy" className={LINK}>How fingerings are checked</Link>
          </p>
        </div>

        {/* 3. Instruments */}
        <section className={`${SECTION} ${INNER}`} aria-labelledby="home-charts">
          <h2 id="home-charts" className={H2}>Fingering charts for {instrumentCount} instruments</h2>
          <p className="mt-2 text-base text-body max-w-prose print:hidden">
            Each chart shows every note from low to high{trumpetRange ? `, for example ${trumpetRange} on trumpet,` : ''} with a diagram, the fingering in words and alternates where the chart has them.
          </p>
          {/* Phones (and print): the compact rows of /instruments (design review v46 M4); from sm: cards with two
              sample fingerings. */}
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:hidden print:!grid print:grid-cols-2 print:gap-2">
            {visible.map(inst => <li key={inst.id}><InstrumentRow inst={inst} /></li>)}
          </ul>
          <p className="hidden print:block mt-3 text-sm text-ink">Fingering charts for {instrumentCount} instruments at arpelio.com/instruments.</p>
          <div className="mt-4 hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 print:!hidden">
            {visible.map(inst => <InstrumentCard key={inst.id} inst={inst} />)}
          </div>
          <div className="mt-4 print:hidden">
            <RelatedLink href="/fingerings">Find a note on any instrument</RelatedLink>
          </div>
        </section>

        {/* 4. Print it for class */}
        <section className={`${SECTION} ${INNER} print:hidden`} aria-labelledby="home-print">
          <h2 id="home-print" className={H2}>Print it for class</h2>
          <p className="mt-2 text-base text-body max-w-prose">
            Pick the notes you are teaching, print, and hand it out. The quizzes come with an answer key.
          </p>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            {PRINT_CARDS.map(c => (
              <Link key={c.href} href={c.href}
                className="bg-white border border-line rounded-card p-4 sm:p-5 hover:border-[#c9ced8] hover:shadow-sm transition-colors flex flex-col">
                <h3 className="text-base font-bold text-ink">{c.title}</h3>
                <p className="mt-1 text-sm text-body flex-1">{c.desc}</p>
                <span className="mt-3 text-sm font-semibold text-accent">Open <span aria-hidden="true">→</span></span>
              </Link>
            ))}
          </div>
        </section>

        {/* 5. Fingerings under your own music. Production reads MusicXML only: do not promise PDF or photos. */}
        <section className={`${SECTION} ${INNER} print:hidden`} aria-labelledby="home-import">
          <div className="rounded-card border border-accent-border bg-white p-4 sm:p-6 md:flex md:items-center md:gap-6">
            <div className="flex-1">
              <h2 id="home-import" className={H2}>Fingerings under your own music</h2>
              <p className="mt-2 text-base text-body max-w-prose">
                Open a MusicXML file from {NOTATION_PROGRAMS} and print the part, transposed, with a fingering under every note. The whole-band pack makes a flute, trumpet, horn, trombone, euphonium and tuba part from one melody.
              </p>
              <p className="mt-2 text-sm text-muted">MusicXML only. The file is read in your browser, not uploaded.</p>
            </div>
            <Link href="/import" className={`${BTN_SECONDARY} mt-4 md:mt-0`}>Open score import</Link>
          </div>
        </section>

        {/* 6. Closing call to action */}
        <section className={`${SECTION} ${INNER} text-center pb-16 print:hidden`} aria-labelledby="home-cta">
          <h2 id="home-cta" className={H2}>Find the fingering, then print it</h2>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center max-w-sm sm:max-w-none mx-auto">
            <Link href="/fingerings" className={`${BTN_PRIMARY} w-full sm:w-auto`}>Find a note</Link>
            <Link href="/builder" className={`${BTN_SECONDARY} w-full sm:w-auto`}>Print a worksheet</Link>
          </div>
        </section>

      </main>
      <Footer />
    </>
  );
}
