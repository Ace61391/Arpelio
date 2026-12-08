# Decision log

Newest first. Each entry: what was decided, why, how success is measured, and (added later) the result. Pushes to `main` are logged here too.

## 2026-12-08

### P-004: Push v45 to main (fingerings in words, design system, accuracy corrections)
**Pushed.** `cb68ead` on top of v44. Pillar 1 (reference): every note page, scale sheet and chart page states the fingering in words computed by `src/lib/fingeringWords.js`; titles say Sharp and Flat; other octaves linked; every diagram has words for screen readers. The chart data's unverified prose is hidden behind `SHOW_DATA_PROSE`. Site-wide colour, type, button, focus and touch-target system; phone chart layouts; chart print; a 404 that shows the instrument's notes. `/import` no longer crashes on malformed files.
**Gate, two rounds.** Round 1: Reviewer pass; QA fail (sideways scroll at 320 px on 98 pages, layout shift above 0.1 on phones); Music Specialist fail (five text faults); Product Designer five High layout faults. Round 2 after fixes: QA pass (342 URLs, 0 overflow, CLS at most 0.013, 239 + 78 + 1 pages each print on one sheet, seeded sheets byte-identical to v44, 14 malformed files handled); Reviewer pass; Music Specialist pass (239 note pages, 78 scale sheets, 7 charts, zero faults); Product Designer "ship after one fix" (ragged card bottoms from `items-start`).
**Applied after the last gate run (checked by the orchestrator only).** Removed `items-start` and made the opened card span the full row: card bottoms measured equal on all 7 charts at 375, 768 and 1280, closed and opened; chart print counts unchanged; two screenshots read. Replaced a regex in `cleanScoreText` that backtracked exponentially on crafted input (400 trailing comments now 0 ms). 147/147 tests, lint, validate, build, `sight_check` 23/23.
**Decisions made by the orchestrator in this release (all reversible, none deletes data).**
- Accuracy claims corrected to what `docs/fingering-verification.md` supports (Music Specialist ruling). The old claim, "at least two independent published charts", was false for horn, tuba and euphonium F♯4 to B♭4.
- Recorder chart is labelled soprano; its alternates are hidden (`SHOW_RECORDER_ALTERNATES = false`) because three are German-system fingerings on an English chart and their warnings were in the hidden prose. Showing them again is the owner's call.
- Beginner filter shown only on recorder, trumpet and French horn (`BEGINNER_FILTER_INSTRUMENTS`); the flags for the other four omit first-five notes. Correcting the flags is the owner's call (data).
- `/import` grew 1.2 kB over the 1 kB route budget for the malformed-file check; accepted.
**Live check.** 14 routes 200 with new titles and www canonicals; sitemap 342 with 342 lastmod; alias 308; hidden instruments 404; unknown note 404; two font preloads present; old claims absent; `sight_check` passes against production.
**Known and carried to Release 5.** B♭ note pages link to an A♯ worksheet (builder matches by sharp spelling); nav link overlaps the logo at 320 px (also v44); breadcrumb parents truncate to stubs on phones; flute shorthand wraps on 15 scale sheets; print staves small and pale; builder default sheet prints on two pages; fallback font tuned on Windows Chrome only; raw chart data incl. hidden prose still ships in a client chunk; empty Alternates column on horn and euphonium; home and /instruments promise alternates without "where the chart has them".

### P-003: Push v44 to main (whole-band pack, rhythm reading)
**Pushed.** `a5fce3f` on top of v43. Pillar 2 (fingerings on your music): one melody becomes a fingered part for flute, trumpet, horn, trombone, euphonium and tuba, with optional recorder, a parts table, per-part view, print and download, and a ZIP. 8va lines are dropped from parts moved by octaves. Also `/rhythm-reading` (beta) with student copy, practice copy and answer key; `/sight-reading` no longer shifts on load and its level labels say what the levels produce.
**Gate.** validate pass (312), 134/134 tests, lint 0 errors, build 351 static pages. Reviewer failed round 1 on a stale toolbar after leaving the pack view (a trumpet part could be saved without its transposition); fixed, then passed with a full state table. QA passed both rounds: 342 sitemap URLs clean, 90 pack parts rendered with correct transposition, counts on 54 rhythm sheets match the library note by note, woodblock timings exact, focus 80/80, CLS at most 0.03, sight-reading and single-instrument import identical to production. Music Specialist: 1,920 rhythm sheets and five fixtures of band parts with zero musical defects; two false sentences in copy corrected. Product Designer (first pre-ship visual review): nothing blocking.
**Applied after the last QA run (checked by the orchestrator: build, tests, lint, `sight_check` 23/23, label widths measured at seven screen widths, two screenshots read).** ZIP button made secondary with a next-step line (designer H1), status green darkened for contrast, a non-breaking space in one FAQ example, the rhythm select given more room so the new level label fits from 360 px up (still clipped at 320).
**Live check.** `/rhythm-reading` 200 with its own title and canonical; nine other routes 200; sitemap 342; hidden instruments 404; `sight_check` passes against production.
**Known and carried to Release 4.** A truncated MusicXML file crashes `/import` (also on v43); a render error message can stay after switching views; a rhythm sheet re-opened on `/import` is offered as a transposed flute part; 44 px targets and one segmented-control style on the new controls; horn parts can sit as high as written C6 (octave picker uses the median note only: 9 of 140 fixture pairs would move with a top-note limit; left for the owner).
**Strategy note.** Rhythm reading does not pass the test in `STRATEGY.md`. It shipped because it was finished and verified; it gets no further investment.

### D-007: One purpose: the place to find a fingering
**Decision (owner's direction, 2026-12-08; strategy written by the orchestrator in `STRATEGY.md`).** Every bet must answer a fingering question, put fingerings where the player is looking, or make an existing fingering answer more correct, readable or findable. Work that passes none of the three is not built.
**Consequences.** Rhythm reading ships in Release 3 because it is finished and verified, then gets no further investment and no place in the headline. Backlog items N7 (composing worksheets), N10 (belt path) and the saved rhythm ideas drop below everything that serves the three pillars. Release 5 restates the home page, navigation and titles around the purpose. Coverage (clarinet and saxophone first) is named as the largest gap and remains the owner's decision.
**Measure.** Each release names its pillar and a countable measure; Search Console queries containing "fingering", "slide position" or "how to play" once data exists.

### O-001: Owner made the apex redirect permanent and submitted the sitemap
**Owner, 2026-12-08.** Vercel now redirects `arpelio.com` to `www.arpelio.com` with 308 (was 307), and `https://www.arpelio.com/sitemap.xml` is submitted in Search Console.
**Checked.** curl: apex root and a deep path return one 308 to the same path on www; `http://` apex takes two hops (308 to https apex, 308 to www); www pages name themselves as canonical (home, a chart, a scale sheet, a note page).
**Follows.** D-004 stands as built: www is the canonical host and `SITE_URL` needs no change. Nobody should edit `metadataBase` or canonicals for this.

### P-002: Push v43 to main (note pages, scale sheets, first-five chart)
**Pushed.** `af7b7fe` on top of v42: 239 note pages, 78 scale sheets with `/scales` and one index per instrument, `/first-five-notes`, 211 generated alias redirects (`src/data/redirects.json`, written in `prebuild`), a builder URL that mirrors what is shown, and the band-pack and rhythm-reading libraries (no page uses them yet).
**Gate.** validate pass (312), 110/110 tests, lint 0 errors, build 350 static pages. QA round 1 failed on print (first-five on two pages, 11 note pages on two pages); after the fix round QA passed: 341 sitemap URLs clean, 211 redirects each one 308 to a live page, 318/318 printable pages on exactly one sheet, 1,194 staff rows aligned, `sight_check` 23/23, engraving lint clean (14 import cases, 36 sight-reading cases), import and sight-reading pixel-identical to production. Reviewer passed web and libraries (8,640 pitched sheets and 720 playback runs identical to the previous commit). Music Specialist failed twice, each time on text taken from chart data, and passed everything computed.
**Decisions taken on the way.**
- New pages print no tips and no alternate descriptions; recorder pages print no fingering description and no alternates. The chart data's prose is not reliable enough to repeat on pages that rank (backlog, owner item 11).
- No register label on note pages (the data called trumpet third-space C sharp "high register").
- D-006 corrected: the recorder pinched-thumb note goes on every scale above D5 (G, F, B flat, A), not only B flat and A.
- `/sight-reading` First Load JS rose from 137 to 139 kB from library code for rhythm reading that ships before its page. Accepted for one release because Release 3 uses it.
- Hidden instruments could be opened on `/sight-reading` by URL since v40; now they fall back to recorder.
**After the push (applied after the last QA run, checked by the orchestrator: build, tests, page counts for the 78 sheets and first-five, built HTML).** Live check on www: new routes 200 with one "| Arpelio" and own canonical, three alias URLs 308 to the right page, hidden instruments and unknown notes 404, sitemap 341.
**Not verified.** Printing outside Chrome; which Node version Vercel builds with (the redirect generator needs 20.19+ or 22.7+; the deploy succeeded, so it is new enough today).

## 2026-12-07

### P-001: Push v41 + v42 to main (SEO foundations)
**What shipped.** v41: the agent team, charter, decision log, backlog and CI. v42: canonical host on www through one `SITE_URL`; `/builder` static with its heading, explainer and instrument picker in the HTML; tool links crawlable in nav and footer; `/import` in the sitemap; search-worded instrument titles with a `%s | Arpelio` template; JSON-LD on the tool pages and `/instruments`; breadcrumbs, sibling-chart links and `<main>` landmarks; note cards as buttons; manifest, favicon and apple icon; fonts through `next/font` (no request to Google); score import presented as a primary tool that reads MusicXML; honest contact form; FAQ covers import and sight-reading. Also the note, scale and concert-chart libraries, not yet used by any page.
**Gate.** validate pass (312), tests 58/58, lint 0 errors, build pass with every route static. QA round 1 failed on missing brand in instrument titles; fixed; QA round 2 PASS with no Critical or High. Reviewer PASS on the release diff and on the libraries. Music Specialist PASS on library output (78 scales, 239 notes, zero defects). `origin/main` unchanged since v40. First Load JS within 1 kB of baseline on every route.
**Known and carried into the next release.** `/builder?instrument=...` paints the empty builder for ~0.1 s before the chosen instrument appears (layout shift 0.164); the URL keeps a stale `instrument` after another is picked in the page; home hero buttons wrap between 640 and 1000 px; three places on `/import` still say "upload".
**Not acted on (orchestrator's call).** QA noted the home headline still leads with charts and worksheets rather than import. Kept: production import reads MusicXML only, and "fingering chart" is what teachers search for. Revisit when PDF and photo reading is live.
**Result.** Deployed about a minute after the push. Live check on https://www.arpelio.com: 16 routes return 200 with one "| Arpelio" per title; canonicals and all 15 sitemap entries are on www and return 200; `/builder` HTML has its h1 and no "Loading builder"; `/sight-reading` and `/import` are linked from server HTML; robots.txt points at the www sitemap; `/instruments/clarinet` and a missing URL return 404 with their own title; `sight_check.mjs` passes against production. No revert needed.

### D-006: Music Specialist rulings for note pages, scales and the first-five chart
**Rulings (binding).**
- Page names and URLs use the spelling teachers search, whatever the chart data says: B♭, E♭, A♭, F♯ everywhere; C♯ on recorder, flute, trumpet and horn, D♭ on trombone, euphonium and tuba. The other spelling's URL resolves to the primary one. C♭, B♯, E♯ and F♭ are never a page name.
- Scales start on the lowest octave whose written tonic is at or above a floor per instrument (recorder C4, flute D4, trumpet A3, horn G3, trombone and euphonium F2, tuba B♭1). This moves horn concert B♭ to written F4-F5 (in unison with the trumpets), keeps flute off low B (needs a B foot), and gives trombone and euphonium identical octaves.
- Recorder gets C, G, F and D major, plus B♭ and A with a note about the pinched thumb. It is left off the band first-five chart (not a band instrument; sounds an octave higher), and note pages say "soprano recorder".
- Concert pitch names are derived by interval from the written spelling, not read from the data. No frequency or "sounds" statement for recorder.
- Generated text never states harmonic partials, intonation tendencies, alternates not in the data, or easy/hard claims. Register descriptions from the data are not printed (five are false or misleading).
- The `beginner_note` flags omit most of the low brass's first notes; they are not shown on new pages until corrected.
**Source.** Specialist's check of all 84 scales and the first-five chart by script; method-book octaves from Essential Elements, Standard of Excellence and Tradition of Excellence, recalled rather than read (the PDFs could not be read as text).
**Needs a band director's eye** (listed in the backlog): horn concert E♭ octave, trumpet concert G on written A3, low-brass concert F on F2, flute concert D♭ on D♭5, the C♯/D♭ split.

### D-005: Tonight's order is SEO foundations, then pages generated from data
**Decision.** Release 1 fixes what the audit found broken (R1 in the backlog). Release 2 adds page types that answer real searches and that the strategy report also ranks first: one page per note, scale pages with fingerings, and an every-instrument first-five-notes chart. The music logic for those pages is built and tested as libraries first, and the Music Specialist rules on their output before pages ship.
**Why.** The two Direction reports agree: scale sheets are the strategist's first bet and the analyst's B3; per-note pages are what holds the top results for "how to play B flat on flute" (one university site with one page per note). Both are generated from data already verified, so they add roughly 300 indexable pages without new fingering research. Foundations go first because new pages inherit the canonical and linking faults otherwise.
**Not chosen tonight.** Alternate and trill pages (no verified trill data), mic play-along (large, a rival has it free), anything about clarinet and saxophone (owner's decision).
**Measure.** In the backlog table, per bet.

### D-004: Canonical host is www, held in one constant
**Decision.** All canonicals, sitemap entries, Open Graph URLs and JSON-LD ids move from `https://arpelio.com` to `https://www.arpelio.com`, read from one `SITE_URL` constant.
**Why.** Verified with curl: the apex answers 307 to www, while every page served on www declares the apex as canonical, and every sitemap entry redirects. Search engines get contradictory signals on every page. Which host is primary is a Vercel setting (owner-only), so the code follows what production actually serves. If the owner makes the apex primary, one line changes.
**Measure.** After deploy, every canonical and every sitemap `<loc>` returns 200 without a redirect.

### D-003: First night's work is chosen from evidence, not from a list
**Decision.** Before building anything, run the Growth & SEO Analyst, the Product Strategist and a QA baseline in parallel, then pick bets from their reports.
**Why.** The owner asked for better functionality and "perfect SEO". Without a baseline there is no way to tell improvement from change.
**Measure.** Every bet shipped tonight cites a finding from one of the three reports.
**Result.** All three reported. Baseline at v40 (QA, 2026-12-07): validate pass (312 fingerings), 20/20 tests, lint 0 errors and 6 warnings, build pass with 21 static pages. First Load JS: `/` 103 kB, `/builder` 133 kB, `/import` 131 kB, `/instruments` 100 kB, `/instruments/[id]` 129 kB, `/sight-reading` 136 kB, shared 87.4 kB. `sight_check.mjs` passes 23/23 against production (use `SITE_URL=https://www.arpelio.com`). `engraving_lint.mjs` and `download_check.mjs` need `next dev` and write fixtures into `public/`, so they run only when import or engraving changes. Live crawl: 52 internal links all 200, hidden instruments 404, no console errors. Findings that became work: canonical host conflict, `/builder` with no server HTML, tool links not crawlable, import framed as an afterthought beta, a contact form that reports success when nothing was sent, an FAQ answer about the hidden saxophone chart.

### D-002: The orchestrator pushes to main
**Decision (owner).** The orchestrator pushes to `main` without asking once the gate passes. A push deploys to production through Vercel.
**Why.** The owner wants the team to run without a person approving each release.
**Safeguards.** Gate = validate, test, lint and build green on the branch merged with `origin/main`, plus QA pass and Reviewer pass. After each push the live site is checked, and a broken deploy is reverted before it is diagnosed.

### D-001: Team of one orchestrator (Fable 5.2) and nine Opus teammates
**Decision (owner approved the roster).** Replace the four Sonnet agents (`developer`, `frontend-designer`, `music-specialist`, `qa`) with the team in `docs/team/README.md`. `developer` splits into three engineers by part of the repo; `reviewer`, `product-strategist`, `growth-seo-analyst` and `orchestrator` are new.
**Why.** The site grew past what one "developer" definition describes (import, the OMR service and sight-reading did not exist when it was written), and nothing separated the agent that writes a change from the agent that judges it.
**Measure.** Changes reach `main` with a recorded QA pass and Reviewer pass; no push needs reverting.
