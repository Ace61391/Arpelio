import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import { RHYTHM_LEVELS, countBar } from '@/lib/sightReading';
import SightReadingBuilder from '../sight-reading/SightReadingBuilder';

// Static server component: the heading, intro and explainer are in the HTML; the builder (shared with
// /sight-reading) runs in rhythm mode and reads its settings from the URL on the client.
// Metadata and JSON-LD are in layout.js.

// Each example's count, exactly as the answer key writes it (countBar on a 4/4 bar, in eighths).
const say = (bar, from = 0, to = bar.length) => countBar(bar).slice(from, to).map(c => c.text).join(' ');
const COUNT_EXAMPLES = [
  ['Half note on beat 1', say([{ dur: 4 }, { dur: 4 }], 0, 1)],
  ['Dotted quarter then eighth on beat 1', say([{ dur: 3 }, { dur: 1 }, { dur: 4 }], 0, 2)],
  ['Quarter rest on beat 3', say([{ dur: 4 }, { dur: 2, rest: true }, { dur: 2 }], 1, 2)],
  ['Two eighths on beat 2', say([{ dur: 2 }, { dur: 1 }, { dur: 1 }, { dur: 4 }], 1, 3)],
  ['Whole note', say([{ dur: 8 }])],
];

const h2 = 'text-xl font-extrabold text-ink tracking-tight mb-3';
const body = 'text-sm text-body';

export default function RhythmReadingPage() {
  return (
    <>
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 py-8 max-w-[1160px] mx-auto print:p-0 print:max-w-none">
        <div className="no-print mb-6">
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">Rhythm Reading Builder</h1>
            <span className="text-xs font-bold uppercase tracking-wide text-accent bg-accent-light rounded px-2 py-1">Beta</span>
          </div>
          <p className="text-sm text-body max-w-prose">
            Pick a rhythm level and a time signature. You get fresh rhythm exercises on a one-line staff, for clapping,
            tapping or counting aloud, and an answer key with the counts written under every note. Print a new sheet every
            lesson, or share the link so the whole class gets the same one.
          </p>
        </div>

        <SightReadingBuilder mode="rhythm" />

        <div className="no-print print:hidden">
          <section className="mt-10 md:mt-12 max-w-prose" aria-labelledby="rhythm-levels">
            <h2 id="rhythm-levels" className={h2}>Rhythm levels</h2>
            <ol className={`${body} list-decimal pl-5 space-y-1`}>
              {RHYTHM_LEVELS.map(r => (
                <li key={r.level}>{r.rhythmLabel}</li>
              ))}
            </ol>
            <p className={`${body} mt-2`}>
              Each level adds to the one before. Whole notes appear only in 4/4 and dotted half notes only in 3/4 and 4/4. In
              2/4 a full measure of rest is written as a whole rest.
            </p>
          </section>

          <section className="mt-10 md:mt-12 max-w-prose" aria-labelledby="rhythm-counts">
            <h2 id="rhythm-counts" className={h2}>How the counts are written</h2>
            <p className={body}>
              Beats are counted 1, 2, 3, 4. The eighth note after a beat is &ldquo;+&rdquo;, said &ldquo;and&rdquo;. Under each
              note the key shows what students say as the note starts. Beats that are held or rested are in parentheses: they
              are counted silently.
            </p>
            <table className="mt-4 text-sm border-collapse">
              <thead>
                <tr className="text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="text-left font-semibold pr-8 pb-2">Rhythm</th>
                  <th scope="col" className="text-left font-semibold pb-2">Count</th>
                </tr>
              </thead>
              <tbody>
                {COUNT_EXAMPLES.map(([rhythm, count]) => (
                  <tr key={rhythm} className="border-t border-line">
                    <th scope="row" className="text-left font-normal text-body pr-8 py-2">{rhythm}</th>
                    <td className="font-mono text-ink py-2 whitespace-nowrap">{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="mt-10 md:mt-12 max-w-prose" aria-labelledby="rhythm-key">
            <h2 id="rhythm-key" className={h2}>A student copy and an answer key</h2>
            <p className={body}>
              Print the sheet with Counts under the notes set to Student, then choose Answer key and print again. The same sheet code always gives
              the same rhythms, so the two pages match bar for bar.
            </p>
          </section>

          <section className="mt-10 md:mt-12 max-w-prose" aria-labelledby="rhythm-share">
            <h2 id="rhythm-share" className={h2}>Share one sheet with the class</h2>
            <p className={body}>
              Every sheet has a code printed at the top. Copy the link, or read out the code, and everyone opens the same exercises.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
