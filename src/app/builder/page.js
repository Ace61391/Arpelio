import { Suspense } from 'react';
import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import { VISIBLE_INSTRUMENTS, chartNameOf } from '@/data/instruments';
import { asJsonLd, BUILDER_APP } from '@/data/structuredData';
import Builder, { BuilderFromUrl } from './Builder';

// Static server component (○ in the build): it never reads searchParams. The heading, intro, explainer, links
// and JSON-LD are in the static HTML. The builder reads ?mode= / ?instrument= on the client (BuilderFromUrl);
// until then the Suspense fallback is the same builder with no params, so the instrument picker is in the HTML.
// Metadata is in layout.js.

const WORKSHEET_TYPES = [
  {
    mode: 'reference',
    title: 'Reference chart',
    desc: 'Every note you pick, with its fingering diagram, staff position and fingering shorthand. A study guide students keep in their folder.',
  },
  {
    mode: 'identify',
    title: 'Quiz: identify the note',
    desc: 'Students see a filled fingering diagram and write the note name. Tick one box to print the answer key.',
  },
  {
    mode: 'fill',
    title: 'Quiz: fill the chart',
    desc: 'Students see a note on the staff and fill in a blank diagram by hand. The same notes, tested the other way round.',
  },
];

const structuredData = asJsonLd(BUILDER_APP);

// Until the client reads the URL, the static HTML shows the builder with no params. A link such as
// /builder?instrument=bb-trumpet&mode=fill would then paint the "next steps" empty state and jump when the
// worksheet appears. This inline script runs before first paint: when the URL names an instrument it marks
// the fallback so CSS (globals.css) hides the empty state and reserves the panel's space. Plain /builder
// is unchanged.
const FALLBACK_SCRIPT = "if(/[?&]instrument=[^&]/.test(location.search))document.getElementById('builder-fallback').setAttribute('data-instrument','')";

function BuilderFallback() {
  return (
    <div id="builder-fallback">
      <script dangerouslySetInnerHTML={{ __html: FALLBACK_SCRIPT }} />
      <Builder />
    </div>
  );
}

export default function BuilderPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Nav />
      <main className="px-6 md:px-8 py-8 max-w-[1160px] mx-auto print:max-w-none print:px-4">
        <div className="print:hidden">
          <h1 className="text-3xl font-extrabold text-[#1a1d23] tracking-tight mb-2">Worksheet Builder</h1>
          <p className="text-base text-[#4a5060] mb-8">Create reference charts and quiz worksheets. Everything is free.</p>
        </div>

        <Suspense fallback={<BuilderFallback />}>
          <BuilderFromUrl />
        </Suspense>

        {/* Static explainer: what the builder makes and for which instruments */}
        <section className="print:hidden mt-16 border-t border-[#e5e8ed] pt-10" aria-labelledby="builder-about">
          <h2 id="builder-about" className="text-xl font-extrabold text-[#1a1d23] tracking-tight mb-2">
            Three printable worksheets from one list of notes
          </h2>
          <p className="text-sm text-[#4a5060] mb-6 max-w-[720px]">
            Choose an instrument and the notes you are teaching, then print the same list as a study guide or as a quiz.
            Print straight from the browser, or choose &ldquo;Save as PDF&rdquo; in the print dialog. No account needed.
          </p>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {WORKSHEET_TYPES.map(w => (
              <li key={w.mode} className="border border-[#e5e8ed] rounded-xl p-5 bg-white">
                <h3 className="text-base font-bold text-[#1a1d23] mb-1">
                  <Link href={`/builder?mode=${w.mode}`} className="hover:text-accent">{w.title}</Link>
                </h3>
                <p className="text-sm text-[#4a5060] leading-relaxed">{w.desc}</p>
              </li>
            ))}
          </ul>
          <h3 className="text-base font-bold text-[#1a1d23] mb-2">Instruments covered</h3>
          <p className="text-sm text-[#4a5060] mb-3">
            Worksheets use the same verified fingerings as the charts. See the full chart for each instrument:
          </p>
          <ul className="flex flex-wrap gap-2">
            {VISIBLE_INSTRUMENTS.map(inst => (
              <li key={inst.id}>
                <Link href={`/instruments/${inst.id}`}
                  className="inline-block text-sm font-semibold text-[#4a5060] px-3 py-1.5 rounded-lg border border-[#e5e8ed] bg-white hover:border-accent hover:text-accent transition-colors">
                  {chartNameOf(inst)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
