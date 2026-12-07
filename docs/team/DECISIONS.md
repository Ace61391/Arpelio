# Decision log

Newest first. Each entry: what was decided, why, how success is measured, and (added later) the result. Pushes to `main` are logged here too.

## 2026-12-07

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
