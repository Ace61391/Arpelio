# Design review, v43 (live), 2026-12-08

**Reviewer:** Product Designer, first review under the owner's standing duties.

**What was reviewed:** https://www.arpelio.com as a visitor sees it.
- Every page type at 375, 768 and 1280 px, full page and above the fold.
- Nav states and keyboard focus.
- 10 printed Letter PDFs (print media).

**The rules this review applies:** `docs/team/DESIGN-PRINCIPLES.md` (principles, sources and the design system).

**Where the files are.** Everything sits under `C:\Users\mlhfa\AppData\Local\Temp\claude\s\119603027655\scratchpad\design1\` (below, `design1\`):
- Screenshots: `design1\shots\<page>_<width>_fold.png` and `design1\shots\<page>_<width>_full.jpg`
- PDFs and rendered pages: `design1\pdf\<page>.pdf` and `design1\pdf\<page>_pN.png`
- Measurements: `design1\metrics.json`
- Scripts: `capture.mjs`, `pdfs.mjs`, `nav.mjs`, `detail.mjs`, `cls.mjs`

Severity is ranked by cost to a user: Critical, High, Medium, Low.

## 1. Findings by page type

### Home
Screenshots: `design1\shots\home_1280_full.jpg`, `design1\shots\home_375_full.jpg`, `design1\shots\home_375_fold.png`

**Works, do not touch:** the trust card copy, the real sample diagrams on the instrument cards, and "No account, nothing to install".

- **Critical: the home page does not say "the place for fingerings".**
  - The h1 is "Fingering charts and quiz worksheets, ready to print". The primary button is "Build a worksheet", and the secondary button leads with import, which the strategy says not to do.
  - The instruments, the actual fingering answers, are the 5th section: at y = 1865 of 3392 at 1280, and at y = 3488 of 7083 at 375 (4.3 screens down).
  - A student who searched "flute B flat" and lands here has no way to a note above the fold.
  - Fix: the proposal in section 2.
- **High: three different button weights in the hero** (solid, outline, underlined text), and two of them are about worksheets or import. Fix: one primary and one secondary (section 2).
- **Medium: two worksheet sections say the same thing.** The three text cards ("Charts and quizzes from one list", "An answer key…") repeat the "Three worksheets" section. Fix: merge them into one "Print it for class" row.
- **Low: euphonium and tuba sample cards show two "Open" diagrams**, which look empty. Fix: show B♭ (Open) and C (1-3).

### Header and navigation, all pages
Screenshots: `design1\shots\home_375_fold.png`, `design1\shots\nav-mobile_375_fold.png`, `design1\shots\nav-dropdown_1280_fold.png`, `design1\shots\focus_12.png`

**Works:** the desktop Worksheets dropdown is well grouped, with descriptions.

- **High: the mobile header is cramped.**
  - "Arpelio" runs into "Fingering charts", which wraps to 2 lines.
  - "Scales" is hidden below md, so you cannot reach it on a phone except from the footer.
  - The "Worksheets ▾" control is 94×20 px, in the top corner.
  - Fix: below md, show logo plus a 44×44 menu button only: `md:hidden inline-flex items-center justify-center size-11 rounded-lg border border-[#e5e8ed]`. It opens a panel `fixed inset-x-0 top-[64px] bottom-0 bg-white overflow-y-auto px-6 py-4` with these groups:
    1. Fingering charts: the 7 instruments as 44 px rows with icons
    2. Scales
    3. Worksheets
    4. FAQ and Contact
- **High: focus is weak and there is no skip link.**
  - Header links, pills and buttons show only the browser's 1 px auto outline.
  - Fix: a global `:focus-visible { outline: 2px solid #3d5be3; outline-offset: 2px; }` and a "Skip to content" link as the first focusable element.
- **Medium: "Fingering charts" in the nav is a plain link.** Fix: make it a dropdown listing the 7 instruments plus "All instruments", so any chart is two clicks from anywhere.
- **Medium: the header CTA is "Build a worksheet" in solid style on every page, including note pages where the visitor came for a fingering.** Fix: relabel it "Print a worksheet" in the secondary style (`border border-accent text-accent`). Keep the solid style for each page's own primary action.

### /instruments
Screenshots: `design1\shots\instruments_1280_full.jpg`, `design1\shots\instruments_375_fold.png`

**Works:** clear h1, good icons.

- **Medium: on mobile each card fills about a whole screen**, so 7 instruments take 7 screens. The "All / Woodwinds / Brass" pills wrap and get clipped, and filtering 7 items is pointless.
  - Fix: remove the filter.
  - Below sm, use rows: `flex items-center gap-4 p-3 min-h-[72px]`, with a 64 px icon tile, name `text-base font-bold`, and meta `text-sm text-[#6b7385]`.
  - Keep the cards at sm and up.
- **Low: tag inconsistencies.** "Band / Orchestra" wraps inside its tag, and "Bb transposition" uses "Bb" while the rest of the site uses ♭. Fix: `whitespace-nowrap` and the ♭ glyph.

### Chart pages (recorder, flute, trumpet, trombone)
Screenshots:
- `design1\shots\chart-flute_1280_fold.png`, `design1\shots\chart-flute_1280_full.jpg`
- `design1\shots\chart-recorder_768_fold.png`, `design1\shots\chart-trumpet_375_full.jpg`, `design1\shots\chart-trombone_1280_fold.png`
- `design1\shots\chart-flute-open_1280_fold.png`, `design1\shots\chart-flute-open_375_fold.png`, `design1\shots\chart-flute-filter_375_fold.png`
- `design1\shots\detail_trumpet_table_375.png`
- `design1\pdf\chart-flute_p1.png`, `design1\pdf\chart-flute_p2.png`

**Works, do not touch:** the Key Reference panel, the note card opening in place to show alternates, the full table with octave-numbered note links, the "More for flute" section and the breadcrumbs.

- **Critical: printing a chart page (Ctrl+P) gives a poor handout.**
  - The filter pills and the "Build a printable chart" and "Create a quiz" buttons print.
  - Page 1 holds only 3 notes, and the flute chart runs to 6 pages.
  - It prints only the "Beginner" subset, with nothing on the page saying so.
  - Fix:
    - `print:hidden` on the header buttons, pills and note count.
    - The card grid gets `print:grid-cols-4 print:gap-2`, and cards get `print:p-2 print:break-inside-avoid`.
    - Add a print-only line under the h1 (`hidden print:block text-sm`): "Showing: Beginner notes (13)".
- **High: the default filter is "Beginner" while the h1 says "All Notes, 3 Octaves".** On flute only 13 of 38 notes show; on trombone only 5 of 31. A visitor looking for high B♭ will not find it. Fix: default to "All notes"; keep Beginner as a pill.
- **High: card labels drop the octave.** Flute shows "D … D", "E … E". Fix: label as `D4` / `D5` and use the same name order as the note pages.
  - Today the chart says "A♯/B♭" while the note page says "B♭ (A♯)".
  - Use the band spelling first everywhere: "B♭4", with A♯4 as the small secondary name.
- **High: the opened card's alternate captions must change.**
  - The opened card captions each alternate with the chart data's free-text description (for example "Thumb B♭ lever + L1").
  - The Music Specialist has ruled that these descriptions must not be printed, because several are false.
  - Fix: caption each alternate with the computed sentence from `alternateWords()` in `src/lib/fingeringWords.js`. On flute B♭4 and B♭5, also use the names from `fluteBflatName()`: "thumb B♭", "one-and-one B♭", "side-lever B♭".
  - Style: `text-sm text-[#4a5060]` under the alternate's fingering text.
- **High: on mobile, each card is 264 px tall**, so a trumpet chart is about 11 screens of cards. Fix by family, below sm:
  - Valves: `grid-cols-2 gap-3`, card `p-3`.
  - Recorder: `grid-cols-3`.
  - Flute and trombone: one compact row per note, `flex items-center gap-3 p-3`, with name and staff on the left and the diagram filling the remaining width (as on the flute scale sheet).
- **Medium: on phones the fingering table hides its "Teaching notes" column in a sideways scroll** (table 528 px wide inside 325 px) with no visual cue, which leaves rows tall and mostly empty. Fix: below sm, render each row as `grid grid-cols-[auto_1fr] gap-x-3 py-3 border-t` with note and fingering on line 1 and the notes as `text-sm text-[#4a5060]` on line 2.
- **Low: subtitle punctuation glitch** "closed G#. · 38 notes". Fix: "Concert C flute · Boehm system, closed G♯ · 38 notes".
- **Low: the header buttons are `text-xs`.** Fix: use the standard button size.
- **Low: the sticky header covers scrolled-to anchors.** Fix: `scroll-mt-20` on section targets.

### Note pages (recorder B♭4, flute B♭4, trumpet C♯4, trombone F3, tuba E1, horn F4)
Screenshots: `design1\shots\note-flute-bb4_1280_full.jpg`, `design1\shots\note-flute-bb4_375_fold.png`, `design1\shots\note-recorder-bb4_768_fold.png`, `design1\shots\note-trombone-f3_375_full.jpg`, `design1\shots\note-tuba-e1_1280_fold.png`, `design1\shots\note-trumpet-cs4_1280_fold.png`, `design1\shots\note-horn-f4_375_fold.png`, `design1\pdf\note-flute-bb4_p1.png`

**Works, do not touch:** this is the best page type on the site.
- The diagram, staff and big fingering text are above the fold at every width, with a one-line description in words.
- Half-step navigation and the "Notes around" strip.
- It prints on one clean page.

- **Medium: the alternate-fingering cards have no captions.** Fix: caption each alternate with the computed sentence from `alternateWords()` in `src/lib/fingeringWords.js`. On flute B♭4 and B♭5, name them with `fluteBflatName()`: "thumb B♭", "one-and-one B♭", "side-lever B♭".
  - Style: `text-sm text-[#4a5060]` under the fingering text.
  - Do not use the chart data's free-text descriptions, per the Music Specialist's ruling.
- **Medium: there is no Print action on the page**, though it prints well. Fix: add a secondary "Print this fingering" button in "Practice and print".
- **Low: the same name appears three times.** The h1 "How to play B♭ (A♯) on flute", then a sub-line "B♭4 (A♯4)", then "Flute B♭4 (A♯4) fingering". Fix: drop the grey sub-line and put the octave in the h1: "How to play B♭4 on flute", with a small "(A♯4)".
- **Low: mobile breadcrumb wraps to 2 lines.** Fix: below sm show only `← Flute fingering chart`.
- **Low: the "Concert … on other instruments" boxes look like inputs** rather than links. Fix: use the related-link component.

### /scales and /scales/[instrument]
Screenshots: `design1\shots\scales_1280_full.jpg`, `design1\shots\scales-flute_1280_fold.png`

**Works:** the concert-to-written table is excellent reference, and the instrument picker is clear.

- **Low: recorder scales are a run-on text line under the table** while every other instrument gets a column. Fix: add a "Recorder" column, or a separate row of cards, for its 6 keys.

### Scale sheets (recorder B♭, flute G♭, trumpet E, trombone B♭)
Screenshots: `design1\shots\scale-trumpet-e_1280_full.jpg`, `design1\shots\scale-flute-gb_375_full.jpg`, `design1\shots\scale-flute-gb_375_fold.png`, `design1\shots\scale-trombone-bb_768_fold.png`, `design1\pdf\scale-trumpet-e_p1.png`, `design1\pdf\scale-flute-gb_p1.png`

**Works:** one page each, a name line, and accidentals on every note. The prints are clean.

- **Medium: the printed trumpet sheet uses about 60% of the page, with small valve diagrams.** Fix: `print:` sizes that fill the page, e.g. cards `print:py-4` and diagram `print:w-[90%]`.
- **Medium: on a phone, flute scale diagrams are about 85 px wide and hard to read**, and the fingering text wraps ("T 123 G#|--- / Eb"). Fix: below sm, put the diagram on its own line at full card width under the name and staff; add `whitespace-nowrap` on the fingering text.
- **Low: titles are inconsistent.** "Concert E major scale for trumpet (written F♯ major)" vs "G♭ major scale for flute with fingerings". Fix: for concert-pitch instruments use "Concert G♭ major scale for flute".

### /first-five-notes
Screenshots: `design1\shots\first-five_1280_full.jpg`, `design1\shots\first-five_375_fold.png`, `design1\pdf\first-five_p1.png`

**Works:** the landscape print is excellent and the table reads well.

- **High: the "Print a first-five worksheet for one section" button grid is broken.** Buttons have uneven heights (the Flute, Tuba and Trombone boxes are tall and empty) and the columns are ragged. Fix:
  - A 6-row list, each row `grid grid-cols-[1fr_auto_auto] items-center gap-3 py-3 border-t`.
  - Columns: instrument name, a "Worksheet" secondary button, a "Sight-reading" secondary button.
  - All buttons `min-h-11 whitespace-nowrap`.
- **Medium: the "Concert B♭ major scale for every instrument" links use `text-lg`**, which no other link list uses. Fix: the related-link component.
- **Low: the mobile table scrolls sideways** with no cue. Fix: a right-edge fade gradient, or the caption "Scroll for more notes →".

### /builder (empty and the 3 modes)
Screenshots: `design1\shots\builder_1280_full.jpg`, `design1\shots\builder-ref_1280_full.jpg`, `design1\shots\builder-ref_375_full.jpg`, `design1\shots\builder-fill_1280_fold.png`, `design1\pdf\builder-ref_p1.png`, `design1\pdf\builder-id_p1.png`, `design1\pdf\builder-fill_p2.png`

**Works:** the numbered steps, the live preview, and the empty state's steps 2 to 4.

- **High: the default 13-note beginner worksheet prints on 2 pages in every mode.** Reference and fill fit 9 per page; identify fits 12 per page, so 1 note spills. Fix:
  - `print:grid-cols-4 print:gap-3`, and cards `print:py-2`.
  - Size the diagram so 16 cards fit on one Letter page.
- **Medium: on mobile the preview is 2 columns and the fingering text wraps** ("T 123|12- / Eb"). Fix: `grid-cols-1 min-[420px]:grid-cols-2` and `whitespace-nowrap` on the fingering text.
- **Low: mode-name capitalisation.** "Quiz: Identify Note" (Title Case) here vs "Quiz: identify the note" in the nav and home. Fix: sentence case everywhere.

### /import (empty and loaded with 01_c_major_quarters for trumpet)
Screenshots: `design1\shots\import_1280_full.jpg`, `design1\shots\import-loaded_1280_full.jpg`, `design1\shots\import-loaded_1280_fold.png`, `design1\shots\import-loaded_375_fold.png`, `design1\pdf\import_p1.png`

**Works:** the printed part is clean, and there is a fingering under every note.

- **High: controls are out of order.**
  - After loading, the instrument select sits low on the left, below a large empty gap. Print and the downloads sit top right.
  - On mobile, "Print / Export PDF" comes before the instrument select.
  - Fix: a single column (`max-w-xl`) with numbered steps:
    1. File: the drop zone, which collapses to a one-line "filename · Change file" after loading.
    2. Instrument: the select at `min-h-11`.
    3. Print: the primary button, with the downloads as `text-sm` text links beneath.
- **Medium: the explanatory paragraph is about 12 px grey text, 5 lines long.** Fix: `text-sm text-[#4a5060] max-w-prose`, with the MuseScore tip in a callout.
- **Medium: the empty state has no direct way to start.** Fix: a secondary "Try a sample score" button that loads a bundled file; drop-zone copy "Drop a MusicXML file here or choose one".
- **Low: the on-screen sheet has no page edge.** Fix: `shadow-sm ring-1 ring-[#e5e8ed]` on each page.

### /sight-reading (beta)
Screenshots: `design1\shots\sight_1280_fold.png`, `design1\shots\sight_375_full.jpg`, `design1\pdf\sight_p1.png`

**Works:** the print and the quick-start chips.

- **Medium: select text is truncated.** "Lowest note (auto" and, on mobile, "Steps and ski". Fix: `min-w-[12rem]` on these selects; at 375 use a single column `grid-cols-1`.
- **Medium: 9 option groups are visible at once.** Fix: show instrument, quick start, notes and diagrams; put rhythm, time, moves, bars, exercises and end-on under a `<details>` "More options".
- **Low: the "Print / Export PDF" button has a grey border here; the rest of the site uses the accent outline.** Fix: the secondary button style.
- **Low: layout shift 0.075** (the sheet and footer move). Fix: `min-h-[70vh]` on `.score-pages` until the sheet renders.
- **Low (also /import): engraved sheet titles are in Times**, which looks dated next to the site font. Fix: set the score text font to the site sans, or leave it as a deliberate engraving choice.

### /faq, /contact, /privacy
Screenshots: `design1\shots\faq_1280_fold.png`, `design1\shots\contact_375_full.jpg`, `design1\shots\privacy_768_fold.png`

These are fine. The only change is the site-wide one: form-control borders at 3:1.

### 404 (/instruments/flute/z-9)
Screenshot: `design1\shots\404_1280_fold.png`

- **High: it looks broken.**
  - The buttons wrap inside themselves ("Go / Home", "FAQ / & / Help").
  - The footer stops short, leaving a white band below it.
  - Fix:
    - Buttons `whitespace-nowrap min-h-11 px-4`.
    - Layout `body: min-h-screen flex flex-col`, `main: flex-1`.
    - For a missing note, show the instrument's note grid (links to all its notes) under the message. That is the answer the visitor wanted.

### Site-wide measurements
Full numbers are in `DESIGN-PRINCIPLES.md` under "Measured baseline".
- Accent text and white-on-accent buttons are 4.34:1 (fail).
- Muted grey #7a8294 is 3.85:1 (fail); #9aa1b1 is 2.59:1 (fail).
- Input borders are 1.23:1 (fail).
- 16 font sizes are in use.
- There is no horizontal overflow anywhere.

## 2. Home page proposal

**Section order:**
1. **Hero with a two-step picker**
2. **Trust line**, directly under the picker: "Every primary fingering is checked against at least two published charts. Sources →" (`text-sm text-[#4a5060]`)
3. **"Every fingering, every instrument":** the 7 instrument cards with sample diagrams (the current section, moved up), each linking to its chart
4. **"Print it for class":** one row of 5 cards. Reference chart, Identify quiz, Fill-the-chart quiz, Scale sheets, First five notes. Each card links straight to its tool.
5. **"Fingerings under your own music":** the import card (current copy; keep "MusicXML" visible)
6. **Footer CTA:** "Find a fingering" (primary) and "Print a worksheet" (secondary)

**Hero copy and controls:**
- Eyebrow: `Free for band and general-music teachers`
- h1: **"Fingering charts for every band instrument"**
  - Classes: `text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-[#1a1d23]`
- Sub-line: "Every fingering for every band instrument: charts, printable worksheets, and fingerings added to your own sheet music." `text-lg text-[#4a5060] max-w-[60ch] mx-auto`
- Picker, inside `mt-8 max-w-3xl mx-auto`:
  - **Step 1, "Instrument":** 7 chips with icons, `grid grid-cols-4 sm:grid-cols-7 gap-2`. Each chip is a button `min-h-11` with `aria-pressed`.
  - **Step 2, "Note":** appears after step 1 (or defaults to flute). It shows the instrument's notes in octave rows as `min-h-11 min-w-11` chips, using the same component as the builder note chips. Each chip is a link to the note page.
- **Primary button: "Find a fingering".** On mobile it scrolls to and focuses the picker. Once an instrument is chosen it becomes "Open the flute chart →".
- **Secondary button: "Print a worksheet"** (`/builder`), using the outline style.
- Import is not in the hero; it is section 5.
- **Acceptance:**
  - At 375×812 the h1, sub-line and Step 1 chips are visible without scrolling.
  - A note page is reached in 2 taps from home.
- The same picker component later becomes the `/fingerings` hub (Release 5) and the mobile menu's "Fingering charts" panel.

## 3. Top 15 changes for the next release

| # | Page(s) | Change | Acceptance check |
|---|---|---|---|
| 1 | All | Contrast tokens: accent #3d5be3 (hover #2f4bc9); text #7a8294 and #9aa1b1 → #6b7385; control borders #858c9c; footer links #b5bbc8 | A script over every page type finds no text under 4.5:1 and no input border under 3:1 |
| 2 | 4 chart pages | Print: `print:hidden` on buttons, pills and count; `print:grid-cols-4 print:gap-2`, cards `print:p-2`; print-only "Showing: …" line | Flute 13-note PDF is 1 page; all 38 notes print in 3 pages or fewer; no buttons or pills in the PDF |
| 3 | Chart pages | Default filter "All notes"; card labels with octave (`B♭4`, A♯4 secondary), same order as note pages | /instruments/flute shows 38 cards on load; no two cards share a label |
| 4 | All (mobile) | 44 px menu button and panel; Scales reachable; header on one line | At 375 the header is one line; the menu lists 7 instruments, Scales, Worksheets and FAQ, all rows at least 44 px |
| 5 | Home | Hero copy, buttons and instrument → note picker (section 2) | At 375×812 the h1 and instrument chips are above the fold; home → note page in 2 taps; the h1 contains "Fingering charts" |
| 6 | Home | Section order Hero → Trust → Instruments → Print it for class → Import → CTA; remove the duplicate text-card trio | Instruments start within 1.5 screens at 375 |
| 7 | Builder (3 modes) | `print:grid-cols-4 print:gap-3`, cards `print:py-2`, diagram sized for 16 per page | 13 and 16 notes print on 1 page in all modes |
| 8 | All | Global `:focus-visible` 2 px accent outline; skip link | Tabbing on /instruments/flute shows a 2 px accent outline on every stop; the first Tab shows "Skip to content" |
| 9 | 404 | Nowrap `min-h-11` buttons; `body` flex column with `main flex-1`; the instrument's note links for a missing note | No wrapped labels at 375 or 1280; no white band under the footer at 1280×900 |
| 10 | /first-five-notes | 6-row list (instrument, Worksheet, Sight-reading), equal 44 px buttons; related links in the standard component | Buttons are equal height and columns line up at 375, 768 and 1280 |
| 11 | Chart pages (mobile) | Compact cards per family: valves 2 columns, recorder 3 columns, flute and trombone rows | At least 4 trumpet notes per 812 px screen at 375; flute diagrams at least 260 px wide |
| 12 | /import | One column: 1 File → 2 Instrument → 3 Print; intro `text-sm text-[#4a5060]`; "Try a sample score" | At 375 the select comes before Print; the sample loads a part with no file chosen |
| 13 | Note, scale, chart, first-five and builder pages | One related-link component replaces the 4 current styles; header buttons at standard size | No `text-lg` link pills and no `text-xs` header buttons remain |
| 14 | Chart pages (mobile) | Fingering table becomes stacked rows below sm | At 375 the table has no sideways scroll and the teaching notes are visible |
| 15 | All note pages, and opened chart cards | Caption alternates with `alternateWords()` (`src/lib/fingeringWords.js`) and, on flute B♭4/B♭5, `fluteBflatName()` ("thumb B♭", "one-and-one B♭", "side-lever B♭"); never the chart data's free-text descriptions. Add a "Print this fingering" secondary button on note pages | Every alternate on flute B♭4 has a computed caption; none of the free-text descriptions appear on any page or PDF; Print opens the dialog and the PDF is still 1 page |

### Backlog (Medium and Low, not in the 15)
- /instruments: mobile rows; drop the filter
- Sight-reading: "More options" disclosure; truncated selects; secondary button style; layout-shift reserve
- Scale sheets: print sizing; mobile diagram width; title wording
- /scales: recorder column
- Note pages: breadcrumb parent-only on mobile; remove the duplicate note-name sub-line
- Builder: sentence-case mode names; single-column mobile preview below 420 px
- Engraved sheet title font (sight-reading, import)
- Header: "Fingering charts ▾" instrument dropdown; CTA relabelled "Print a worksheet" in secondary style
- Home: euphonium and tuba sample diagrams
- /instruments: tag nowrap and ♭ glyph
- Chart pages: subtitle punctuation; `scroll-mt-20` on anchors
- /import: page edge on the on-screen sheet
- /first-five-notes: sideways-scroll cue on the mobile table

## 4. What I could not look at
- **Rhythm reading:** /rhythm-reading is not live (it returns the 404 page).
- **Merriam-Webster:** blocked by a Cloudflare bot check, so the dictionary comparison is from other sources only.
- **Filtered chart at 768 and 1280:** the filter was captured at 375 only; at those widths the "2nd Octave" click did not register in the script, but the 375 shot shows the filter works.
- **Real iOS and Android rendering, screen readers, and Core Web Vitals field data:** only lab layout shift in headless Chrome.
- **Accuracy of fingerings and of any alternate wording:** that is the Music Specialist's area.
- **Some guidance came from secondary sources:**
  - Apple HIG and Material 3 pages did not load as text, so 44 pt and 48 dp are cited through WCAG 2.5.5 instead.
  - Hoober's grip findings come from secondary summaries.
