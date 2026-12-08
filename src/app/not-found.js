import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import ChartLinkFromPath from '@/components/ChartLinkFromPath';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/buttons';
import { OG_BASE } from '@/data/site';
import { VISIBLE_INSTRUMENTS, chartNameOf } from '@/data/instruments';
import { pageInstrument } from '@/data/musicPages';
import { canonicalNoteSlug, noteTitle } from '@/lib/noteSlug';

// Next already adds <meta name="robots" content="noindex"> to not-found responses, so no robots key here
// (it would print a second tag). openGraph/twitter are replaced so the 404 does not inherit the home page's
// og:url, titles and description from the root layout.
const TITLE = 'Page Not Found';
const DESCRIPTION = 'This page does not exist on Arpelio. Try the fingering charts, the worksheet builder or score import.';

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { ...OG_BASE, title: `${TITLE} | Arpelio`, description: DESCRIPTION, type: 'website' },
  twitter: { card: 'summary', title: `${TITLE} | Arpelio`, description: DESCRIPTION },
};

// Every visible chart's notes (label and note page), so a missing note under /instruments/{id}/ can show its
// instrument's notes. Computed at build time; the client component picks the one in the URL.
function chartNotes() {
  return VISIBLE_INSTRUMENTS.map(inst => {
    const p = pageInstrument(inst.id);
    if (!p) return null;
    return {
      id: inst.id,
      chartName: chartNameOf(inst),
      notes: p.fingerings.map(f => ({
        href: `/instruments/${inst.id}/${canonicalNoteSlug(f.note.midi, inst.id)}`,
        label: noteTitle(f.note.midi, inst.id).symbolWithOctave,
      })),
    };
  }).filter(Boolean);
}

export default function NotFound() {
  return (
    <>
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 py-16 md:py-20 max-w-[760px] mx-auto text-center">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-ink mb-4 tracking-tight">
          Page not found
        </h1>
        <p className="text-base text-body mb-10 max-w-prose mx-auto">
          Sorry, we could not find the page you were looking for. It may have been moved or no longer exists.
        </p>
        <ChartLinkFromPath charts={chartNotes()} />
        <div className="flex flex-wrap gap-3 justify-center">
          <Link href="/" className={BTN_PRIMARY}>Go home</Link>
          <Link href="/instruments" className={BTN_SECONDARY}>Browse instruments</Link>
          <Link href="/builder" className={BTN_SECONDARY}>Worksheet builder</Link>
          <Link href="/import" className={BTN_SECONDARY}>Score import</Link>
          <Link href="/faq" className={BTN_SECONDARY}>FAQ and help</Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
