# Backlog

Ordered. The orchestrator picks from the top. Sources: SEO audit, strategy report and QA baseline of 2026-12-07 (summarised in `DECISIONS.md`).

## Now

| # | Bet | Source | Owner | Measure |
|---|---|---|---|---|
| R1 | **SEO foundations.** One site-URL constant on the host that really serves pages (www); builder shell server-rendered; tool links crawlable in nav and footer; `/import` in sitemap; search-worded instrument titles and a title template; JSON-LD on tool pages; sibling-chart links and Home breadcrumb; `<main>` landmarks; icons and manifest; fonts through `next/font`. | SEO A1-A5, A7-A10 | web-engineer | Live: every canonical returns 200; `/builder` HTML has an h1; `href="/sight-reading"` and `href="/import"` appear in every page's HTML |
| R2a | **Libraries for new pages:** note slugs and facts, concert major scales per instrument, every-instrument concert chart. | SEO B1, B3; Strategy 1, 3 | notation-engineer | Tests pass for every instrument; Music Specialist signs off the scale spellings and octaves |
| R2b | **One page per note** for recorder, flute and trumpet first, then all visible instruments. | SEO B1 | web-engineer | ~239 static pages in the sitemap, each with unique title and server-rendered fingering |
| R2c | **Scale pages with fingerings** per instrument and concert key, printable. | Strategy 1; SEO B3 | web-engineer | One static page per fitting scale; prints on one US Letter page |
| R2d | **Every-instrument first-five-notes chart**, printable. | Strategy 3 | web-engineer | Page live and printable; states which instruments it covers |

## Next

| # | Bet | Source | Size |
|---|---|---|---|
| N1 | Instrument page as a server component with per-instrument data loading (stops shipping hidden clarinet and saxophone data to every visitor) | SEO A6 | M |
| N2 | Import "whole-band pack": one score, a fingered part for every visible instrument | Strategy 2 | M |
| N3 | Rhythm-only sight reading | Strategy 5; roadmap | S-M |
| N4 | Student practice quiz on a phone from a teacher link | Strategy 4 | M |
| N5 | Sight-reading and import landing pages per instrument, with a server-rendered sample | SEO B4, B5 | M |
| N6 | Per-instrument Open Graph images | SEO A10 | S-M |
| N7 | Note-reading and composing worksheet modes in the builder | Strategy 6 | S-M |
| N8 | Accessible labels on fingering SVGs (`role="img"`, `aria-label`); keyboard access for note cards | SEO A9 | S |
| N9 | Guides section ("How to read a fingering chart", "Concert pitch vs written pitch") | SEO B6 | M |
| N10 | Belt and level path for beginners; embeddable charts | Strategy 7, 8 | M, S |

## Waiting on the owner

These are decisions only the owner can make. Work continues around them.

1. **Primary domain.** `arpelio.com` answers with a 307 (temporary) redirect to `www.arpelio.com`. Tonight the code is being pointed at `www` so canonicals stop pointing at a redirect. In Vercel > Domains, either keep `www` primary and change the apex redirect to 308 (permanent), or make the apex primary. If the apex becomes primary, change one line: `SITE_URL` in `src/data/site.js`. Recommendation: keep `www`, switch the redirect to 308.
2. **Search Console.** Submit `https://www.arpelio.com/sitemap.xml` after tonight's release, and check whether the site is indexed at all (a search for the brand returns piano-arpeggio pages).
3. **AI crawlers.** Cloudflare's managed robots block disallows GPTBot, ClaudeBot, Google-Extended and others, while `public/llms.txt` invites AI assistants to use the site. Pick one. Recommendation: allow them; a teacher asking an assistant for a fingering chart is a visitor.
4. **Clarinet and saxophone.** Every rival covers them and they are probably the highest-volume woodwind searches after recorder and flute. They stay hidden until you say otherwise; the Music Specialist can produce a verification report on what stands in the way.
5. **PDF and photo import in production.** The live import page reads MusicXML only; the PDF/photo path waits on hosting the Python service (`OMR_URL`), which means a paid host.
6. **Analytics events.** Measures such as "share of imports that print a whole-band pack" need custom events; on Vercel Analytics that may need a paid plan.
