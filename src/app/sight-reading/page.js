import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import SightReadingBuilder from './SightReadingBuilder';

// Static server component: heading and intro in the HTML; the builder (shared with /rhythm-reading)
// reads its settings from the URL on the client. Metadata and JSON-LD are in layout.js.
export default function SightReadingPage() {
  return (
    <>
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 py-8 max-w-[1160px] mx-auto print:p-0 print:max-w-none">
        <div className="no-print mb-6">
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">Sight-Reading Builder</h1>
            <span className="text-xs font-bold uppercase tracking-wide text-accent bg-accent-light rounded px-2 py-1">Beta</span>
          </div>
          <p className="text-sm text-body max-w-prose">
            Tick the notes your students know. You get fresh reading exercises that use only those notes, with fingering
            diagrams you can fade out as they learn. Print a new sheet every lesson, or share the link so the whole class
            gets the same one.
          </p>
        </div>

        <SightReadingBuilder mode="notes" />
      </main>
      <Footer />
    </>
  );
}
