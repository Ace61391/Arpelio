import { SITE_URL, OG_BASE } from '@/data/site';
import { asJsonLd, IMPORT_APP, NOTATION_PROGRAMS } from '@/data/structuredData';

// What works in production today: MusicXML in, a part with a fingering under every note out.
// PDF and photo reading is gated on NEXT_PUBLIC_OMR_URL (page.js) and is not live, so it is not promised here.
const TITLE = 'Add Fingerings to Sheet Music – Free Score Import';
// The file is opened in the browser, not uploaded (privacy page), so the copy says "open", not "upload".
const DESCRIPTION =
  'Open an uncompressed MusicXML (.musicxml or .xml) file from MuseScore, Finale, Sibelius or Dorico and print the part with a fingering under every note.';

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    ...OG_BASE,
    type: 'website',
    title: `${TITLE} | Arpelio`,
    description: DESCRIPTION,
    url: `${SITE_URL}/import`,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Arpelio — fingering charts for recorder, flute and brass' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${TITLE} | Arpelio`,
    description: DESCRIPTION,
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: `${SITE_URL}/import`,
  },
};

const structuredData = asJsonLd(IMPORT_APP);

export default function ImportLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      {children}
    </>
  );
}
