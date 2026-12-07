import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import ChartLinkFromPath from '@/components/ChartLinkFromPath';

// Next already adds <meta name="robots" content="noindex"> to not-found responses, so no robots key here
// (it would print a second tag). openGraph/twitter are replaced so the 404 does not inherit the home page's
// og:url, titles and description from the root layout.
const TITLE = 'Page Not Found';
const DESCRIPTION = 'This page does not exist on Arpelio. Try the fingering charts, the worksheet builder or score import.';

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: `${TITLE} | Arpelio`, description: DESCRIPTION, siteName: 'Arpelio', type: 'website' },
  twitter: { card: 'summary', title: `${TITLE} | Arpelio`, description: DESCRIPTION },
};

export default function NotFound() {
  return (
    <>
      <Nav />
      <main className="px-6 md:px-8 py-20 max-w-[600px] mx-auto text-center">
        <h1 className="text-4xl font-extrabold text-[#1a1d23] mb-4 tracking-tight">
          Page not found
        </h1>
        <p className="text-base text-[#4a5060] mb-10">
          Sorry, we could not find the page you were looking for. It may have been moved or no longer exists.
        </p>
        <ChartLinkFromPath />
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/" className="bg-accent hover:bg-accent-hover text-white rounded-lg px-6 py-3 text-sm font-bold transition-all">
            Go Home
          </Link>
          <Link href="/instruments" className="bg-white text-[#4a5060] border border-[#e5e8ed] hover:border-accent hover:text-accent rounded-lg px-6 py-3 text-sm font-semibold transition-all">
            Browse Instruments
          </Link>
          <Link href="/builder" className="bg-white text-[#4a5060] border border-[#e5e8ed] hover:border-accent hover:text-accent rounded-lg px-6 py-3 text-sm font-semibold transition-all">
            Worksheet Builder
          </Link>
          <Link href="/import" className="bg-white text-[#4a5060] border border-[#e5e8ed] hover:border-accent hover:text-accent rounded-lg px-6 py-3 text-sm font-semibold transition-all">
            Score Import
          </Link>
          <Link href="/faq" className="bg-white text-[#4a5060] border border-[#e5e8ed] hover:border-accent hover:text-accent rounded-lg px-6 py-3 text-sm font-semibold transition-all">
            FAQ & Help
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
