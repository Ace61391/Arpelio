# Backlog

Ordered. The orchestrator picks from the top, and only work that passes the test in `STRATEGY.md` (it must serve finding, reading or using a fingering). Sources: SEO audit, strategy report and QA baseline of 2026-12-07 (summarised in `DECISIONS.md`).

## Now

| # | Bet | Source | Owner | Measure |
|---|---|---|---|---|
| R3 | **Whole-band pack on `/import` and `/rhythm-reading`** (spec: `specs/release-3-band-pack-rhythm-reading.md`). Libraries done; pages being built. | Strategy 2, 5 | web-engineer | Pack: six parts, ZIP, per-part print. Rhythm: own static URL, student copy, practice copy and answer key each print cleanly |
| R4 | **Readable reference pages** (pillar 1): fingering in words on note pages, titles with "flat"/"sharp" under 60 characters, other octaves linked, accessible diagram names, scale-sheet summaries, false chart prose hidden. Libraries done; spec with the designer. | SEO audit of v43 | web-engineer | 239/239 note pages carry the sentence; every title ≤ 60; every diagram has an accessible name |
| R5 | **Say what the site is** (all pillars): home, nav and titles restated around "find the fingering"; a `/fingerings` hub (instrument, then note, in two clicks); one image per note page. | STRATEGY.md; SEO H2 | designer, web-engineer | Home states the purpose in the h1 and first sentence; every note reachable in two clicks from the hub; 317 distinct og:image |
| R6 | **Depth** (pillar 1): alternate-fingering pages and trill pages where data is verified; one page per concert pitch showing every instrument. | STRATEGY.md | music-specialist first | Only verified data printed; pages counted |
| R3b | Move the trombone same-position grouping (exact position text) from the note page into `noteFacts`; skip `redirects.json` by name in `validate-fingerings.mjs`; `/scales` hub uses the shared transposing check. | Reviewer, v43 | notation-engineer, web-engineer | Reviewer notes closed |

## Next

| # | Bet | Source | Size |
|---|---|---|---|
| N1 | Instrument page as a server component with per-instrument data loading (stops shipping hidden clarinet and saxophone data to every visitor) | SEO A6 | M |
| N4 | Student practice quiz on a phone from a teacher link | Strategy 4 | M |
| N5 | Sight-reading and import landing pages per instrument, with a server-rendered sample | SEO B4, B5 | M |
| N6 | Per-instrument Open Graph images | SEO A10 | S-M |
| N7 | Note-reading and composing worksheet modes in the builder | Strategy 6 | S-M |
| N8 | Accessible labels on fingering SVGs (`role="img"`, `aria-label`); keyboard access for note cards | SEO A9 | S |
| N9 | Guides section ("How to read a fingering chart", "Concert pitch vs written pitch") | SEO B6 | M |
| N10 | Belt and level path for beginners; embeddable charts | Strategy 7, 8 | M, S |

## Shipped

- **v42 (2026-12-07):** SEO foundations (R1) and the note, scale and concert-chart libraries (R2a).
- **v43 (2026-12-08):** one page per note (239), scale sheets (78), first-five-notes chart, alias redirects (R2b-d).

## Waiting on the owner

These are decisions only the owner can make. Work continues around them.

1. ~~**Primary domain.**~~ Done by the owner, 2026-12-08: the apex now answers 308 to `www` (checked with curl: `https://arpelio.com/` and a deep path both return 308 to the same path on www, served through Cloudflare with a Vercel id). Canonicals, sitemap and redirect now agree.
2. ~~**Search Console.**~~ Sitemap submitted by the owner, 2026-12-08. Still open for the owner: run "Validate fix" on "Alternate page with proper canonical tag" (Search Console data predates the v42 canonical change of 2026-12-07), and watch the Pages report for indexing. `/instruments/saxophone` will stay "not found": it is a hidden instrument and returns 404 by design.
3. **AI crawlers.** Cloudflare's managed robots block disallows GPTBot, ClaudeBot, Google-Extended and others, while `public/llms.txt` invites AI assistants to use the site. Pick one. Recommendation: allow them; a teacher asking an assistant for a fingering chart is a visitor.
4. **Clarinet and saxophone.** Every rival covers them and they are probably the highest-volume woodwind searches after recorder and flute. They stay hidden until you say otherwise; the Music Specialist can produce a verification report on what stands in the way.
5. **PDF and photo import in production.** The live import page reads MusicXML only; the PDF/photo path waits on hosting the Python service (`OMR_URL`), which means a paid host.
6. **Analytics events.** Measures such as "share of imports that print a whole-band pack" need custom events; on Vercel Analytics that may need a paid plan.
7. **A band director's check of five scale placements.** The Music Specialist chose these from memory of the method books and marked them for confirmation: French horn concert E♭ scale on written B♭3-B♭4; trumpet concert G scale on written A3-A4; trombone and euphonium concert F scale on F2-F3; flute concert D♭ scale on D♭5-D♭6; C♯ as the page name on treble instruments and D♭ on low brass. Each is a one-line change if wrong.
8. **Stray folder.** `src/app/instruments/[id` (no closing bracket, dated 2 August, untracked, not empty) looks like leftover junk. It was left alone because deleting things is your call.
9. **Beginner-note flags and ranges in the chart data.** The Music Specialist found the `beginner_note` flags leave out most of the low brass's first notes (trombone flags F3, A3, B♭3, D4, F4 but not B♭2, C3 or E♭3) and proposed corrections: add flute D♯4 G♯4 D♯5 A♯5; trumpet D5 E5 F5 F♯5 G5; horn D♯4 B4 D5 E5 F5; trombone F2 G2 A2 B♭2 C3 D3 D♯3 E3 G3 G♯3 C4 D♯4; euphonium F2 G2 A2 C3 D3 D♯3 E3 G3 G♯3 D♯4; tuba C2 D2 D♯2 G2 G♯2 D♯3 E3 F3 and remove tuba B♭3; widen beginner ranges (flute top to B♭5, horn top to F5, trombone and euphonium to F2-F4). Not applied: it changes which notes the chart's Beginner filter and the worksheet builder show by default on pages already live, and parts of it (trumpet up to G5 as a first-year note) are the specialist's judgement at medium confidence. Recommendation: apply the low-brass additions, have a band director look at the rest. New pages do not show these flags.
10. **Two notation faults in existing pitched sight-reading sheets.** Found by the Music Specialist while checking the new rhythm-only mode, and confirmed in pitched sheets by the Notation Engineer (1,200 sheets sampled): a full bar of rest in 2/4 is written as a half rest instead of a whole-bar rest (54 cases), and in 4/4 a dotted quarter can start on beat 2 or 4, hiding the middle of the bar (97 cases). Both are fixed in rhythm-only mode. They are not fixed in pitched sheets because any fix changes what an already-shared sheet code or link produces: the rest fix changes only how the rest is drawn; the dotted-quarter fix changes the notes themselves for the affected codes. Recommendation: apply the rest fix (same music, correct notation), and apply the dotted-quarter fix only to codes generated from now on by versioning the code format.
11. **Teaching notes on the live chart pages contain false statements.** The Music Specialist found about twenty in the chart data (for example euphonium B♭2 called the "fundamental", tuba G1 called "pedal register", wrong harmonic partial numbers on trumpet, horn and trombone, an unverified set of recorder alternates). They were live before tonight. The new note and scale pages print no tips and no alternate descriptions, so nothing new repeats them. The full table with replacement wording is in `docs/team/specs/chart-text-corrections.md`. Not applied because it rewrites chart content the other contributor sourced and verified, on one reviewer's judgement. Recommendation: apply the removals now (they only delete false claims), and have the contributor or a teacher check the rewrites.
