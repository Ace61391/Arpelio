import './globals.css';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SITE_URL, SITE_NAME } from '@/data/site';

// Served from the site itself by next/font (downloaded at build time), not requested from Google by the visitor.
// The CSS variables feed Tailwind's font-sans / font-display / font-body / font-mono (tailwind.config.js).
const sans = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap', variable: '--font-sans' });
const mono = JetBrains_Mono({ subsets: ['latin'], display: 'swap', variable: '--font-mono' });

const DESCRIPTION =
  'Free fingering charts for 7 band instruments, printable quiz worksheets with answer keys, and score import that prints a fingering under every note of your MusicXML music.';
const SHORT_DESCRIPTION =
  'Free fingering charts for 7 band instruments, printable quiz worksheets with answer keys, and fingerings under every note of your own music.';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Free Band Fingering Charts & Printable Worksheets | Arpelio',
    template: `%s | ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  keywords: 'fingering chart, band instrument, trumpet fingering, flute fingering, recorder fingering, french horn fingering, trombone slide positions, tuba fingering, euphonium fingering, music education, band director, fingering worksheet, quiz worksheet generator, add fingerings to sheet music, musicxml',
  openGraph: {
    title: 'Arpelio — Fingering Charts, Worksheets & Fingerings for Your Music',
    description: SHORT_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    type: 'website',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Arpelio — fingering charts and printable quiz worksheets for band' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Arpelio — Fingering Charts, Worksheets & Fingerings for Your Music',
    description: SHORT_DESCRIPTION,
    images: ['/og-image.png'],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
