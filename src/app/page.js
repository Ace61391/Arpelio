import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import { INSTRUMENTS } from '@/data/instruments';
import { getFingeringsForInstrument } from '@/data/loader';
import FingeringDiagram from '@/components/FingeringDiagram';
import InstrumentTile from '@/components/InstrumentTile';
import WorksheetIcon from '@/components/WorksheetIcon';
import { SITE_URL, SITE_NAME } from '@/data/site';
import { IMPORT_APP, BUILDER_APP, NOTATION_PROGRAMS } from '@/data/structuredData';

// Title and description come from the root layout (title.default).
export const metadata = {
  alternates: { canonical: SITE_URL },
};

const WORKSHEET_TYPES = [
  {
    mode: 'reference',
    title: 'Reference chart',
    desc: 'Every note you pick, with its diagram, staff position, and fingering shorthand. The handout students tape inside their folder.',
  },
  {
    mode: 'identify',
    title: 'Quiz: identify the note',
    desc: 'Students see a filled diagram and write the note name. Tick one box to print the answer key for yourself.',
  },
  {
    mode: 'fill',
    title: 'Quiz: fill the chart',
    desc: 'Students see a note on the staff and fill in the blank diagram by hand. The same note set, tested the other direction.',
  },
];

function InstrumentCard({ inst }) {
  const fingerings = getFingeringsForInstrument(inst.id);
  const beginner = fingerings.filter(f => f.pedagogy?.beginner_note);
  const samples = (beginner.length >= 2 ? beginner : fingerings).slice(0, 2);
  const isHorizontal = inst.id === 'flute' || inst.id === 'trombone';

  return (
    <Link href={`/instruments/${inst.id}`}
      className="bg-white border border-[#e5e8ed] rounded-card p-5 hover:border-accent hover:-translate-y-1 hover:shadow-lg transition-all duration-200 group flex flex-col">
      <InstrumentTile inst={inst} compact />
      {samples.length > 0 && (
        <div className={`${isHorizontal ? 'flex flex-col gap-3' : 'flex gap-4 justify-center'} items-center my-2 flex-1`}>
          {samples.map((f, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <span className="text-xs font-bold text-[#1a1d23]">{f.note.display}</span>
              <div className={isHorizontal ? 'overflow-x-auto max-w-full' : ''}>
                <FingeringDiagram instrumentId={inst.id} elements={f.primary.elements} size="sm" />
              </div>
              <span className="text-[11px] text-[#6b7385] font-mono">{f.primary.text_notation}</span>
            </div>
          ))}
        </div>
      )}
      <span className="text-xs text-accent font-semibold mt-auto pt-2">View all fingerings →</span>
    </Link>
  );
}

export default function Home() {
  const visible = INSTRUMENTS.filter(i => !i.hidden);

  // Derived from the data so the marketing copy can never drift from reality.
  const instrumentCount = visible.length;
  const noteCount = visible.reduce((sum, i) => sum + (i.notes || 0), 0);

  // Structured data — claims only what the site actually provides.
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: `Free fingering charts, printable quiz worksheets, and score import that prints a fingering under every note of your MusicXML music. ${noteCount} verified fingerings across ${instrumentCount} instruments.`,
        inLanguage: 'en',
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
      <main>

      {/* Hero */}
      <section className="px-8 pt-16 pb-12 text-center max-w-[1160px] mx-auto">
        <div className="inline-block bg-accent-light rounded-full px-4 py-1.5 text-sm font-semibold text-accent mb-6">
          For band &amp; elementary music teachers · 100% free
        </div>
        <h1 className="text-4xl md:text-[48px] font-extrabold leading-[1.12] tracking-tight text-[#1a1d23] max-w-[760px] mx-auto mb-5">
          Fingering charts and quiz worksheets, ready to print
        </h1>
        <p className="text-lg text-[#4a5060] leading-relaxed max-w-[620px] mx-auto mb-4">
          Pick an instrument, pick the notes you are teaching this week, and print a reference chart or a quiz — with an answer key. {noteCount} verified fingerings across {instrumentCount} instruments.
        </p>
        <p className="text-base text-[#4a5060] leading-relaxed max-w-[620px] mx-auto mb-4">
          Teaching from your own music? <Link href="/import" className="text-accent font-semibold hover:underline">Score import</Link> opens a MusicXML file and prints the part with a fingering under every note.
        </p>
        <p className="text-sm text-[#7a8294] mb-9">
          No account, nothing to install, no limit on how much you print.
        </p>
        {/* Phones: two equal full-width buttons stacked; sm and up: side by side, never wrapping inside a button.
            Both buttons have a 1px border (transparent on the filled one) so they are the same height. The third
            item is a text link that drops to its own line when the row is too narrow (about 640–900px). */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 justify-center items-stretch sm:items-center max-w-[420px] sm:max-w-none mx-auto">
          <Link href="/builder" className="w-full sm:w-auto whitespace-nowrap text-center bg-accent hover:bg-accent-hover text-white border border-transparent rounded-lg px-6 md:px-8 py-3.5 text-base font-bold transition-all shadow-[0_4px_14px_rgba(79,109,245,0.3)] hover:-translate-y-0.5">
            Build a worksheet
          </Link>
          <Link href="/import" className="w-full sm:w-auto whitespace-nowrap text-center bg-white text-accent border border-accent hover:bg-accent-light rounded-lg px-6 md:px-8 py-3.5 text-base font-bold transition-all">
            Add fingerings to your music
          </Link>
          <Link href="/instruments" className="whitespace-nowrap text-center text-[#4a5060] hover:text-accent px-4 py-3.5 text-base font-semibold transition-all underline underline-offset-4 decoration-[#d0d4dc] hover:decoration-accent">
            or browse the fingering charts
          </Link>
        </div>
      </section>

      {/* Value props */}
      <section className="px-8 pb-4 max-w-[1000px] mx-auto" aria-labelledby="why-arpelio">
        <h2 id="why-arpelio" className="sr-only">Why teachers use Arpelio</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { t: 'Fingerings you can trust', d: 'Every primary fingering is checked against at least two independent published charts, and every brass fingering against the harmonic series. Sources are listed in the FAQ.' },
            { t: 'Charts and quizzes from one list', d: 'Choose your notes once. Print them as a study guide, as a name-the-note quiz, or as blank diagrams to fill in.' },
            { t: 'An answer key in one click', d: 'Tick a box and you get the teacher copy with every answer filled in. Grade a stack of these in a couple of minutes.' },
          ].map(v => (
            <div key={v.t} className="bg-white border border-[#e5e8ed] rounded-2xl p-6">
              <h3 className="text-base font-bold text-[#1a1d23] mb-2">{v.t}</h3>
              <p className="text-sm text-[#4a5060] leading-relaxed">{v.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Score import — a primary tool, next to the builder. Production reads MusicXML only; do not promise PDF or photos here. */}
      <section className="px-8 pt-12" aria-labelledby="score-import">
        <div className="max-w-[1000px] mx-auto bg-white border border-accent-border rounded-2xl p-7 md:p-8 flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="flex-1">
            <h2 id="score-import" className="text-2xl font-extrabold text-[#1a1d23] mb-2 tracking-tight">
              Add fingerings to your own sheet music
            </h2>
            <p className="text-base text-[#4a5060] leading-relaxed mb-3">
              Save a concert-pitch score as uncompressed MusicXML from {NOTATION_PROGRAMS}, and open it here.
              Pick an instrument and Arpelio prints the part, transposed, with a fingering diagram under every note — for any of the {instrumentCount} instruments with charts on this site.
            </p>
            <p className="text-sm text-[#7a8294]">
              Free, no account. The file is read in your browser, not uploaded.
            </p>
          </div>
          <Link href="/import" className="bg-accent hover:bg-accent-hover text-white rounded-lg px-7 py-3.5 text-base font-bold transition-all whitespace-nowrap">
            Open score import
          </Link>
        </div>
      </section>

      {/* Three worksheet types */}
      <section className="px-8 py-16">
        <div className="max-w-[900px] mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold text-[#1a1d23] mb-3 tracking-tight">Three worksheets from the same note list</h2>
            <p className="text-base text-[#4a5060] max-w-[560px] mx-auto">
              Filter to beginner notes or a single octave, uncheck anything you have not taught yet, and print.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {WORKSHEET_TYPES.map(w => (
              <Link key={w.mode} href={`/builder?mode=${w.mode}`}
                className="bg-white border border-[#e5e8ed] rounded-2xl p-6 hover:border-accent hover:-translate-y-1 hover:shadow-lg transition-all duration-200 group flex flex-col">
                <div className="mb-3 text-accent"><WorksheetIcon mode={w.mode} className="w-8 h-8" /></div>
                <h3 className="text-base font-bold text-[#1a1d23] mb-2 group-hover:text-accent transition-colors">{w.title}</h3>
                <p className="text-sm text-[#4a5060] leading-relaxed flex-1">{w.desc}</p>
                <span className="text-xs text-accent font-semibold mt-4">Build this one →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Instruments */}
      <section className="bg-[#f8f9fb] px-8 py-16">
        <div className="max-w-[1160px] mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold text-[#1a1d23] mb-3 tracking-tight">Every note for every instrument</h2>
            <p className="text-base text-[#4a5060] max-w-[560px] mx-auto">
              Click an instrument to see its full range with alternates, common errors, and practice notes — then send any selection straight to the builder.
            </p>
          </div>

          {/* One grid for all instruments: 4 + 3 on desktop, no orphaned rows */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visible.map(inst => <InstrumentCard key={inst.id} inst={inst} />)}
          </div>

          <div className="flex flex-wrap gap-3 justify-center mt-6">
            <Link href="/scales" className="whitespace-nowrap border border-accent text-accent rounded-lg px-4 py-2.5 text-sm font-semibold hover:bg-accent-light transition-colors">
              Concert scale sheets
            </Link>
            <Link href="/first-five-notes" className="whitespace-nowrap border border-accent text-accent rounded-lg px-4 py-2.5 text-sm font-semibold hover:bg-accent-light transition-colors">
              First five notes for beginning band
            </Link>
          </div>

          <p className="text-sm text-[#7a8294] text-center mt-8">
            Clarinet and saxophone charts are not available yet.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="px-8 pb-20 pt-6 text-center">
        <h2 className="text-3xl font-extrabold text-[#1a1d23] mb-4 tracking-tight">Stop drawing fingering charts on the whiteboard</h2>
        <p className="text-base text-[#4a5060] mb-8 max-w-[520px] mx-auto">
          Pick your instrument and this week&apos;s notes. You will have something to hand out in about a minute — free, no account.
        </p>
        <div className="flex gap-3 justify-center items-center flex-wrap">
          <Link href="/builder" className="bg-accent hover:bg-accent-hover text-white rounded-lg px-10 py-4 text-base font-bold transition-all shadow-[0_4px_14px_rgba(79,109,245,0.3)] hover:-translate-y-0.5">
            Build a worksheet
          </Link>
          <Link href="/instruments" className="text-[#4a5060] hover:text-accent px-4 py-4 text-base font-semibold transition-all underline underline-offset-4 decoration-[#d0d4dc] hover:decoration-accent">
            or browse the fingering charts
          </Link>
        </div>
      </section>

      </main>
      <Footer />
    </>
  );
}
