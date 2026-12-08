# Release 4 spec: readable pages

Product Designer, 2026-12-08. Builds on v43. Every length below was computed with the live libraries over all 239 notes and 78 scales (`scratchpad/spec/calc3.mjs`, `calc4.mjs`).

**Text rule (binding, all sections).** Fingering text comes only from `fingeringSentence`, `fingeringLabel`, `alternateWords`, `fluteBflatName`, `fingeringPageNote`, `spokenTitle`, `otherOctaves` and `scaleSummary`. Never `description`, `pedagogy.*` or `alt.description` from the data. Recorder: no alternates anywhere (use `alternateWords`, which returns `[]`).

**Shared pieces (build these first).**
- `STRETCH` (put it in `src/components/NoteCell.js` and export it): `relative z-0 after:absolute after:inset-0 after:z-10 after:content-[''] focus:outline-none`. Put it on a `<Link>` whose card wrapper has `relative focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2`. The whole card stays clickable, but only the name is inside the `<a>`, so no SVG text (𝄞, 𝄢, ♯, valve numbers) gets into link text.
- `StaffNote`: put `aria-hidden="true" focusable="false"` on the root `<svg>` everywhere. The staff position is already written out on the note page ("On the 3rd space of the staff."). Decision: no staff label.
- `FingeringDiagram` gets a `label` prop. With a label the `<svg>` gets `role="img" aria-label={label}`; without one it gets `aria-hidden="true" focusable="false"`. Each diagram component in `src/components/diagrams/` only gains a spread of these attributes on its `<svg>`, with no geometry change (see open question 1).

## 1. Note page (`src/app/instruments/[id]/[note]/page.js`)

**Title** (template adds " | Arpelio"): `{shortName} {words}{ / secondaryWords} {Fingering|Slide Position} ({symbolWithOctave})`
- `words` = `spokenTitle(f, id).words`. `secondaryWords` is used only when `facts.secondary` exists: the words for `facts.secondary.symbol` ("D♭" → "D Flat"). Add `secondaryWords` to `spokenTitle` (the notation engineer owns it) rather than parsing it in the page.
- Trumpet: `Trumpet C Sharp / D Flat Fingering (C♯4) | Arpelio` (50 characters)
- Trombone: `Trombone F Slide Position (F3) | Arpelio` (40)
- Flute: `Flute B Flat / A Sharp Fingering (B♭4) | Arpelio` (48)
- Longest of 239: `Trombone F Sharp / G Flat Slide Position (F♯2) | Arpelio` = **56**. All 239 titles are unique.

**Meta description**: `head` = for an accidental, `How to play {wordsWithOctave, "Sharp"/"Flat" lower-cased} ({symbolWithOctave} / {secondary.symbolWithOctave}) on {who}.`; for a natural note, `How to play {symbolWithOctave} on {who}.` `who` is "soprano recorder" for recorder and `sentenceName(inst)` otherwise. Use the first candidate that is ≤ 155 characters:
  1. `{head} {fingeringSentence} Diagram, staff position and other octaves.` (205 of 239 pages)
  2. `{head} {fingeringSentence}` (27)
  3. `{head} The keys for each hand in words, a diagram, the note on the staff and other octaves.` on flute; `{head} The fingering in words, a diagram, the note on the staff and other octaves.` on any other instrument (7 pages)
- `How to play C sharp 4 (C♯4 / D♭4) on trumpet. Press valves 1, 2 and 3. Diagram, staff position and other octaves.` (113)
- `How to play F3 on trombone. Play in 1st position. Diagram, staff position and other octaves.`
- `How to play B flat 4 (B♭4 / A♯4) on flute. Left hand: thumb and index finger. Right hand: index finger and little finger on the E♭ key.` (135, candidate 2)
- Longest: 155. Shortest: 81. The transposition sentence leaves the description; it stays on the page.

**JSON-LD**: one `@graph` holding a `WebPage` (`@id` = url, `url`, `name` = the h1 text, `description`, `inLanguage: 'en'`, `isPartOf: {'@id': SITE_URL + '/#website'}`, `breadcrumb: {'@id': url + '#breadcrumb'}`) and the existing BreadcrumbList with `'@id': url + '#breadcrumb'`. No rating, review or author.

**Element order** (changes in bold):
1. Breadcrumb (unchanged)
2. **`<header className="mb-4 md:mb-6">`** holding:
   - h1 `text-2xl md:text-3xl font-extrabold text-[#1a1d23] tracking-tight`, text `How to play {facts.title.symbol} on {sentenceName}`, e.g. "How to play C♯ (D♭) on trumpet". Nothing else inside the h1.
   - `<p className="mt-1 text-base font-semibold text-[#4a5060]">` with the old sub-line (`C♯4 (D♭4)`; on recorder `Soprano recorder C♯5`). It looks the same as before.
3. Hero card, inside it in this order:
   - staff (aria-hidden)
   - diagram with `label={fingeringLabel(id, f.primary, symOct)}`, e.g. "Trumpet C sharp 4 fingering: valves 1, 2 and 3"
   - code `<p>` (unchanged)
   - **flute B♭4 and B♭5 only**: `<p className="mt-1 text-center text-sm font-semibold text-[#4a5060] print:text-[10pt]">` holding `fluteBflatName(f.primary, f)` with the first letter capitalised ("One-and-one B♭")
   - **the sentence, in place of the old description slot (`showDescription` is deleted)**: `<p className="mt-2 text-center text-base text-[#1a1d23] leading-snug print:text-[11pt]">{fingeringSentence(id, f)}</p>`, shown for every instrument including recorder
   - **page note** when `fingeringPageNote(id)` is set (horn and recorder): `<p className="mt-2 text-center text-xs text-[#6b7385] print:text-[8pt]">`
4. Facts column (unchanged), with **one new `dl` row after "Same fingering"**: `<dt>` "Other octaves", `<dd>` holding the `otherOctaves(...)` items joined by ` · `. Each item is `<Link className={linkCls}>{o.title}</Link>{' '}<span className="font-mono text-xs text-[#7a8294]">({o.fingeringText})</span>`. Put `print:hidden` on both the dt and the dd. Every one of the 239 pages has at least 1 other octave and at most 3.
5. Pager: put a `' '` text node between its two spans. Wrap the arrow in `<span aria-hidden="true">←</span>`. The link text is then "Half step lower C4".
6. **Alternates** (`alternateWords(id, f)`, none on recorder). Each `<li>` in order:
   - on flute B♭, the name: `text-sm font-bold text-[#1a1d23] print:text-[9pt]`, "Thumb B♭" / "Side-lever B♭"
   - the diagram with `label={alt.label}`
   - the code (unchanged)
   - `<p className="text-sm text-[#4a5060] text-center leading-snug print:text-[8pt] print:leading-tight">{alt.sentence}</p>`
7. Notes around: cells use the stretched link (§3). "Concert … on other instruments": `<li className="group relative rounded-lg border border-[#e5e8ed] bg-white px-4 py-3 hover:border-accent transition-colors focus-within:ring-2 focus-within:ring-accent">`, then `<Link className={`${STRETCH} block text-sm font-semibold text-[#4a5060] group-hover:text-accent`}>{shortName}: reads {title}</Link>`, then `<span className="block font-mono text-xs text-[#7a8294] mt-0.5">{fingeringText}</span>`. Scales and practice sections unchanged.

**Print**: the hero sentence, flute B♭ name, page note and alternate sentences print. Other octaves, the pager and all sections below the alternates stay screen-only, as before. Budget: the flute sentence is at most 3 lines at 11pt in the 3.5 in column (about 0.6 in); a B♭ name line is 0.2 in; alternate sentences are at most 3 lines at 8pt (0.35 in). That is under the 1.9 in left on the tallest page. If any page breaks onto a second sheet, add `print:hidden` to the alternate sentences and change nothing else.

**QA**
- All 239 titles are ≤ 60 characters (`<title>`, counted as JS string length), unique, and contain no `|` other than " | Arpelio".
- All 239 descriptions are ≤ 155 characters and contain no `|`, `--` or `T 1` code.
- Each h1's textContent equals `How to play {symbol} on {instrument}` with nothing after it.
- 239 of 239 pages have an "Other octaves" row, and every link in it returns 200.
- No textContent of an `<a>` on the page contains 𝄞, 𝄢, `|` or `--`.
- Each hero `svg[role=img]` has an aria-label that contains no ♯ or ♭.
- Recorder pages have no alternates section.
- Flute B♭4 and B♭5 show the three names.
- 239 of 239 pages print on one Letter page in Chrome; report the smallest bottom margin left.

## 2. Scale sheet (`src/app/scales/[instrument]/[key]/page.js`)

**Title**:
- Transposing (trumpet, horn): `{shortName} Concert {K} Major Scale (Written {W})`
- Others: `{K} Major Scale for {shortName} – Fingerings` (unchanged)

`French Horn Concert E♭ Major Scale (Written B♭) | Arpelio` (57, the longest of 78) · `B♭ Major Scale for Flute – Fingerings | Arpelio` (47). The h1 and breadcrumb stay as they are.

**Description**: `sig` = `writtenKey.signatureWords` with the parenthesised list removed ("2 flats").
- Transposing: `Concert {K} major scale for {who}, written {W} major ({sig}). {lo} to {hi}, up and down, with a fingering under every note. Prints on one page.`
- Others: `{K} major scale for {who} ({sig}): {lo} to {hi}, up and down, with a fingering under every note. Prints on one page.`
- `lo`/`hi` = `ascending[0]` / `ascending[7]` `.spoken.symbolWithOctave`.
- Trumpet: `Concert B♭ major scale for trumpet, written C major (no sharps or flats). C4 to C5, up and down, with a fingering under every note. Prints on one page.`
- Tuba: `B♭ major scale for tuba (2 flats): B♭1 to B♭2, up and down, with a fingering under every note. Prints on one page.` Euphonium differs by its range: B♭2 to B♭3.
- Longest of 78: 154.

**Element order in `SheetHeader`**:
1. h1
2. keyLine
3. **summary**: `<p className="mt-2 mx-auto max-w-[640px] text-sm text-[#1a1d23] leading-snug print:max-w-none print:text-[9pt] print:text-black print:mt-[0.04in]">{scaleSummary(scale, meta)}</p>`
4. "Accidentals are shown on every note."
5. NameLine

Example: "The B♭ major scale for tuba has 2 flats (B♭, E♭). This sheet runs from B♭1 to B♭2: B♭, C, D, E♭, F, G, A, B♭." The summary **prints**. At 9pt across 7.5 in it is 1 line (2 at most, 183 characters, about 0.3 in), so recorder B♭ major keeps about 0.7 in.

Cells use the stretched link (§3).

**QA**
- 78 titles ≤ 60 and unique.
- 78 descriptions ≤ 155.
- Each sheet's summary text equals `scaleSummary` output.
- 78 of 78 sheets print on one page; recorder B♭ major leaves ≥ 0.5 in.
- No `<a>` textContent contains 𝄞, 𝄢 or a fingering code.

## 3. Accessible names and link cards

| Where | Diagram | Staff | Link (visible text → aria-label) |
|---|---|---|---|
| Note hero | `role=img`, `fingeringLabel(id, f.primary, symOct)` | hidden | n/a |
| Note alternates | `role=img`, `alt.label` | n/a | n/a |
| Notes-around strip | hidden | hidden | `C♯4` → `fingeringLabel(id, s.primary, t.symbolWithOctave)` |
| Pager | n/a | n/a | "Half step lower C4", no aria-label |
| Other instruments | n/a | n/a | "Trumpet: reads C♯4", no aria-label; code outside the link |
| Scale cells | hidden | hidden | `E♭` → `fingeringLabel(id, n.fingering.primary, n.spoken.symbolWithOctave)` |
| First-five cells | hidden | hidden | `B♭` → `fingeringLabel(row.id, c.fingering.primary, c.title.symbolWithOctave)` |
| Chart cards (§6) | hidden (the sentence is in the button text) | hidden | "More about C♯4" |
| Chart card alternates panel | `role=img`, `alt.label` | n/a | n/a |

Examples:
- Trumpet: "Trumpet C sharp 4 fingering: valves 1, 2 and 3"
- Trombone alternate: "Trombone F 3 alternate slide position: 6th"
- Recorder: "Soprano recorder C sharp 5 fingering: holes 1 and 2 covered, thumb hole open"

**`NoteCell` with `href`**: change the wrapper element from `<Link>` to `<div className={`relative ${className} focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2`}>`. Render the name as `<Link href aria-label={ariaLabel} className={`${c.name} ${STRETCH}`}>{label}</Link>` in place of the name `<span>`. Degree, staff, diagram, code and caption stay outside the link, as plain text or hidden SVG. With `current`, the cell stays a `div` with `aria-current`. The look is unchanged, hover included (`hover:` on the wrapper still works).

**QA** (run on every built HTML page)
- No `<a>` textContent matches `/[𝄞𝄢|]|--|\d-\d/`.
- Every `svg` inside `main` has either `role="img"` and a non-empty aria-label, or `aria-hidden="true"`.
- No aria-label contains ♯ or ♭.
- axe shows no "link-name" or "svg-img-alt" violations on 1 page of each type.

## 4. Titles and descriptions elsewhere

Titles below are the full rendered title; the template adds " | Arpelio". The og and twitter titles equal the full title.

| Page | Title | Description |
|---|---|---|
| `/first-five-notes` | First Five Notes for Band – Fingering Chart (53) | Concert B♭, C, D, E♭ and F for flute, trumpet, French horn, trombone, euphonium and tuba: the note each player reads and its fingering, on one page. (148) |
| `/scales` | Concert Major Scales for Band – Printable Sheets (58) | All 12 concert major scales for flute, trumpet, French horn, trombone, euphonium and tuba, plus 6 for recorder. One octave, a fingering under every note. (153) |
| `/instruments` | Band Instrument Fingering Charts – Printable (54) | Free fingering charts for recorder, flute, trumpet, French horn, trombone, euphonium and tuba: every note with a diagram. Print a chart or a quiz. (146) |
| home (`layout.js` DESCRIPTION) | unchanged (59) | Free fingering charts for 7 band instruments, printable quiz worksheets with answer keys, and score import that puts a fingering under every note. (146) |
| `/faq` | unchanged (49) | Answers about the fingering charts, the worksheet builder, score import with a fingering under every note, the sight-reading builder and printing. (146) |

Also apply to the JSON-LD `WebSite.description` on home.

**QA**: a crawl of every sitemap URL finds no `<title>` over 60 and no meta description over 155.

## 5. Headings

- `KeyReference.js`: `<h3>` → `<h2>` with the same classes (`text-sm font-bold text-[#4a5060] mb-3 text-center`). Chart pages then read h1 → h2 (Key Reference) → h2 (All N …) → h2 (More …).
- `/sight-reading` and `/rhythm-reading`: replace the h1 block with `<div className="flex items-center gap-3 flex-wrap mb-2"><h1 className="text-3xl font-extrabold text-[#1a1d23] tracking-tight">Sight-Reading Builder</h1><span className="text-[11px] font-bold uppercase tracking-wide text-accent bg-accent-light rounded px-2 py-1">Beta</span></div>`. It looks the same.

**QA**
- No page skips a heading level (h1 → h3) in its main content.
- h1 textContent is exactly "Sight-Reading Builder" / "Rhythm Reading Builder".
- Screenshots at 375 and 1160 px match v43.

## 6. Chart pages (`InstrumentChart.js`, `page.js`)

`const SHOW_DATA_PROSE = false;` at the top of `InstrumentChart.js`. While it is false, `alt.description`, `practice_tips` and `common_errors` are never rendered. The word data is computed on the server in `page.js` and added to each `noteLinks[written]` entry, so the client bundle does not grow: `{ href, label, sentence, alternates: [{ text, sentence, label, name }] }`. `name` is `fluteBflatName(...)` capitalised, otherwise null. `alternates` comes from `alternateWords`, so recorder has none.

**Card** (replaces the outer `<button>`):
- Wrapper `<div className="bg-white border rounded-card p-4 flex flex-col items-center gap-2 transition-all hover:-translate-y-0.5 {selected ? 'border-accent shadow-md' : 'border-[#e5e8ed] hover:border-[#d0d4dc]'}">`. Inside it, in order:
  1. `<button type="button" aria-pressed className="w-full flex flex-col items-center gap-2 cursor-pointer rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2">`, holding the name row and "+N alt" badge (N = the computed alternates count), the staff, the diagram (aria-hidden), the code, and **`<span className="block text-xs text-[#4a5060] text-center leading-snug">{sentence}</span>`**
  2. If selected and alternates exist: the panel moves out of the button and becomes a `<div>` with the same classes. Each alternate shows the name (flute B♭, `text-xs font-bold text-[#1a1d23]`), the diagram (`label`), the code, and `<span className="block text-[11px] text-[#4a5060] text-center leading-snug">{sentence}</span>`.
  3. `<Link href className="mt-auto pt-1 text-xs font-semibold text-accent hover:underline">More about {label}<span aria-hidden="true"> →</span></Link>`
- Examples:
  - Trumpet C♯4 card: "C♯4 / 1-2-3 / Press valves 1, 2 and 3. / More about C♯4 →"
  - Flute B♭4 card selected: thumb and side-lever alternates, each named, with its sentence

**All-notes table**: columns Note | Fingering | In words | Alternates. On recorder the Alternates column is omitted.
- "In words": `<td className="px-4 py-3 text-[#4a5060] min-w-[220px]">{sentence}</td>`.
- Alternates: `<td className="px-4 py-3 text-[#4a5060] min-w-[200px]">` with one `<span className="block">` per alternate. Each holds an optional `{name}: ` prefix, `<span className="font-mono">{text}</span>`, then ` – {sentence}`. Use `—` when there are none.
- Intro line: "The complete written range, lowest to highest, with each fingering in words and its alternates." On recorder, end it at "…in words."
- "Teaching notes" renders only when `SHOW_DATA_PROSE` is true.

Filters, hole-style toggle and print are unchanged.

**QA**
- No chart page's HTML contains any `practice_tips`, `common_errors` or `alt.description` string from the data (grep the build).
- Every card has a "More about" link that returns 200.
- Recorder chart has no "+alt" badge and no Alternates column.
- Lint finds no `<a>` inside a `<button>`.

## 7. Technical items

- **og**: in `src/data/site.js`, `export const OG_BASE = { siteName: SITE_NAME, locale: 'en_US' }`. Spread it into every `openGraph` object (a page's openGraph replaces the layout's whole). Every page sets `type`: `'article'` on note pages and scale sheets, `'website'` everywhere else. QA: each built HTML has exactly one `og:type` and one `og:site_name`.
- **Sitemap `lastModified`**: in `src/data/site.js`, `export const LASTMOD = { notes, scales, charts, firstFive, home, indexes, tools, faq, legal }` holding ISO dates. Set each by hand to the date its page type's content last changed: the release 4 ship date for notes, scales, charts, firstFive, indexes, home and faq; `git log -1 --format=%cs -- <file>` today for the others. The orchestrator bumps them in any release that changes that content. No build-time `new Date()`. QA: every `<url>` has a `<lastmod>` and none is later than the deploy date.
- **Home JSON-LD**: add `{ '@type': 'Organization', '@id': SITE_URL + '/#organization', name: 'Arpelio', url: SITE_URL, logo: { '@type': 'ImageObject', url: SITE_URL + '/apple-icon.png', width: 180, height: 180 } }` to the `@graph`, and `publisher: { '@id': SITE_URL + '/#organization' }` on the WebSite. QA: `/apple-icon.png` returns 200 as image/png on www, and the Rich Results test is valid.
- **Note page WebPage JSON-LD**: as in §1. No `aggregateRating`, `review` or invented `author` anywhere (grep the build).

## Open questions
1. The `role`/`aria-label`/`aria-hidden` spread touches the 4 visible diagram files in the frozen `src/components/diagrams/`, attributes only. If the orchestrator rules that out, the fallback is a `<span role="img" aria-label className="block w-full">` wrapper inside `FingeringDiagram`, and the hero `flex justify-center` must then centre the span's child (`[&>span]:flex [&>span]:justify-center`).
2. `spokenTitle` needs `secondaryWords` (notation engineer), or the page derives it from `facts.secondary.symbol`. Library preferred.
3. Recorder chart cards lose their alternates under the binding rule. This is a visible change on the most-used chart; please confirm.
4. The Organization logo is the 180 px apple icon. Google prefers ≥ 112 px, so it qualifies, but a square 512 px PNG would be better (next release, with the OG images).
5. Label-in-name: strip, scale and first-five links show "C♯4" but are named "Trumpet C sharp 4 fingering: …". Speech-input users saying "C sharp 4" still match. Accept, or drop the aria-label and rely on the visible text.

---

## Orchestrator decisions on the open questions (2026-12-08)

1. **Diagram files are not edited.** `src/components/diagrams/` stays untouched (another contributor owns it and geometry is frozen). Use the wrapper fallback: the accessible name goes on a wrapping element with `role="img"` and `aria-label`, and the SVG inside is `aria-hidden`.
2. **`secondaryWords` goes in the library** (`spokenTitle` in `src/lib/noteSlug.js`), with a test.
3. **The recorder chart page keeps its alternates** (diagram and text fingering only, no description). Removing them is more than hiding prose and they are on a much-used live page; whether unverified recorder alternates stay is put to the owner. Note pages still show none.
4. **Logo:** use `/apple-icon.png` now; a 512 px logo comes with the per-page images in Release 5.
5. **Link names:** no `aria-label` on note-cell links. The link's text stays the visible note name, followed by a visually hidden span carrying the words from `fingeringLabel`, so the accessible name starts with what is seen.
