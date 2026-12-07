/** @type {import('next').NextConfig} */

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
};

module.exports = nextConfig;
