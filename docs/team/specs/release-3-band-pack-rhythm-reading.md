# Release 3 design spec: whole-band pack on /import, rhythm-only sight reading

Author: Product Designer. Status: draft for the orchestrator. The Music Specialist must rule on the items marked **[MS]** before build.

Files read for this spec:
- `src/app/import/page.js`, `src/app/sight-reading/page.js` and `layout.js`, `src/app/builder/Builder.js` (answer-key pattern)
- `src/lib/bandPack.js`, `src/lib/sightReading.js`, `src/lib/engraveFingerings.js`, `src/lib/playback.js`
- `tests/bandPack.test.mjs`, `tests/rhythmReading.test.mjs`
- `src/app/globals.css`, `tailwind.config.js`, `Nav.js`, `Footer.js`, `faq/page.js`, `structuredData.js`

## 0. Rules for both features

1. **Library text is shown verbatim.** This covers `part.message`, `pack.warnings[]` and the count strings. The UI adds the fixed sentences given below and nothing else. It never rewrites a library sentence.
2. **Production reads MusicXML only.** No copy in this release mentions PDF or photos.
3. **Print chrome.** `globals.css` hides `nav`, `footer` and `.no-print` in print. Every new screen-only block gets `no-print`. Engraved pages print through the existing `.score-pages` rules and `@page score`. Those CSS rules do not change.
4. **Clarinet and saxophone.** They are only ever named as "not included yet". This matches the existing /import copy. They are never linked or listed as options.
5. **New components: none.** Every new element below is markup inside the two existing pages, plus one new route that reuses the sight-reading builder (§2g).

## Library changes this spec depends on (Notation Engineer; small)

| # | File | Change | Why |
|---|---|---|---|
| L1 | `engraveFingerings.js` | A way to engrave with **no per-note marks**, for example `display.marks === false`. With it, skip `drawColumn` for every note. Keep the spacing, page headers and returned note positions. | `drawColumn` with a null fingering draws a red note name plus "n/a" under the note. A rhythm sheet calls `fingeringFor` → null for every note, so today every rhythm note would print a red "B / n/a". |
| L2 | `engraveFingerings.js` | An optional `footnote` string. Draw it centred on every page, 0.3in above the bottom edge, about 8pt, fill `#4a5060`, same font as the running header. | The counting explanation on the answer key must be inside the SVG. A printed page is exactly one 11in SVG, so any HTML line would print on a sheet of its own. |
| L3 | `playback.js` | `playSheet({ ..., voice: 'woodblock' })`: events with no `midi` play a short woodblock-like tap. Suggested: 900 Hz sine plus a short noise burst, about 60 ms decay. It must sound clearly different from the count-in click (square wave, 1320/1760 Hz). | Rhythm events have no `midi`, so `tone(concertOf(undefined))` would get a NaN frequency today. The `<midi-unpitched>77` in the XML affects only notation programs that open the downloaded file. Browser playback is a synth. |
| L4 | `sightReading.js` | `generateRhythmSheet` accepts `split`, like the pitched generator. | The page's "3 + 1 bars → 2 + 2" redraw does nothing without it. Count lyrics widen bars, so lone-bar lines are more likely with counts on. |
| L5 | `bandPack.js` `messageFor` | Do not lower-case "French Horn". The message currently reads "outside the french horn chart". Use "horn", or keep the capital F. | Copy quality. |
| L6 | `sightReading.js` `RHYTHM_LEVELS` labels **[MS]** | Level 1 also produces dotted halves (cell duration 6 is level 1), so its label omits a rhythm that appears. Level 4 "dotted rhythms" is only dotted quarter plus eighth. Proposed labels: "Whole, half, dotted half, quarter notes", "+ quarter and half rests", "+ eighth-note pairs", "+ dotted quarter and eighth". | Labels only. Sheet codes do not change. |

---

## 1. Whole-band pack on /import

### 1a. What the feature is, in one sentence the copy must keep
"Every instrument gets the same melody, written in its own key and a comfortable octave, with a fingering under every note." It is **not** an arranger and **not** a score splitter.

### 1b. Placement and content order

The page today has the intro, then the **controls card** (file picker, instrument select or part list, then error, loading and stats lines), then `.score-pages`, then an empty state when no file is open.

New elements, in order:

**(1) Entry block.** It is the last child of the controls card, after the stats line. It shows when `xmlContent` is set and `inspectScore(xmlContent).valid` is true. It does not depend on `rendered`, so a multi-part score can make a pack before any part is viewed.

```
<div className="mt-5 pt-5 border-t border-[#eef0f4] flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
  <div className="flex-1 min-w-0">
    <p className="text-sm font-bold text-[#1a1d23]">Parts for the whole band</p>
    <p className="text-xs text-[#7a8294] mt-0.5 max-w-[560px]">…help…</p>
  </div>
  <button …>Make parts for the whole band</button>
</div>
```
- Help text, exact: "Flute, trumpet, horn, trombone, euphonium and tuba parts from this melody in one step. Everyone plays the same tune, each in their own key and octave. Clarinet and saxophone are not included yet."
- Button, before the pack exists: `border border-accent text-accent hover:bg-accent-light text-sm font-semibold px-4 py-2.5 rounded-lg whitespace-nowrap self-start sm:self-auto transition-colors`.
  - Text: "Make parts for the whole band".
  - While it builds: "Making parts…", with `aria-busy="true"` and `disabled`.
- Once the pack is open, the same button reads "Go to band parts ↓". It scrolls to and focuses the pack heading. The single-instrument select and the part list above it are untouched.

**(2) Band parts card.** A new `<section>` placed between the controls card and `.score-pages`. It is rendered only when the pack is open. Its content order:
1. Heading and summary, with the pack actions on the right.
2. The warnings box, only when `pack.warnings.length > 0`.
3. An options row: "Make the parts from" (multi-part scores only) and the recorder checkbox.
4. The parts table.
5. Footnotes.

**(3) Viewing bar.** It appears directly above `.score-pages` only while a pack part is being viewed. See 1e.

**(4) Empty state.** The existing "Open a concert-pitch score…" block gets one more line (exact): "Teaching the whole band? After you open a score you can make a flute, trumpet, horn, trombone, euphonium and tuba part from it in one step."

### 1c. The band parts card, exactly

```
<section id="band-parts" aria-labelledby="band-parts-title"
  className="no-print bg-white border border-[#e5e8ed] rounded-2xl p-4 sm:p-6 mb-6">
```

**Header:** `<div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between mb-4">`
- Left `<div className="min-w-0">`:
  - `<h2 id="band-parts-title" tabIndex={-1} className="text-lg font-extrabold text-[#1a1d23] tracking-tight focus:outline-none">`: "Band parts: {displayTitle}". With no title, just "Band parts".
  - `<p role="status" aria-live="polite" className="text-sm text-[#4a5060] mt-1 max-w-[620px]">`: the summary sentence (table below).
- Right `<div className="flex flex-col gap-1.5 md:items-end">`:
  - Primary button `bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-sm font-bold px-5 py-2.5 rounded-lg transition-colors w-full sm:w-auto`: "Download all parts (.zip)". It is disabled when `summary.ok === 0`.
  - Help `<p className="text-xs text-[#7a8294] md:text-right max-w-[300px]">`: "MusicXML for {NOTATION_PROGRAMS}, one file per instrument. The files do not contain the fingering diagrams. Print each part below to get them."
  - Text button `text-xs font-semibold text-[#7a8294] hover:text-accent self-start md:self-end`: "Close band parts". It closes the card and returns focus to the entry button.
- ZIP file name: `{asciiFileName(displayTitle || 'Score')} - band parts.zip`.

**Summary sentence** (from `bandPackSummary`; n = `summary.ok`):

| Case | Text |
|---|---|
| all ok, all complete | "{n} parts made. Every note in every part has a fingering." |
| some unmatched | "{n} parts made. {complete} have a fingering for every note; {withUnmatched} have notes outside the chart." Use "has" when the count is 1. |
| every ok part has unmatched notes | "{n} parts made. Every part has notes outside its instrument's chart, so the melody may be wider than one instrument can play. The parts still print, and those notes are marked." |
| `summary.notes === 0` | "No notes were found in this part." For multi-part scores, add " Choose the part with the melody below." |
| any failed (appended) | " {failed} could not be made." |
| none ok (invalid file) | No table and no ZIP button. Instead show the error box below. |

Error box for an unreadable file: `<div role="alert" className="text-sm text-error bg-error-light rounded-lg px-4 py-3">`. Text: "No band parts could be made. {warnings[0]} Export the score again from your notation program as uncompressed MusicXML (.musicxml or .xml)." In practice the entry block is hidden for invalid files, so this is a fallback.

**Warnings box.** Show it only when `pack.warnings.length`. It is calm, not red, and matches the release 2 sheet warning:
```
<div className="rounded-lg border border-warm bg-warm-light px-4 py-3 text-sm text-[#1a1d23] mb-4">
  <p className="font-semibold">About this score</p>
  <ul className="mt-1 list-disc pl-5 space-y-1 text-[#4a5060]">{warnings, verbatim}</ul>
  <p className="mt-2 text-[#4a5060]">{fixed sentence}</p>
</div>
```
- The fixed sentence is shown whenever the box is shown. Exact: "Each instrument gets a copy of the same single line. Arpelio does not split a full score into separate band parts, and it does not pick one note out of a chord."
- No icons and no "Warning" or "Error" words.

**Options row:** `<div className="flex flex-wrap items-end gap-x-6 gap-y-3 mb-4">`
- Multi-part scores only: `<label className="block">`.
  - Label span `block text-xs font-semibold text-[#7a8294] mb-1`: "Make the parts from".
  - `<select className="w-56 max-w-full border border-[#e5e8ed] rounded-lg px-3 py-2 text-sm text-[#1a1d23] bg-white">`, one option per part name, default the first part.
  - Help under it, `block text-xs text-[#7a8294] mt-1`: "Pick the part that has the melody."
  - Changing the part rebuilds the pack with `partId`.
- Checkbox `<label className="flex items-center gap-2 text-sm text-[#4a5060] pb-1.5">` with `<input type="checkbox" className="accent-[#4f6df5] w-4 h-4">`. Label: "Also make a recorder part", then `<span className="text-xs text-[#7a8294]">(soprano recorder, for general music)</span>`.
  - Default off. Ticking it rebuilds with `includeNonBand: true`.
  - **Decision: yes, offer recorder, off by default.** It costs one checkbox, it serves the general-music teacher who is the site's other audience, and leaving it off keeps the band table about band instruments.

**Parts table.** Rows go in band score order: flute, trumpet, horn, trombone, euphonium, tuba, then recorder last. The library returns recorder first, so the UI re-sorts. The ZIP order does not matter.
```
<div className="overflow-x-auto border border-[#e5e8ed] rounded-card">
<table className="w-full text-sm border-collapse">
<caption className="sr-only">Band parts made from {title}: how many notes have a fingering, and what you can do with each part</caption>
<thead className="bg-[#f8f9fb] text-xs uppercase tracking-wide text-[#7a8294]">
  <tr>
    <th scope="col" className="text-left font-semibold px-3 py-2">Part</th>
    <th scope="col" className="hidden sm:table-cell text-left font-semibold px-3 py-2 w-[130px]">Fingerings</th>
    <th scope="col" className="px-3 py-2 w-[120px] sm:w-[250px]"><span className="sr-only">Actions</span></th>
  </tr>
</thead>
```
Each row: `<tr className="border-t border-[#e5e8ed] align-top {viewing ? 'bg-accent-light/40' : ''}">`.

- **Row header** `<th scope="row" className="text-left font-normal px-3 py-3">`:
  - Name: `block font-bold text-[#1a1d23]`, the full name ("B♭ Trumpet", "BB♭ Tuba").
  - Phone only, `sm:hidden block text-xs font-semibold text-[#4a5060] mt-0.5`: "{matched}/{total} with fingerings".
  - Message: `block text-xs text-[#4a5060] mt-1`, `part.message` verbatim. Examples: "Moved down 1 octave to fit the trombone. All 55 notes have a fingering."
  - When `part.unmatched.length`: `block text-xs text-[#8a6413] mt-1`, "Not on the chart: {names}".
    - Names are `part.unmatched` made pretty: `#`→♯ and `b`→♭, octave kept, e.g. "C♯6, D6", joined with ", ".
    - Past 8 names, show the first 8 and "and {k} more".
  - Failed part: the message is in `text-error` and there is no unmatched line.
- **Fingerings cell** `<td className="hidden sm:table-cell px-3 py-3">`:
  - `<span className="font-mono font-semibold text-[#1a1d23]">{matched}/{total}</span>`.
  - Under it, `block text-xs mt-0.5`:
    - Complete: `text-success`, `<span aria-hidden="true">✓ </span>Every note`.
    - Unmatched: `text-[#8a6413]`, "{unmatchedCount} not on chart".
    - Total 0 or failed: `text-[#7a8294]`, "—".
- **Actions cell** `<td className="px-3 py-3"><div className="flex flex-col sm:flex-row gap-2 sm:justify-end">`:
  - "View and print" button: `border border-accent text-accent hover:bg-accent-light text-xs font-semibold px-3 py-2 rounded-lg whitespace-nowrap transition-colors`, with `aria-label="View and print the {name} part"`.
    - While this row is the one being viewed, the label is "Viewing" with `bg-accent-light` and `aria-current="true"`. Clicking it again scrolls to the preview.
  - "MusicXML" button: `border border-[#d0d4dc] hover:border-accent text-[#1a1d23] text-xs font-semibold px-3 py-2 rounded-lg whitespace-nowrap transition-colors`, with `aria-label="Download the {name} part as MusicXML"`. It saves `part.downloadXml` as `part.filename`.
  - Failed part: neither button. Show `<span className="text-xs text-[#7a8294]">Not made</span>` instead.

**Footnotes** under the table, `<div className="mt-3 space-y-1 text-xs text-[#7a8294]">`:
- Always: "Print one part at a time, so you can set the number of copies for each section."
- When any part has unmatched notes: "Notes outside an instrument's chart print with the note name and “n/a” instead of a fingering. Change them in your notation program, or pick a different octave, before handing the part out."

### 1d. Layout at the three widths
- **375.** The card inner width is about 295px. The table has 2 visible columns: Part (about 175px, wrapping) and Actions (120px, two buttons stacked). The header stacks and the ZIP button is full width. The options row wraps, with the select at `max-w-full`.
- **768.** All 3 columns show. The two action buttons sit side by side and the header goes to two columns (`md:`).
- **1160.** Same as 768, with the card spanning the 1096px content width. Messages usually fit on one line.

### 1e. View and print: behaviour, and the decision on "print all"

**One preview, two sources.** The page keeps one OSMD container. Add state `packView` (a pack part id or null).
- **"View and print"**:
  - Sets `packView = id`.
  - The engraving effect loads `part.xml`, which is already transposed, octave-fitted and labelled, so `prepareForInstrument` is skipped.
  - It uses that instrument's fingerings and `instMeta` for the title and part name.
  - For single-part scores it also sets `instrumentId = id`, so the dropdown agrees.
- **Leaving pack view.** `packView` is cleared by any change to the instrument dropdown or the multi-part list, by "Close band parts", and by opening a new file. A new file also closes the pack.
- **The page-level "Print / Export PDF" button** and the browser's own Print keep printing whatever is in the preview.

**Viewing bar.** Shown only while `packView` is set. It goes directly above `.score-pages`:
```
<div className="no-print mx-auto mb-4 max-w-[672px] flex flex-wrap items-center gap-3 rounded-xl border border-accent-border bg-accent-light px-4 py-3">
  <div className="flex-1 min-w-[180px]">
    <h2 tabIndex={-1} className="text-base font-extrabold text-[#1a1d23] focus:outline-none">{name} part</h2>
    <p role="status" aria-live="polite" className="text-xs text-[#4a5060]">…</p>
  </div>
  <button className="bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-sm font-bold px-5 py-2.5 rounded-lg transition-colors">Print the {shortName} part</button>
  <button className="text-xs font-semibold text-accent hover:underline">Back to band parts</button>
</div>
```
- Status text:
  - While engraving: "Engraving the {shortName} part…".
  - When done: "{pages} page(s) · from the band parts".
- The print button is disabled until `rendered`, then calls `window.print()`.
- "Back to band parts" scrolls to the table and focuses that row's "View and print" button.

**Decision: per-part print only in Release 3. Do not build "Print all parts" as one job.** Reasons:
1. **Copies.** A director prints 8 trumpet parts and 2 horn parts. A single job forces one copy count for every part. Per-part printing gives each section its own count, and the footnote says so.
2. **Cost.** Six OSMD instances, each running `engraveFingerings`, means:
   - up to 5 spacing re-renders plus 3 bottom-margin re-renders per part;
   - `getBBox` on every ink element, which needs laid-out, visible DOM;
   - all of it on the main thread.
   On a school Chromebook that is many seconds of frozen page and a large SVG DOM on phones.
3. **Pagination is already per part.** Page headers, numbering and the `score` page rules would work across six containers. But the `osmdCanvasPageN` ids would repeat across instances, and the engraving lint covers one instance. QA would have to re-baseline print for a feature the copies problem already makes second-best.

A later release can add "Print all parts" as a queued render (one part at a time into off-screen but laid-out containers, with a progress line "Engraving 3 of 6…"). It should only be built if teachers ask for it. Do **not** put a "Print all" button in this release, not even a disabled one.

### 1f. States
| State | What shows |
|---|---|
| No file | The existing empty state plus the new line (1b-4). No entry block. |
| File unreadable | The existing error. No entry block. |
| Building (synchronous, but large multi-part files can take about 1s) | Set the busy state first, then build in a `setTimeout(…, 0)` so the button text "Making parts…" paints. |
| All complete | The table, every row ✓, no footnote about n/a. |
| Partial (some unmatched) | Those rows show the amber "not on chart" lines, plus the footnote. |
| Every part unmatched | The summary case above. The table still shows and all actions still work. |
| A part failed | Row in `text-error`, "Not made", excluded from the ZIP (the README lists it). The summary appends "{n} could not be made." |
| No notes | The summary "No notes were found in this part." Rows show "No notes found to fit." (library), "—" and no View button. Keep the MusicXML button hidden too. |
| Multi-part | The "Make the parts from" select. The warning "The score has N parts; the pack was made from "X" only." is shown verbatim in the box. |
| Piano staves, voices, chords | Library warnings verbatim, plus the fixed sentence. The pack is still made: the director may want it for a melody-only piano part. |

### 1g. Print
- The card, entry block and viewing bar are all `no-print`. The printout is the engraved part exactly as today: page 1 has the title and part name, pages 2 onwards have the running header "{title} — {instrument}" and the page number, and unmatched notes show the red "n/a".
- `globals.css` needs no change.

### 1h. Accessibility
- **Table semantics.** Real `<table>` with an sr-only `<caption>`, column headers `th scope="col"`, row headers `th scope="row"` holding the instrument name. The table is never turned into `display:block` (Safari drops the table role).
- **Button names.** The visible labels are short, so each button has an `aria-label` naming the instrument (1c).
- **Focus.**
  - Opening the pack focuses `#band-parts-title`.
  - "View and print" focuses the viewing-bar `h2` once `rendered` is true. Until then focus stays on the button, and the bar's status line announces "Engraving…".
  - "Back to band parts" returns focus to that row's View button.
  - "Close band parts" returns focus to the entry button.
- **Live regions.**
  - The summary paragraph is `role="status"` and announces again after a rebuild (recorder toggled, part changed).
  - After a ZIP or part download, set the same status text to "Saved {filename}." for 4 seconds, then restore the summary.
- **Text, not colour.** Status words always accompany colour ("Every note", "3 not on chart").

### 1i. Copy that must NOT appear (band pack)
- "Arrange", "arrangement", "harmonise", "split your score", "every instrument in your band", "full band parts". It is one line, in unison or octaves.
- Anything implying the MusicXML files carry fingering diagrams.
- "All notes playable" or "beginner-friendly octave". The octave fits the chart; the library says "to fit the {instrument}".
- PDF, photo, scan, or "upload".
- Clarinet or saxophone as available.

### 1j. Small related copy (Web Engineer; optional but recommended)
- **FAQ, Score import category, new Q.** "Can I make parts for my whole band from one score?"
  - A: "Yes, from one melody line. After you open a MusicXML score, choose Make parts for the whole band: you get a flute, trumpet, horn, trombone, euphonium and tuba part of the same tune, each in its own key and octave, with a fingering under every note when you print it. You can download all the parts as MusicXML in one ZIP file. Arpelio does not split a full band score into separate parts, and clarinet and saxophone are not included yet."
- **`import/layout.js` description.** The SEO analyst may append "…or a part for every band instrument at once." The structure stays the same.

---

## 2. Rhythm-only mode (Sight-Reading Builder, beta)

### 2a. Decision: rhythm mode is its own route, `/rhythm-reading`
**Recommendation: a top-level static route `/rhythm-reading`,** with its own `layout.js` (metadata and JSON-LD), a server-rendered h1, intro and explainer, and the same client builder in rhythm mode. Not `?mode=rhythm`, and not `/sight-reading/rhythm`.

Why:
1. **Indexing.** A query-string mode on `/sight-reading` cannot rank, because its canonical is `/sight-reading` and its title is about fingerings. What ranks for "rhythm worksheet generator" is a URL whose title, h1 and server HTML are about rhythm worksheets.
2. **No inherited layout.** `/sight-reading/rhythm` would inherit `sight-reading/layout.js`: its JSON-LD script and its canonical metadata. That is the same trap as release 2 §0.2. A top-level route has nothing to override.
3. **The route carries the mode.** A shared link and the printed sheet code both point to the right tool without a mode parameter.

**Build shape.** Follow the builder precedent (`builder/page.js` plus `Builder.js`). Move the body of `sight-reading/page.js` into `src/app/sight-reading/SightReadingBuilder.js` (`'use client'`, prop `mode: 'notes' | 'rhythm'`). Then:
- `sight-reading/page.js` renders it with `mode="notes"`. Its behaviour is unchanged apart from the mode switch.
- `src/app/rhythm-reading/page.js` (a server component) renders Nav, the h1 and intro, `<SightReadingBuilder mode="rhythm" />`, the explainer and Footer.

### 2b. How the teacher switches modes
A two-item segmented switch is the first row of the controls card on **both** routes. Each item is a link:
```
<nav aria-label="Sheet type" className="mb-5">
  <div className="inline-flex rounded-lg border border-[#e5e8ed] p-0.5 bg-[#f8f9fb]">
    <Link href=… aria-current={current ? 'page' : undefined}
      className="text-sm font-semibold px-4 py-2 rounded-md transition-colors {current ? 'bg-white text-accent shadow-sm' : 'text-[#4a5060] hover:text-accent'}">Notes and rhythm</Link>
    <Link …>Rhythm only</Link>
  </div>
</nav>
```
- The `nav` element is hidden in print by `globals.css`, which is what we want. It sits inside the `no-print` card anyway.
- **Settings carried across.** Each link carries the shared settings: `time`, `rhythm`, `bars`, `ex`, `tempo`. It does not carry `code`. Each mode hashes codes differently, so carrying the code would only suggest the same exercises.
- **Coming back to "Notes and rhythm".** Restore the instrument and notes used earlier in this tab:
  - The pitched builder writes its last share URL to `sessionStorage['arpelio-sr-notes']`.
  - The link's `onClick` uses that URL with the shared settings overridden.
  - The plain `href` stays crawlable.

**What changes in rhythm mode** (hidden, not disabled: greyed-out pickers would suggest the sheet uses them):

| Control | Rhythm mode |
|---|---|
| Instrument, Quick start, Notes your students know, Show full range | hidden |
| Melody moves, End on | hidden |
| Fingering diagrams (Every note / First time only / None), Note names | hidden |
| Rhythms, Time signature, Bars each, Exercises | shown, same controls. The grid becomes `grid-cols-2 md:grid-cols-5`, with Rhythms keeping `col-span-2`. |
| **Counting** (new) | shown, see 2c |
| New exercises, Print, Play, Tempo, Download MusicXML, Copy link, Sheet code | shown. Play uses the woodblock voice (L3). The Print label follows 2c. |

### 2c. Counting control and the answer key
A new row where the Fingering-diagrams row was. It uses the same segmented radiogroup pattern as "Fingering diagrams":
- Group label `block text-xs font-semibold text-[#7a8294] mb-1`: "Counts under the notes".
- `role="radiogroup" aria-label="Counts under the notes"`. Three options, with `data-counts` set to `none`, `shown` and `key`:
  - "None": student copy, the default.
  - "Shown": a practice copy for beginners.
  - "Answer key".
- Help under it, `text-xs text-[#7a8294] mt-1.5 max-w-[520px]`: "Print with None for students, then choose Answer key and print again for yourself. The sheet code keeps the rhythms the same."
- `shown` and `key` both call `generateSheet({ rhythmOnly: true, showCounts: true, … })`. They differ only in the title, the running header and the Print button label.
- **[Open] Line breaks.** Lyrics widen bars, so the student and key pages can break lines differently. The bars and exercise numbers still match. See open question 3.

Print button label in rhythm mode:
- None: "Print student copy".
- Shown: "Print practice copy".
- Key: "Print answer key".

The existing secondary style is unchanged.

### 2d. Sheet wording (engraved, so it prints)
| Place | None / Shown | Answer key |
|---|---|---|
| Title (`title` → movement-title) | `Rhythm Reading: Level {n}, {time}` e.g. "Rhythm Reading: Level 2, 4/4" | `Rhythm Reading: Level {n}, {time} (Answer Key)` |
| Composer line, page 1 top right (`composer`) | `Rhythm sheet {code} · arpelio.com/rhythm-reading` | same |
| Running header, pages 2+ (`engraveFingerings` `title` / `instrumentName`) | `Rhythm Reading — Level {n}, {time}` / `Sheet {code}` | `… (Answer Key)` / `Sheet {code} · Answer key` |
| Footnote, every page (L2) | none for None; for Shown, the line below | **[MS]** "Numbers in parentheses are counted silently. Say “and” for +." |
| Part name | `drawPartNames: false` in rhythm mode (the "Rhythm" label adds nothing) | same |
| Exercise numbers "1." "2." | as generated | same |

- The printed code says "Rhythm sheet" so a teacher who types it in knows which tool it belongs to. The same code gives a different sheet in the other mode.
- No name line, which matches the pitched sheets.

**Download names:**
- `musicXmlFileName('Rhythm Reading ' + code, '')`.
- Answer key: `musicXmlFileName('Rhythm Reading ' + code, 'Answer Key')`.
- No `withTransposeDeclaration`.

**Stats line** (add `role="status"`): `Rhythm only · {ex} exercises · {notes} notes · {pages} page(s)`, plus ` · counts shown` or ` · answer key`.

### 2e. URL and sheet code
- Format: `/rhythm-reading?time=4/4&rhythm=2&bars=8&ex=4&tempo=80&code=K7Q2M[&counts=shown]`.
  - It is read and validated exactly like today's `readUrl` for the shared keys.
  - `inst`, `notes`, `end`, `leap`, `hints` and `names` are ignored on this route and never written.
- **`counts`.**
  - `shown` is written to the URL, so a practice copy can be shared with students.
  - `key` is **never** written: the address bar and "Copy link" always give a sheet without the answer key. An incoming `counts=key` is read as `none`. This way a teacher cannot hand students the key by copying the address bar.
- **Sheet code.** It is unchanged: the 3–12 character code. On this route it seeds `generateRhythmSheet`.
- **`/sight-reading` links.** These keep working unchanged. Pitched codes are byte-identical, and the test pins that.

### 2f. Playback
- **Play.** One-bar count-in clicks as now, then the woodblock voice for each note (L3). Rests are silent. The playhead highlight uses the positions returned under L1.
- **[MS] Beat clicks.** Should a quiet click also sound on every beat during the exercise? A woodblock cannot sustain, so a half note and a quarter plus quarter rest sound the same. Recommendation: yes, a soft click on each beat at about a third of the woodblock's level, with no toggle in this release.
- If the browser has no AudioContext, the button does nothing, as today.

### 2g. The /rhythm-reading page around the builder
- **Metadata** (`rhythm-reading/layout.js`; the SEO analyst may tune the wording, the structure is fixed):
  - title: `Rhythm Worksheet Generator – Printable Rhythm Reading with Answer Key`. The template adds " | Arpelio".
  - description: "Print fresh rhythm reading exercises in 2/4, 3/4 or 4/4, from whole notes to eighth notes, rests and dotted rhythms, with an answer key that shows the counts. Free, no account."
  - canonical: `${SITE_URL}/rhythm-reading`. OG and Twitter mirror `sight-reading/layout.js`.
  - JSON-LD: a new `RHYTHM_READING_APP` in `structuredData.js`, shaped like `SIGHT_READING_APP`, `@id` `${SITE_URL}/#rhythm-reading`.
- **h1 block** (`no-print mb-6`, the same classes as the sight-reading h1):
  - h1: "Rhythm Reading Builder", plus the existing Beta badge.
  - Intro: "Pick a rhythm level and a time signature. You get fresh rhythm exercises on a one-line staff, for clapping, tapping or counting aloud, and an answer key with the counts written under every note. Print a new sheet every lesson, or share the link so the whole class gets the same one."
- **Explainer** below the sheet. It is server-rendered, `print:hidden` and `no-print`. Each section is `<section className="mt-10 md:mt-12 max-w-prose">`, with h2 `text-xl font-extrabold text-[#1a1d23] tracking-tight mb-3` and body `text-sm text-[#4a5060]`.
  1. h2 "Rhythm levels": an `ol` built from `RHYTHM_LEVELS`, using the corrected labels (L6). Each level adds to the one before.
  2. h2 "How the counts are written" **[MS]**:
     - Text: "Beats are counted 1, 2, 3, 4. The eighth note after a beat is “+”, said “and”. Under each note the key shows what students say as the note starts. Beats that are held or rested are in parentheses: they are counted silently."
     - Then a small `<table>` (`text-sm`, mono counts) with the rows below. All strings are exactly what `countBar` returns:

       | Rhythm | Count |
       |---|---|
       | Half note on beat 1 | 1 (2) |
       | Dotted quarter then eighth on beat 1 | 1 (2) + |
       | Quarter rest on beat 3 | (3) |
       | Two eighths on beat 2 | 2 + |
       | Whole note | 1 (2) (3) (4) |
  3. h2 "A student copy and an answer key": "Print the sheet with Counts set to None, then choose Answer key and print again. The same sheet code always gives the same rhythms, so the two pages match bar for bar."
  4. h2 "Share one sheet with the class": "Every sheet has a code printed at the top. Copy the link, or read out the code, and everyone opens the same exercises."
- No breadcrumb: tool pages do not have one.

### 2h. Where rhythm mode is linked from
- **Nav, Worksheets dropdown.** Insert directly after "Sight-reading builder":
  - "Rhythm reading" plus the same Beta badge → `/rhythm-reading`, sub-line "Rhythm-only sheets with a counting answer key".
  - Add `'/rhythm-reading'` to the active-path list on the Worksheets button.
- **Footer.** Add "Rhythm reading" (`/rhythm-reading`) after "Sight-reading builder".
- **FAQ**, "Sight-reading builder (beta)" category. Add two Qs:
  - "Can I print rhythm-only worksheets?" A: "Yes. Rhythm reading makes fresh exercises on a one-line staff, with no pitches and no fingerings, at four rhythm levels in 2/4, 3/4 or 4/4. Choose Answer key to print the same sheet with the counts under every note."
  - "How are the counts written on the answer key?" A: "Beats are 1, 2, 3, 4 and the eighth after a beat is “+” (“and”). The count is written where each note starts; beats that are held or rested are in parentheses, counted silently. For example, a half note on beat 1 is “1 (2)”."
- **Sitemap.** Add `/rhythm-reading`, `changeFrequency: 'monthly'`, `priority: 0.8`.
- **Home.** No change this release. The home page does not link the sight-reading builder either. That is a separate SEO bet (N5).
- **`/sight-reading` metadata.** Unchanged.

### 2i. States (rhythm)
| State | What shows |
|---|---|
| Loading the notation engine or engraving | As today: the stats line is hidden and Print and Play are disabled until `stats` is set. |
| Error | As today: "Could not draw this sheet. Try different settings." |
| Empty | Not possible: rhythm sheets need no notes. "Pick at least one note." never shows in this mode. |
| Playback while settings change | Stops, as today (`stopPlayback` in the engrave effect). |

### 2j. Print (rhythm)
- Identical machinery to pitched sheets: `.score-pages` and `@page score`, one SVG per US Letter sheet.
- 4 exercises × 8 bars on a one-line staff fits on one page. Counts add lyric height, and QA confirms the fit at 8 exercises × 16 bars (the maximum the selects allow).
- The footnote (L2) sits inside the 0.5in bottom margin. It must not collide with the last system: the engraving lint must also run on rhythm sheets, with and without counts.

### 2k. Accessibility (rhythm)
- **Mode switch.** It is navigation (`nav` plus links plus `aria-current="page"`), not a radiogroup, because it changes the URL.
- **Counting control.** `role="radiogroup"` with `role="radio"` and `aria-checked`, as in the existing pattern. Add Left/Right arrow-key movement here and in the existing Fingering-diagrams group (small fix).
- **Stats line.** `role="status"`, so a change of level or counts is announced once the sheet has redrawn.
- **Play button.** Keeps `aria-pressed`, and its text toggles "▶ Play" / "■ Stop". Add `aria-label="Play the rhythm"` / `"Stop"`; the glyphs are `aria-hidden`.
- **Focus.** "New exercises" keeps focus on itself. Nothing else moves focus.

### 2l. Copy that must NOT appear (rhythm)
- Kodály or Takadimi syllables ("ta", "ti-ti", "ta-ka-di-mi"). Only the American 1 + 2 + system is written.
- Sixteenth notes, 6/8 or compound meters, syncopation, ties, triplets. None are generated.
- "Percussion" or "drum" method, "snare", or "for drummers". It is a one-line rhythm staff for any class.
- "Teaches rhythm", "aligned with standards", or any method-book name.
- That a pitched sheet code and a rhythm sheet code are the same sheet.
- That the playback "says the counts". It plays a woodblock.

---

## 3. Things I recommend not building as described
1. **"Print all parts" as one print job.** Not in Release 3 (1e). Per-part print fits how directors print (copies per section) and costs nothing new.
2. **Rhythm mode as a parameter on `/sight-reading`.** Build the `/rhythm-reading` route instead (2a). A parameter cannot rank, and a child route inherits the wrong layout.
3. **Calling `engraveFingerings` unchanged for rhythm sheets.** It would print a red "B n/a" under every note (L1).
4. **Using the existing `playSheet` for rhythm sheets.** Rhythm events have no `midi` (L3).

## Open questions
1. **[MS] Counting footnote wording.** Is "Say “and” for +." wanted, or only "Numbers in parentheses are counted silently."?
2. **[MS] Beat clicks under the woodblock** during playback (2f): yes or no?
3. **[MS / orchestrator] Line breaks.** Should the student copy keep the answer key's line breaks? One way is to always engrave the counts and make them invisible on the student copy: identical systems and a writing space under each note. The catch is that it depends on OSMD honouring a lyric colour or a CSS hook, which is untested. Baseline: student copy without lyrics.
4. **[MS] Level labels (L6).** "Whole, half, dotted half, quarter notes" and "+ dotted quarter and eighth".
5. **[Orchestrator] Measurement.** The backlog's measure "share of imports that print a whole-band pack" needs analytics events, which is waiting on the owner. Without them, the measure for this release can only be QA-verified function.
