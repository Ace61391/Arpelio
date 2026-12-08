import './globals.css';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SITE_URL, SITE_NAME, OG_BASE, HOME_DESCRIPTION } from '@/data/site';

// Served from the site itself by next/font (downloaded at build time), not requested from Google by the visitor.
// The CSS variables feed Tailwind's font-sans / font-display / font-body / font-mono (tailwind.config.js).
// The fallback is our own (globals.css, "ArpelioSansFallback"): one Arial face per weight, sized so each weight
// sets text as wide as Plus Jakarta Sans does. next/font's generated fallback is a single face, 2% too wide at
// regular weight and 3% too narrow at bold, so lines near a wrap point broke differently once the web font
// arrived and the page shifted (QA v45 Q2, CLS 0.07-0.16).
const sans = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap', variable: '--font-sans', adjustFontFallback: false, fallback: ['ArpelioSansFallback'] });
const mono = JetBrains_Mono({ subsets: ['latin'], display: 'swap', variable: '--font-mono' });

const DESCRIPTION = HOME_DESCRIPTION;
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
    ...OG_BASE,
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
        {/* First focusable element on every page; every page has one <main id="main" tabIndex={-1} className="focus:outline-none">. */}
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-accent focus:shadow-lg">
          Skip to content
        </a>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
