# Release 2 design spec: note pages, scale sheets, first five notes

Author: Product Designer. Status: final, with the Music Specialist's rulings and the orchestrator's decisions of 2026-12-07 applied. Build from this file.

Pages in this release:
- 239 note pages.
- 78 scale sheets (6 band instruments × 12 keys, plus 6 recorder sheets).
- 7 instrument scale indexes.
- The `/scales` hub.
- `/first-five-notes`.

## 0. Rules that apply everywhere

1. **Note spelling comes from the library.** `noteSlug.js` is being updated and takes the instrument id. Slugs, titles, headings, links and cell labels all use the library's **primary spelling**:
   - B♭, E♭, A♭ and F♯ on every instrument.
   - C♯ on recorder, flute, trumpet and horn; D♭ on trombone, euphonium and tuba.

   Rules that follow from it:
   - The other spelling 301-redirects (`permanentRedirect`) to the primary slug.
   - Wherever a title or heading shows a black-key note, it shows both names, primary first: "B♭ (A♯)". When an octave is shown, it goes on both: "B♭4 (A♯4)".
   - C♭, B♯, E♯ and F♭ are never page names.
   - Do not use the chart's own `note.written` spelling for anything a visitor sees.
2. **Child routes inherit the chart page's SEO from `src/app/instruments/[id]/layout.js`.** That layout emits a BreadcrumbList, a WebPage JSON-LD and `alternates.canonical` for the chart, and every note page would inherit them.
   - Move the JSON-LD out of the layout and into the chart page. The page is `'use client'`, so split it into a server `page.js` (JSON-LD plus metadata) that renders a client `InstrumentChart.js`.
   - The note page sets its own `alternates.canonical`. (Approved.)
3. **Recorder.**
   - It has no "concert"/"sounds" statement and no frequency.
   - Where the note name matters it is called "soprano recorder".
   - Its note pages state once that alto recorder uses the same fingerings with different note names.
   - It has no "other band instruments" section.
   - It is not on `/first-five-notes`.
   - Its scales are C, G, F and D major, plus B♭ and A major with the library's warning. There are no other recorder scale pages.
4. **The builder gets a `notes` parameter** (approved).
   - Format: `/builder?instrument={id}&mode={reference|identify|fill}&notes={comma-separated chart written names, URL-encoded}`, e.g. `notes=A%234,B4`.
   - The builder preselects those notes and ignores unknown names.
   - Sight-reading already takes `?inst={id}&notes=…`. Encode `#` as `%23` in both.
5. **Never print "no alternates" or "no tips".** When a section has no data, leave it out entirely. The data cannot prove a negative: the trumpet alternates are `not_started`.
6. **Print CSS gotcha.** `globals.css` hides every `nav` and `footer` element in print.
   - The printed sheet's footer must be a `<div>`/`<p>`, never a `<footer>`.
   - The breadcrumb (`<nav>`) hiding in print is what we want.
   - Keep the in-sheet h1 out of any `nav`.
7. **Nothing about the beginner range is shown tonight.**
   - No "first-year" row, no range warnings, no `*` markers, no "past first-year range" pills or footnotes.
   - The only warnings on scale pages are those the library returns in `scale.warnings` and on each note (see §3f).
8. **Never shown on any page:**
   - The register description (register name only).
   - Tuning or intonation tendencies.
   - Harmonic partial numbers.
   - Easy/hard claims.
   - Embouchure or air advice. The one exception is the approved same-fingering sentence in §2a.
9. **Ranges are never hard-coded.** Scale ranges come from `scale.range`; octaves follow the library's floor rule.

## 1. Shared building blocks (approved; keep new code to these)

### Changed: `StaffNote` gets an optional `span` prop
- Shape: `span={{ low: 'Bb3', high: 'D5' }}`.
- When given, the SVG's minY/maxY are the union of its own extent and the extent of those two notes, without the 50–100 height clamp.
- Every cell in a sheet or row passes the same span, so staff lines line up across the row and all notes draw at the same scale.
- Without the prop, behaviour is unchanged.
- Size it with CSS `h-[…] w-auto` (the viewBox keeps the proportions).

### New: `src/components/NoteCell.js` (server-safe, no hooks)
- Props: `instrumentId, clef, label` (the display name in the library's primary spelling, e.g. "E♭"), `written` (for the staff), `elements, text, span, layout: 'column'|'row'|'inline', diagramClass, href?, current?, degree?, caption?`.
- With `href`, the cell is a `next/link`. `current` renders a `<div aria-current="true">`.
- One component serves the scale sheet, the first-five table, the note-page strip and the note-page alternates.

### New: `src/components/PrintSheet.js` plus `src/components/PrintButton.js` (`'use client'`, calls `window.print()`)

Sheet container:
```
<article className="sheet bg-white border border-[#e5e8ed] rounded-2xl p-5 md:p-8 print:border-0 print:rounded-none print:p-0 print:shadow-none">
```

Header:
```
<header className="text-center mb-5 pb-4 border-b border-[#e5e8ed] print:border-black print:mb-[0.12in] print:pb-[0.08in]">
```
- The page's h1 goes inside the header, so the printed title is the h1.
- Name line, shown on desktop and in print, hidden on phone (when the page uses one):
  - Element: `<p className="hidden md:block print:block text-xs text-[#6b7385] mt-3 print:text-[10pt] print:text-black print:mt-[0.08in]">`
  - Text: `Name: __________________ Period: ____ Date: ________`, the exact builder wording.

Footer line, a `div`:
```
<div className="mt-6 pt-3 border-t border-[#e5e8ed] text-center text-xs text-[#6b7385] print:mt-[0.15in] print:pt-[0.06in] print:border-gray-300 print:text-[8pt]">
```

Controls row inside the sheet, below the header:
```
<div className="print:hidden flex flex-wrap items-center gap-2 mb-5">
```
- Print button: `bg-accent hover:bg-accent-hover text-white text-sm font-bold px-5 py-2.5 rounded-lg`, label "Print / Save as PDF".

### Breadcrumb
- Use the Web Engineer's pattern: `<nav aria-label="Breadcrumb">`, starting at Home.
- On these pages make it `mb-3 text-xs md:mb-6 md:text-sm` so the phone hero sits higher.

### Diagram sizing rule inside cells
- Wrap the diagram in `<div className="{width} [&_svg]:w-full [&_svg]:h-auto">` and use `size="md"`. CSS overrides the recorder's fixed `width` attribute.
- The valve, flute and slide `md` SVGs are already `width="100%"`. Their inline max-widths (220/380/330) are larger than any cell below.

## 2. `/instruments/[id]/[note]`: note page (239 pages)

**Search target:** "how to play B flat on flute" / "flute B flat fingering". In the patterns below:
- `{sym}` is the primary name, plus " ({enh})" when the note has an enharmonic, e.g. "B♭ (A♯)".
- `{symOct}` is the same with octaves, e.g. "B♭4 (A♯4)".

**Metadata**
- `<title>` (the template adds " | Arpelio"): `{Instrument} {symOct} Fingering – How to Play {sym} on {Instrument}`.
  - Trombone: `Trombone E♭3 (D♯3) Slide Position – How to Play E♭ (D♯) on Trombone`.
  - Recorder: `Recorder {symOct} Fingering – How to Play {sym} on Recorder`.
- Meta description: carries the plain words ("B flat", "Bb") and the text fingering.
- Canonical: the page itself, at the primary slug.
- JSON-LD: BreadcrumbList of Home › Fingering charts › {chartName} › {symOct}.
- The SEO analyst may tune the wording; the structure is fixed.

**Static params:** visible instruments × the library's primary slugs. Behaviour:
- `dynamicParams=false`.
- An enharmonic slug 301-redirects to the primary one.
- An unknown note or a hidden instrument returns 404.
- The 404 links to `/instruments/{id}`, anchor "{chartName}".

### (a) Content order and exact headings
1. Breadcrumb: `Home / Fingering charts / {chartName} / {symOct}`.
2. **h1:** `How to play {sym} on {instrument}`, e.g. "How to play B♭ (A♯) on flute".
   - A second line inside the h1, `<span class="block">`: `{symOct} · {register name}`, e.g. "B♭4 (A♯4) · 1st octave".
   - Recorder: `Soprano recorder {symOct} · {register name}`.
   - Transposing instruments use the written note, the one the student reads.
3. **Hero card:** the staff note (2×) and the big diagram, the text fingering large, and `primary.description` under it. Skip the description when it only repeats the text, as with trombone "7th position".
4. **Facts column.**
   - h2 `{Instrument} {symOct} fingering`. Trombone: `Trombone {symOct} slide position`. Recorder: `Soprano recorder {symOct} fingering`.
   - Sentence, by case:
     - Transposing: `facts.transposition.sentence` ("Written C on B♭ Trumpet sounds concert B♭.").
     - Concert-pitch band instruments: "{Instrument} reads at concert pitch: written B♭ sounds concert B♭."
     - Recorder: "Alto recorder uses the same fingerings with different note names." Stated once, here only.
   - Then a `<dl>`:

| Term | Value | Shown on |
|---|---|---|
| Fingering | text notation | all |
| Sounds | concert {concert name with octave} · {frequency} Hz | band instruments only, never recorder |
| Register | register name only (e.g. "Mid register"), never the description | all |
| Same fingering | links to `valves.sameFingeringNotes`, labels in primary spelling | valves |
| Same position | links to `slide.samePositionNotes`, labels in primary spelling | slide |

   - If the same-fingering list is empty: "No other note on this chart uses {text}."
   - Under the brass rows, the specialist's sentence:
     - Valves: "One fingering plays several notes. The player changes between them with lips and air, not fingers."
     - Slide: "One slide position plays several notes. The player changes between them with lips and air, not the slide."
   - Then a **"Good to know"** list from `noteFacts` (field names as the library provides them). Each item shows only when the library supplies it:
     - Where the note sits on the staff, in words: "On the second space of the staff", "One ledger line below the staff".
     - Trumpet only: "Cornet, flugelhorn and treble-clef baritone use the same fingerings."
     - Euphonium only: "BB♭ tuba uses the same valves one octave lower."
     - When the note is one of this instrument's first five notes: "One of the first five notes in beginning band" (links to `/first-five-notes#{id}`).
5. **Pager** (prev/next): `Half step lower` / `Half step higher`. Chart order is chromatic, so the previous and next notes are the semitone neighbours. Render them once. Render separate semitone links only if `semitoneNeighbours` differs from previous/next.
6. **h2 `Alternate fingerings for {symOct}`**: trombone uses `Alternate positions for {symOct}`. Only when `alternates.length > 0`.
7. **h2 `Tips for playing {symOct}`**: the data's practice tips, then each common error as "Watch for: {error}". No tuning or intonation line. Only when at least one exists.
8. **h2 `Notes around {symOct}`**: a 5-cell strip (2 below, current, 2 above in chart order; fewer at the ends), then the link "See all {n} notes on the {chartName} →".
9. **h2 `Concert {concert symOct} on other band instruments`**: band instruments only, **never on recorder**.
   - For each other visible band instrument, the chart note whose `note.concert` matches exactly. Card text: "{shortName}: reads {written, primary spelling} · {text}".
   - Leave out instruments that cannot play it, and the whole section when none can.
10. **h2 `{Instrument} scales with {symOct}`**: the scale pages that exist for this instrument (§3) whose `scaleFor(...).notes` include this MIDI.
    - Empty: "{symOct} is outside the one-octave scales on Arpelio." plus a link "All {n} {instrument} scales" (12, or 6 on recorder).
11. **h2 `Practice and print`**: the buttons in (e).

**Why this is not thin content on brass.** Items 3, 4 (including "Good to know"), 5, 8, 9 and the fallback of 10 are present on every page and come from the data. No filler.
- The same-fingering set differs per note. For example, trumpet "1" plays B♭3, F4, B♭4, D5, F5 and B♭5.
- The staff position, the related-instrument lines and the cross-instrument readings are also real information.
- Items 6 and 7 add to that when the data has them.

### (b) Layout
- **`<main>`:** `px-6 md:px-8 py-6 md:py-8 max-w-[1160px] mx-auto`.
- **Hero plus facts wrapper:** `md:grid md:grid-cols-2 lg:grid-cols-[520px_minmax(0,1fr)] md:gap-8 md:items-start`.
  - At 375 everything stacks.
  - At 768 there are two equal columns.
  - At 1160 the hero is 520px and the facts fill the rest.
- **Hero card:** `bg-white border border-[#e5e8ed] rounded-card p-5 md:p-6`.
  - Recorder (tall): `flex items-center justify-center gap-6`, staff on the left, diagram on the right.
  - Flute, valves, slide (wide): `flex flex-col items-center gap-4`, staff above the diagram.
  - Text fingering: `mt-4 text-center font-mono text-2xl font-bold text-[#1a1d23]`.
  - Description: `mt-1 text-center text-sm text-[#4a5060]`.
- **h1:** `text-2xl md:text-3xl font-extrabold text-[#1a1d23] tracking-tight mb-4 md:mb-6`. The second line is `block mt-1 text-base font-semibold text-[#4a5060] tracking-normal`.
- **Facts column:** `mt-6 md:mt-0`.
  - h2: `text-lg font-extrabold text-[#1a1d23] tracking-tight mb-2`.
  - Sentence: `text-base text-[#1a1d23] mb-4`.
  - `dl`: `grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm`; `dt` `font-semibold text-[#7a8294]`; `dd` `text-[#1a1d23]`; text fingering `font-mono`.
  - Note links in the dd: `font-semibold text-accent hover:underline`, separated by " · ".
  - The brass sentence: `mt-3 text-sm text-[#4a5060]`.
  - "Good to know": `<h3 className="mt-5 mb-1.5 text-xs font-bold uppercase tracking-wide text-[#7a8294]">Good to know</h3>`, then `<ul className="list-disc pl-5 space-y-1 text-sm text-[#4a5060]">`.
- **Pager:** `<nav aria-label="Nearby notes" className="mt-6 grid grid-cols-2 gap-3 print:hidden">`.
  - Each link: `flex flex-col rounded-lg border border-[#e5e8ed] bg-white px-4 py-3 hover:border-accent transition-colors`.
  - Label: `text-xs text-[#7a8294]` "← Half step lower" or "Half step higher →". The right-hand link gets `text-right`.
  - Note: `text-lg font-bold text-[#1a1d23]`.
  - At either end of the chart: a `div` with the same box, `bg-[#f8f9fb] text-[#7a8294] text-sm`, saying "Lowest note on the chart" or "Highest note on the chart".
- **Sections 6–11:** `<section className="mt-10 md:mt-12">`. h2 `text-xl font-extrabold text-[#1a1d23] tracking-tight mb-3`. Body text `text-sm text-[#4a5060] max-w-prose`.
- **Alternates:** `grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4` of cards (`bg-white border border-[#e5e8ed] rounded-card p-4 flex flex-col items-center gap-2`). Each card: diagram, `font-mono text-sm`, description `text-xs text-[#6b7385] italic text-center`.
- **Tips:** `ul className="list-disc pl-5 space-y-1.5 text-sm text-[#4a5060] max-w-prose"`.
- **Strip:** `flex gap-3 overflow-x-auto snap-x pb-2 -mx-6 px-6 md:mx-0 md:px-0 md:grid md:grid-cols-5 md:overflow-visible`.
  - Cells: `snap-start shrink-0 w-[112px]` for recorder and valves, `w-[168px]` for flute and slide, plus `md:w-auto`.
  - NoteCell `layout="column"`, card `bg-white border border-[#e5e8ed] rounded-card p-3 flex flex-col items-center gap-1.5 hover:border-accent`.
  - The current cell: `border-accent bg-accent-light`.
- **Other instruments:** `ul grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2`. Links in the existing "Other fingering charts" style: `block text-sm font-semibold text-[#4a5060] px-4 py-3 rounded-lg border border-[#e5e8ed] bg-white hover:border-accent hover:text-accent`.
- **Scales:** the same link style in a `flex flex-wrap gap-2`.

### (c) Components and sizes

| Place | Recorder | Flute | Valves | Trombone |
|---|---|---|---|---|
| Hero staff | `StaffNote width={64} className="w-[128px] h-auto"` | same | same | same |
| Hero diagram | `size="lg"` (130×325) | `size="md"` (full width, at most 380) | `size="lg"` (260; fits the 285px phone card) | `size="md"` (at most 330) |
| Strip diagram wrapper | `w-[52px]` | `w-[150px]` | `w-[92px]` | `w-[150px]` |
| Alternates | `md` | `md` | `md` | `md` |

- Recorder uses the default double holes (no toggle on this page).
- The strip uses the same `span` for all 5 cells, StaffNote `width={52} className="h-[72px] w-auto"`.
- **3-second check (375×667):** nav 64, breadcrumb about 28, h1 about 84. The hero card's top sits at about 190px.
  - Recorder: the diagram ends near 530px.
  - Wide diagrams: the staff plus diagram plus text fingering ends near 520px.
  - Both are above the fold.

### (d) Print (portrait, the default `@page`)
- Hidden: breadcrumb, pager, strip, other instruments, scales, Practice and print (`print:hidden` on each section).
- Printed: h1, hero card (`print:border-gray-400`), facts (including "Good to know"), alternates, tips.
- A print-only line at the end: `<p className="hidden print:block mt-6 text-[8pt] text-[#6b7385]">arpelio.com/instruments/{id}/{slug}</p>`.
- It fits on one page without effort.

### (e) Links and anchor text
- Breadcrumb, as above.
- Pager: "Half step lower {symOct}" and "Half step higher {symOct}".
- Strip cells: "{symOct}".
- Same-fingering list: "{symOct}".
- Other instruments (not on recorder): "{shortName}: reads {written}" → `/instruments/{other}/{primary slug}`.
- Scales:
  - Transposing: "Concert {key} major (written {wkey} major)".
  - Otherwise: "{key} major scale".
- Practice and print, as buttons:
  - Primary (`bg-accent hover:bg-accent-hover text-white rounded-lg px-5 py-2.5 font-bold text-sm`): "Make a worksheet with {symOct}" → `/builder?instrument={id}&mode=fill&notes={chart written name}`.
  - Secondary (`border border-accent text-accent rounded-lg px-4 py-2.5 text-sm font-semibold hover:bg-accent-light`):
    - "Sight-reading with {sym} and nearby notes" → `/sight-reading?inst={id}&notes={the strip notes}`.
    - "Full {chartName}" → `/instruments/{id}`.
  - Plus, when the library marks the note as a first-five note for this instrument: "Beginning band first five notes" → `/first-five-notes#{id}`.

### (f) Edge states
Each conditional section disappears entirely when it is empty: alternates, tips, "Good to know" items, other instruments, scales. The others:
- Chart ends: the pager placeholders above.
- Same-fingering empty: the sentence in item 4.
- No scales: the sentence in item 10.
- Recorder: no Sounds row, no concert sentence, no other-instruments section (§0.3).

## 3. `/scales/[instrument]/[key]`: scale sheet (78 pages)

**Search target:** "concert B flat scale trumpet" and "C major scale trumpet fingerings".

**Which pages exist**
- Band instruments (flute, trumpet, horn, trombone, euphonium, tuba): all 12 concert major keys, 72 sheets.
- Recorder: C, G, F, D, B♭ and A major only, 6 sheets.
- Every note name, range and octave comes from `scaleFor` (the library's floor rule, primary spelling). Never hard-code a range.

**Metadata**
- Transposing: title `Concert {K} Major Scale for {Instrument} (Written {W} Major) – Fingerings`. h1 `Concert {K} major scale for {instrument} (written {W} major)`.
- Concert pitch: title `{K} Major Scale for {Instrument} – Fingerings, Printable`. h1 `{K} major scale for {instrument} with fingerings`.
- Recorder uses the concert-pitch form and never the word "concert".
- The `f-sharp-major` alias 301-redirects to `g-flat-major`.
- JSON-LD BreadcrumbList.

### (a) Content order
1. Breadcrumb: `Home / Scales / {Instrument} scales / Concert {K} major`. For concert-pitch instruments and recorder the last item is "{K} major".
2. The sheet (PrintSheet) contains:
   1. Header: the h1.
   2. Key line:
      - Transposing: `Written key: {W} major, {key signature in words} · Sounds concert {K} major · One octave, up and down`.
      - Concert pitch and recorder: `Key signature: {words} · One octave, up and down`.
      - Words for the key signature, from `writtenKey.fifths`: 0 → "no sharps or flats"; −2 → "2 flats (B♭, E♭)"; 6 → "6 sharps (F♯, C♯, G♯, D♯, A♯, E♯)".
   3. A small line: "Accidentals are shown on every note."
   4. The name line.
   5. Controls (print hidden):
      - Print button.
      - "Same scale for:" pills for the other instruments that have this key. Recorder appears only on its 6 keys.
      - The prev/next key pager.
      - Muted help: `text-xs text-[#7a8294]` "Prints on one portrait page."
   6. Library warnings (f), if any.
   7. Group "Ascending" (8 notes), then group "Descending" (7 notes).
   8. Sheet footer.
3. Below the sheet, all `print:hidden`:
   - h2 `Tips for the notes in this scale`: the data's practice tips and "Watch for:" common errors for scale notes that have them, each prefixed "{symOct}:". No tuning lines. Only when there are any.
   - h2 `Concert {K} major for other instruments`: links to every other instrument that has this key.
   - h2 `More {instrument} scales`: all of this instrument's scales (12, or recorder's 6) in band order, the current one marked `aria-current`.
   - h2 `Practice this scale`: the buttons in (e).

### (b) Layout: portrait for every family; two cell variants

**Variant `columns`: recorder and valves (trumpet, horn, euphonium, tuba)**
- Each group: `grid grid-cols-4 md:grid-cols-8 gap-2 print:grid-cols-8 print:gap-[0.06in]`. Descending fills columns 1–7.
- Cell: `flex flex-col items-center gap-1 rounded-xl border border-[#e5e8ed] bg-white px-1 py-2 hover:border-accent transition-colors print:rounded-md print:border-gray-400 print:py-[0.05in] print:break-inside-avoid`.
  - Degree: `text-[10px] font-mono text-[#7a8294] print:text-[7pt]` ("1"–"8").
  - Name: `text-base font-bold text-[#1a1d23] leading-none print:text-[11pt]`, in the scale's own spelling from `scaleFor`, e.g. "E♭", "E♯".
  - Staff: `StaffNote width={52} span={sheetSpan} className="h-[80px] w-auto print:h-[0.8in]"`.
  - Diagram wrapper:
    - Recorder: `w-[44px] md:w-[56px] print:w-[0.62in]`. That prints 1.55in tall.
    - Valves: `w-full max-w-[84px] print:w-[0.8in]`.
  - Text: `font-mono text-xs font-semibold text-[#1a1d23] text-center leading-tight print:text-[9pt]`.
  - Caption, when the library gives one: `text-[10px] text-[#6b7385] text-center leading-tight print:text-[7pt]`.

**Variant `rows`: flute and trombone**
- Why rows: their diagrams are 3.5–3.75:1 wide. An 8-across row would print the flute keys at about 1.8mm. Rows give them about 3.1mm.
- Wrapper: `grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2 print:gap-[0.2in]`. The left column is Ascending, the right column Descending.
- Each column: `<ol className="flex flex-col gap-1.5 print:gap-[0.04in]">`.
- Row cell: `flex items-center gap-3 rounded-xl border border-[#e5e8ed] bg-white px-3 py-1.5 hover:border-accent print:rounded-md print:border-gray-400 print:px-[0.06in] print:py-[0.03in] print:gap-[0.08in] print:break-inside-avoid`.
  - Left block, `w-[84px] shrink-0 print:w-[0.85in]`: degree, then name (`text-lg font-bold`), then text (`font-mono text-[10px] print:text-[8pt]`), then the caption if any.
  - Staff: `StaffNote width={56} span className="h-[72px] w-auto shrink-0 print:h-[0.72in]"`.
  - Diagram: `flex-1 min-w-0 print:flex-none print:w-[1.95in]`.

**Group label:** `text-[11px] font-bold uppercase tracking-wide text-[#7a8294] mb-2 mt-4 print:text-[8pt] print:text-black print:mb-[0.04in] print:mt-[0.1in]`.

**Screen widths**
- 375: columns variant 4-up (cells about 75px); rows variant one column.
- 768: 8-up; rows variant two columns.
- 1160: same as print.

### (c) Components
- NoteCell `column`/`row`, StaffNote with `span`, PrintSheet, PrintButton.
- `sheetSpan` is `{ low: ascending[0].written, high: ascending[7].written }`, the library's notes.

### (d) Print, guaranteed to fit one page
- Orientation: portrait (global `@page`, 0.5in margins). Printable area 7.5 × 10in. Diagram sizes are fixed in inches, so the height is fixed.
- Hidden: nav, footer, breadcrumb, controls, everything below the sheet.

Height budget:

| Family | Header | Groups | Labels + footer | Total |
|---|---|---|---|---|
| Recorder | about 1.2in | 2 rows × about 3.1in = 6.2in | about 0.85in | about 8.3in |
| Valves | about 1.2in | 2 rows × about 2.0in = 4.0in | about 0.85in | about 6.1in |
| Flute, trombone | about 1.2in | 8 rows × 0.78in + gaps = 6.5in | about 0.85in | about 8.6in |

- Every family leaves at least 1.4in of slack, which covers a two-line h1 and a warning line.
- Max notes per row: 8 (columns) or 1 per row in two columns (rows). 15 notes always.
- Printed header: h1 (`print:text-[18pt] print:leading-tight`), key line, accidentals line, name line.
- Printed footer: `{Instrument name} · Concert {K} major scale · Fingerings from Arpelio · arpelio.com`. Recorder: `Soprano recorder · {K} major scale · Fingerings from Arpelio · arpelio.com`. When there are warnings, they print on a first line above it, as the library words them.

### (e) Links and anchor text
- Each cell links to its note page (the library's primary slug); the cell has `aria-label="{symOct} fingering"`.
- Instrument pills: "{shortName} ({W} major)" → `/scales/{other}/{key}`, only for instruments that have the key.
  - The current one: `border-accent bg-accent-light text-accent` with `aria-current="page"`.
  - Others: `rounded-full text-xs font-semibold px-4 py-1.5 border border-[#e5e8ed] text-[#4a5060] hover:border-[#d0d4dc]`.
- Pager: band order B♭ E♭ F A♭ C G D♭ D A E B G♭, filtered to the keys this instrument has (recorder: B♭ F C G D A). No wrap.
  - Transposing: "← Concert {prev} major (written {w} major)" and "Concert {next} major (written {w} major) →".
  - Otherwise: "← {prev} major" and "{next} major →".
- "All {n} {instrument} scales" → `/scales/{id}`.
- "{chartName}" → `/instruments/{id}`.
- "Sight-read in {W} major" → `/sight-reading?inst={id}&notes={the 8 written notes}` (encode `#`).
- "Make a fingering quiz from this scale" → `/builder?instrument={id}&mode=fill&notes={the 8 chart written names}`.
- On concert B♭ for band instruments only: "Beginning band first five notes" → `/first-five-notes`.

### (f) Warnings and edge states
- **The only warnings are those the library returns** in `scale.warnings` (sheet level) and on individual notes in `scale.notes`. Show their text verbatim.
  - Recorder B♭ and A major: the warning that the scale goes above D5 and needs the pinched thumb.
  - White-key enharmonics: a caption on the cell, e.g. "E♯ is fingered like F".
- **Sheet-level warning box:** `rounded-lg border border-warm bg-warm-light px-4 py-3 text-sm text-[#1a1d23] mb-4`, shown on screen and in print (`print:border-gray-400 print:bg-white print:text-[9pt] print:px-[0.08in] print:py-[0.04in]`).
- **Note-level warnings:** they print as the cell caption. When the library supplies a sheet-level line, it also goes on the footer's first line.
- No beginner-range warnings, markers, pills or footnotes anywhere (§0.7).
- **Key not available for the instrument:** the route is not generated (404). It is not linked anywhere, not shown as a card, and not offered in the instrument pills or pager.

## 4. `/scales/[instrument]`: one instrument's scales (7 pages)
- **h1:**
  - Transposing: `{Instrument} scales: all 12 concert major scales with fingerings`.
  - Concert pitch: `{Instrument} scales: all 12 major scales with fingerings`.
  - Recorder: `Recorder scales: 6 major scales with fingerings`.
- **Intro** (`text-sm text-[#4a5060] max-w-prose mb-6`): "Each scale is one octave up and down, with the note on the staff and the fingering under it. Each sheet prints on one page."
  - Transposing, from `transpositionInterval`: "Trumpet sounds a major second lower than written, so concert B♭ major is written C major."
  - Recorder: "Fingerings for soprano recorder. Alto recorder uses the same fingerings with different note names."
- **Cards:** `<ol className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">`, in band order. 12 cards; 6 on recorder.
  - Card link: `block bg-white border border-[#e5e8ed] rounded-card p-5 hover:-translate-y-0.5 hover:border-[#d0d4dc] transition-all`.
  - `text-lg font-bold text-[#1a1d23]`: "Concert B♭ major", or "B♭ major" for concert pitch and recorder.
  - `text-sm text-[#4a5060]`: "Written C major · no sharps or flats", or just the key signature for concert pitch and recorder.
  - `text-xs text-[#7a8294] mt-2`: "{scale.range.low} to {scale.range.high}" in the primary spelling, from the library.
  - If the library returns a sheet-level warning (recorder B♭ and A): a one-line `text-xs text-[#8a6413] mt-1` with the warning's short text.
  - No beginner-range pill.
- **Below the cards:**
  - h2 `Scales for other instruments`: pills.
  - h2 `More for {instrument}`: "{chartName}"; "Beginning band first five notes" (band instruments only); "Sight-reading exercises for {instrument}".
- **Breadcrumb:** Home / Scales / {Instrument} scales.
- **Print:** not designed for print. Hide the chrome only.

## 5. `/scales`: hub
- **h1:** `Concert major scales for band, with fingerings`.
- **Intro:** "All 12 major scales for flute, trumpet, French horn, trombone, euphonium and tuba, in band order from concert B♭. Each one prints on a single page with a name line." Then the home page's existing wording: "Clarinet and saxophone charts are in development."
- **h2 `Pick an instrument`:** `grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3`.
  - Card: link `bg-white border border-[#e5e8ed] rounded-card p-4 hover:-translate-y-0.5 hover:border-[#d0d4dc]`, containing `InstrumentTile compact`.
  - Small change: give InstrumentTile an optional `subtitle` prop, set here to "12 major scales" (recorder: "6 major scales").
- **h2 `Concert key to written key for every band instrument`:** a table, band instruments only. Rows = 12 concert keys; columns = Flute | Trumpet (B♭) | Horn (F) | Trombone | Euphonium | Tuba.
  - Each cell links "{W} major" to its sheet.
  - Use the instrument-page table classes: `overflow-x-auto border border-[#e5e8ed] rounded-card bg-white`, `thead bg-[#f8f9fb] text-xs uppercase tracking-wide text-[#7a8294]`.
  - Row headers: `sticky left-0 bg-white` so the table scrolls on a 375px screen.
  - Print: the table prints portrait (`print:hidden` on the tiles).
- **Recorder line** under the table (`text-sm text-[#4a5060] mt-4`): "Recorder scales (soprano recorder):" followed by six links "C major", "G major", "F major", "D major", "B♭ major", "A major", each → `/scales/recorder/{key}`.
- **Last line:** a link "Beginning band first five notes" → `/first-five-notes`.

## 6. `/first-five-notes` (approved: recorder excluded, honest titles, no poster mode)
- **Title:** `First Five Notes for Beginning Band – Flute, Trumpet, Horn, Trombone, Euphonium, Tuba`.
- **h1:** `Beginning band first five notes: concert B♭, C, D, E♭, F`.

### (a) Order
1. Breadcrumb: Home / First five notes.
2. Sheet:
   - h1.
   - Subline: "Fingerings for flute, trumpet, French horn, trombone, euphonium and tuba".
   - Coverage line, screen and print: "Clarinet and saxophone are not on Arpelio yet. Recorder is not a band instrument; see the recorder fingering chart." Recorder links on screen. No date.
   - No name line: this is a reference for the stand or the wall.
   - Controls:
     - Print button.
     - Help text `text-xs text-[#7a8294]`: "Prints landscape. If your print dialog shows Portrait, choose Landscape."
   - The table.
   - Footer: "Each box shows the note the player reads (written pitch). Every row sounds the same five concert notes. · arpelio.com".
3. Below the sheet, `print:hidden`:
   - h2 `What each instrument reads for concert B♭ to F`: one sentence per instrument, generated, e.g. "Trumpet players read C, D, E, F, G." and "Horn players read F, G, A, B♭, C."
   - h2 `Print a first-five worksheet for one section`: per instrument, "{shortName} worksheet" (`/builder?instrument={id}&mode=reference&notes={5 chart written names}`) and "{shortName} sight-reading" (`/sight-reading?inst={id}&notes={5 written}`).
   - h2 `Concert B♭ major scale for every instrument`: 6 links to `/scales/{id}/b-flat-major`.

### (b) Layout: one semantic `<table>` at every width
- Wrapper: `overflow-x-auto -mx-6 px-6 md:mx-0 md:px-0 print:overflow-visible`.
- Table: `w-full min-w-[900px] table-fixed border-collapse print:min-w-0`.
- `<th scope="col">`:
  - `text-left px-2 py-2`.
  - "Concert" small (`block text-[10px] uppercase tracking-wide text-[#7a8294] print:text-[7pt]`).
  - Name `text-lg font-extrabold text-[#1a1d23] print:text-[12pt]`.
- `<th scope="row" id="{id}">`:
  - `sticky left-0 z-10 bg-white w-[150px] px-2 py-2 align-middle border-t border-[#e5e8ed] print:static print:w-[1.3in] print:border-gray-400`.
  - Name links to `/instruments/{id}`: `font-bold text-[#1a1d23] hover:text-accent`.
  - Sub-line `block text-xs text-[#7a8294] font-normal print:text-[7.5pt]`: "Reads in B♭ · treble clef" / "Horn in F · treble clef" / "Concert pitch · bass clef" / "Concert pitch · treble clef".
- `<td>`: `p-1 border-t border-l border-[#e5e8ed] align-top print:border-gray-400`, containing NoteCell `layout="inline"` linked to the note page (primary slug):
  - Top line: `flex items-baseline justify-between gap-2`. Name (primary spelling) `text-base font-bold print:text-[11pt]`. Text `font-mono text-[11px] text-[#4a5060] print:text-[8pt]`.
  - Body: `flex items-center gap-2 mt-1`.
    - Staff: `StaffNote width={48} span={rowSpan} className="h-[68px] w-auto print:h-[0.62in]"`.
    - Diagram wrapper:
      - Flute and trombone: `flex-1 min-w-0 print:flex-none print:w-[1.16in]`.
      - Valves: `w-[96px] print:w-[0.9in]`.
- Each row uses its own span (first to fifth note).

### (d) Print, one page
- Landscape via a named page, mirroring the existing `score` pattern in `globals.css`:
```
@media print { body:has(.sheet-landscape) { page: firstfive; } }
@page firstfive { size: letter landscape; margin: 0.5in; }
```
- Height budget (printable 10 × 7.5in): header about 0.85in, column header 0.3in, 6 rows × 0.9in = 5.4in, footer 0.35in. Total about 6.9in.
- If a browser ignores the landscape setting (some Safari versions), the 10in-wide table shrinks to fit the portrait width, and its height (about 5.2in) still fits one page. One page holds either way.

### (f) Edge states
- A concert note an instrument cannot play (`written: null`): the cell shows `text-2xl text-[#b0b5c0]` "—" and `text-[10px] text-[#7a8294]` "Not on the {shortName} chart". No link.
- No beginner-range indications of any kind (§0.7).

## 7. Where the new pages are linked from (approved)
- **Nav:**
  - Add "Scales" → `/scales` as a top-level link, `hidden md:inline`.
  - In the Worksheets dropdown, add a divider and a "Printable sheets" group:
    - "Scale sheets": "12 concert scales with fingerings".
    - "First five notes": "Concert B♭ to F for brass and flute".
- **Footer:** after "Fingering charts", add "Scale sheets" (`/scales`) and "First five notes" (`/first-five-notes`).
- **Instrument chart page:**
  - In the "All N fingerings" table, the row header becomes a link (`font-bold text-[#1a1d23] hover:text-accent underline-offset-2 hover:underline`) to the note page (primary slug). Its text is the note name in the library's primary spelling with octave.
  - The grid cards stay toggle buttons, since a link cannot nest in a button.
  - In "More for {instrument}" add "{Instrument} scales" → `/scales/{id}`, and for band instruments "Beginning band first five notes" → `/first-five-notes#{id}`.
- **Home page:** under the instrument grid in "Every note for every instrument", add a `flex gap-3 justify-center mt-6` row of two secondary buttons: "Concert scale sheets" and "First five notes for beginning band".
- **Sitemap:** primary note slugs only, plus 78 scale sheets, 7 scale indexes, `/scales` and `/first-five-notes`. That is 326 new URLs.

## 8. Decisions already taken (for the record)
- `/first-five-notes` covers six instruments, names them in its titles, excludes recorder and has no poster mode.
- Flute and trombone scale sheets use the portrait "rows" layout instead of landscape, because eight-across landscape would print the flute keys below 2mm. All scale sheets are portrait. Only `/first-five-notes` relies on landscape, and it still fits one page if printed portrait.

Build order: the library's primary spelling and `noteFacts` additions (Notation Engineer), the `[id]` layout split, StaffNote `span`, the builder `notes` param, then NoteCell, PrintSheet and the pages.
