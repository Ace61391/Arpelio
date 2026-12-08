/** @type {import('next').NextConfig} */
const path = require('path');

// Permanent redirects from other spellings of a note or key to its page, e.g.
//   /instruments/flute/a-sharp-4      -> /instruments/flute/b-flat-4
//   /instruments/flute/c-flat-5       -> /instruments/flute/b-4
//   /scales/flute/a-sharp-major       -> /scales/flute/b-flat-major
// They live here, not in the pages: Next 14 prerenders a page-level permanentRedirect() as a 308 with no
// Location header. src/data/redirects.json is generated from the spelling rules in src/lib by
// scripts/generate-redirects.mjs, which runs before every build (package.json "prebuild").
const nextConfig = {
  async redirects() {
    return require('./src/data/redirects.json');
  },
  // The chart data's free text never reaches the browser (strip-chart-prose-loader.js): client bundles get
  // src/data/*.json without it. Server rendering still reads the full files.
  webpack(config, { isServer }) {
    if (!isServer) {
      config.module.rules.push({
        // Only this project's src/data, never a file in node_modules that happens to sit in the same folders.
        include: path.join(__dirname, 'src', 'data'),
        test: /[\\/]src[\\/]data[\\/](?!redirects\.json$)[^\\/]+\.json$/,
        use: [require.resolve('./strip-chart-prose-loader.js')],
      });
    }
    return config;
  },
};

module.exports = nextConfig;
