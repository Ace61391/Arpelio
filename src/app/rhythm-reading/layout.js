import { SITE_URL } from '@/data/site';
import { asJsonLd, RHYTHM_READING_APP } from '@/data/structuredData';

const TITLE = 'Rhythm Worksheet Generator – Printable Rhythm Reading with Answer Key';
const DESCRIPTION =
  'Print fresh rhythm reading exercises in 2/4, 3/4 or 4/4, from whole notes to eighth notes, rests and dotted rhythms, with an answer key that shows the counts. Free, no account.';

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: 'Rhythm Reading Builder (Beta) | Arpelio',
    description: DESCRIPTION,
    url: `${SITE_URL}/rhythm-reading`,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Arpelio — Fingering Charts for Every Band Instrument' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rhythm Reading Builder (Beta) | Arpelio',
    description: DESCRIPTION,
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: `${SITE_URL}/rhythm-reading`,
  },
};

const structuredData = asJsonLd(RHYTHM_READING_APP);

export default function RhythmReadingLayout({ children }) {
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
