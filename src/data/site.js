// The one place the site's address is written. Production serves pages on www; the apex redirects there,
// so every canonical, og:url, sitemap entry and JSON-LD id must use this, never the bare domain.
export const SITE_URL = 'https://www.arpelio.com';
export const SITE_NAME = 'Arpelio';

// The home page's meta description, also its WebSite JSON-LD description.
export const HOME_DESCRIPTION =
  'Free fingering charts for recorder, flute, trumpet, horn, trombone, euphonium and tuba: a page per note, printable quizzes and fingerings under your music.';

// Absolute URL for a path on the site: absoluteUrl('/faq') -> https://www.arpelio.com/faq
export const absoluteUrl = (path = '/') => (path === '/' ? SITE_URL : `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`);

// Open Graph fields every page shares. A page's openGraph replaces the layout's whole object, so each page
// spreads this in and sets its own type ('article' on note pages and scale sheets, 'website' elsewhere).
export const OG_BASE = { siteName: SITE_NAME, locale: 'en_US' };

// Sitemap <lastmod> per page type: the date that type's content last changed, set by hand (never a build-time
// date). Bump the matching entry in any release that changes that content.
export const LASTMOD = {
  notes: '2026-12-08',
  scales: '2026-12-08',
  charts: '2026-12-08',
  firstFive: '2026-12-08',
  home: '2026-12-08',
  indexes: '2026-12-08',
  tools: '2026-12-08',
  faq: '2026-12-08',
  legal: '2026-12-07',
};
