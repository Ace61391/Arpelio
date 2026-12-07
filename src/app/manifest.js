// Served at /manifest.webmanifest; Next adds the <link rel="manifest"> tag.
// icon.svg, apple-icon.png and favicon.ico sit beside this file in src/app and are served from the site root.
export default function manifest() {
  return {
    name: 'Arpelio – Fingering Charts, Worksheets & Score Import',
    short_name: 'Arpelio',
    description: 'Free fingering charts, printable quiz worksheets, and fingerings under every note of your own music.',
    start_url: '/',
    display: 'browser',
    background_color: '#ffffff',
    theme_color: '#4f6df5',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
