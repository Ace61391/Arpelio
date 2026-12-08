import { SITE_URL } from './site';

// JSON-LD nodes that appear on more than one page. Each @id is defined once, here, so every page that
// mentions a tool says exactly the same thing about it (home page @graph, and the tool's own page).
// Production import reads uncompressed MusicXML only: do not mention PDF or photos here.
export const NOTATION_PROGRAMS = 'MuseScore, Finale, Sibelius, Dorico and most other notation programs';

const freeWebApp = {
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Any modern web browser',
  browserRequirements: 'Requires JavaScript',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  audience: {
    '@type': 'EducationalAudience',
    educationalRole: 'teacher',
    audienceType: 'Band directors and music teachers',
  },
  isPartOf: { '@id': `${SITE_URL}/#website` },
};

export const IMPORT_APP = {
  '@type': 'WebApplication',
  '@id': `${SITE_URL}/#import`,
  url: `${SITE_URL}/import`,
  name: 'Arpelio Score Import',
  description: `Open a concert-pitch score saved as uncompressed MusicXML from ${NOTATION_PROGRAMS}, pick an instrument, and print the part, transposed, with a fingering diagram under every note.`,
  ...freeWebApp,
};

export const BUILDER_APP = {
  '@type': 'WebApplication',
  '@id': `${SITE_URL}/#builder`,
  url: `${SITE_URL}/builder`,
  name: 'Arpelio Worksheet Builder',
  description: 'Pick an instrument and a set of notes, then print a fingering reference chart or a quiz worksheet with an optional answer key.',
  ...freeWebApp,
};

export const SIGHT_READING_APP = {
  '@type': 'WebApplication',
  '@id': `${SITE_URL}/#sight-reading`,
  url: `${SITE_URL}/sight-reading`,
  name: 'Arpelio Sight-Reading Builder',
  description: 'Pick the notes a class knows and a rhythm level, and print fresh sight-reading exercises that use only those notes, with optional fingering diagrams.',
  ...freeWebApp,
};

export const RHYTHM_READING_APP = {
  '@type': 'WebApplication',
  '@id': `${SITE_URL}/#rhythm-reading`,
  url: `${SITE_URL}/rhythm-reading`,
  name: 'Arpelio Rhythm Reading Builder',
  description: 'Pick a rhythm level and a time signature, and print fresh rhythm reading exercises on a one-line staff, with an answer key that shows the counts.',
  ...freeWebApp,
};

// A single node as a standalone JSON-LD document.
export const asJsonLd = node => ({ '@context': 'https://schema.org', ...node });

// BreadcrumbList for a page: items [{ name, href }], Home first, the same steps as the visible breadcrumb.
export const breadcrumbList = items => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: item.name,
    item: item.href === '/' ? SITE_URL : `${SITE_URL}${item.href}`,
  })),
});
