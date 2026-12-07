// The one place the site's address is written. Production serves pages on www; the apex redirects there,
// so every canonical, og:url, sitemap entry and JSON-LD id must use this, never the bare domain.
export const SITE_URL = 'https://www.arpelio.com';
export const SITE_NAME = 'Arpelio';

// Absolute URL for a path on the site: absoluteUrl('/faq') -> https://www.arpelio.com/faq
export const absoluteUrl = (path = '/') => (path === '/' ? SITE_URL : `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`);
