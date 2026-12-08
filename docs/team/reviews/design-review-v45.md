# Design review, Release 4 candidate v45 (pre-ship), 2026-12-08

**Reviewer:** Product Designer.

**What was reviewed:** branch `team/night-2026-12-07` at 87c6edc, as the production build in `.next`.
- Served by `next start -p 3134`, which I stopped at the end.
- 45 page states, each at 375, 768 and 1280 px, fold and full page.
- Focus-visible states.
- 13 Letter PDFs, rendered to images and opened.

**Out of scope** (already specified for Release 5): home hero and picker, nav and mobile menu, /instruments phone rows, import step order. They are reported below only where this release made them worse, and it did not.

**Where the files are.** Everything sits under `C:\Users\mlhfa\AppData\Local\Temp\claude\s\119603027655\scratchpad\design4\` (below, `d4\`):
- Screenshots: `d4\shots\<page>_<w>_fold.png`, `d4\shots\<page>_<w>_full.jpg`, and crops `d4\shots\c_*.png`.
- PDFs: `d4\pdf\*.pdf`, rendered pages `d4\pdf\*_pN.png`.
- Metrics: `d4\metrics.json`.
- Scripts: `capture.mjs`, `pdfs.mjs`, `focus.mjs`, `focus2.mjs`, `crop.py`.
- v43 "before" shots: `...\scratchpad\design1\shots\`.

---

## Verdict: ship after fixes

Five High findings block the push. All are small CSS or class changes.

1. **H1. Monospace ligatures corrupt the fingering text everywhere** (screen and print). `T 12-|--- Eb` renders as `T 12⊣--- Eb`, and `T 123|-56-` as `T 123⊢56-`.
2. **H2. The recorder chart prints on 4 pages, each about one-third blank.**
3. **H3. Opening a chart card stretches the two cards beside it** into tall empty boxes, at 768 and 1280.
4. **H4. Flute and trombone phone rows: the diagram width depends on the note name.**
   - Diagrams do not line up from row to row.
   - In an opened card the primary diagram (about 190 px) is smaller than its alternates (about 330 px), so the hierarchy is inverted.
5. **H5. Recorder phone cards (3 across) are cramped and misaligned.**

Everything else can follow in the next release. The core of this release is good:
- **Tokens:** every text colour on every page now passes AA.
- **Type scale:** exactly the 8 sizes allowed.
- **Focus:** a 2 px ring on every stop, plus a skip link.
- **Chart print:** the flute Beginner chart prints on 1 page, and All on 3 pages with a "Showing:" line.
- **Words next to the diagrams:** they work well on note pages.
- **404:** fixed.
- **Stacked table:** no sideways scroll.
- **First-five:** the button list is fixed.

---

## Duty 1: research (sources read 2026-12-08)

**(a) Stating a diagram's content in words next to it**
- W3C WAI complex images: a complex image needs a short identification plus a long description of the essential information. The description can sit next to the image or in `figure`/`figcaption`. https://www.w3.org/WAI/tutorials/images/complex/
- W3C WAI decorative images: when adjacent text already conveys an image's information, "there is no need to repeat this information" and the image can take `alt=""`. https://www.w3.org/WAI/tutorials/images/decorative/
- W3C WAI informative images: whether an image is redundant is "a judgment that authors make". Instructions shown in an illustration are better put in the main text so everyone gets them. https://www.w3.org/WAI/tutorials/images/informative/
- WCAG 1.1.1 (Understanding): redundant alternatives "just distract" screen-reader users. https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html
- MDN `figcaption`: it names its `figure`. https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/figcaption
- I found no primary NN/g source for the claim that captions are read more than body text, so I do not rely on it.
- **What this gives:** the visible sentence is the text alternative. The diagram should then not repeat it to a screen reader.
  - Today `FingeringDiagram` wraps each diagram in `role="img" aria-label="…in words…"`.
  - The same words then appear as visible text right beside it.
  - So a screen-reader user hears the fingering twice on note pages, chart cards and alternates (finding M10).

**(b) Dense reference cards on phones**
- NN/g, cards component: cards suit mixed content and browsing. They are poor for finding one item and comparing items, because elements do not sit in consistent positions. Lists keep each element in the same place and scan faster. "Cards take more space." https://www.nngroup.com/articles/cards-component/
- Apple HIG, lists and tables: keep row text succinct. A small image leads the row, followed by a brief label; long text goes to a detail view. https://developer.apple.com/design/human-interface-guidelines/lists-and-tables
- WCAG 2.5.8 / 2.5.5 (24 px minimum, 44 px target) and Android's 48 dp: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html , https://developer.android.com/guide/topics/ui/accessibility/apps
- Material 3 list specs and the Baymard mobile detail did not load as text, so they are not cited.
- **What this gives:** a phone chart is a comparison list. Every row must put the name, staff and diagram at the same x position, whatever the note is called or whether it has alternates. This release's rows do not (findings H4 and H5).

**(c) Print stylesheets for reference grids**
- MDN, printing: hide chrome in `@media print` and set margins with `@page`. https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Printing
- MDN, `break-inside: avoid` on a figure keeps it with its caption. https://developer.mozilla.org/en-US/docs/Web/CSS/break-inside
- Smashing Magazine (2018): grid fragmentation in print is "a suggestion rather than a command", so size cells so the page fills predictably. https://www.smashingmagazine.com/2018/05/print-stylesheets-in-2018/
- MDN, `print-color-adjust`: browsers drop backgrounds by default, so meaning must not depend on fills. https://developer.mozilla.org/en-US/docs/Web/CSS/print-color-adjust
- Chrome 131+ supports `@page` margin boxes for running headers. https://developer.chrome.com/blog/print-margins
- **What this gives:** a printed reference stands alone. It says which subset it is (done), it is black-line, and it fills the page. A grid whose cell height leaves a third of every page blank is a design defect, not a browser quirk (finding H2).

---

## Status of the v43 findings and top 15

| v43 item | Status | Evidence |
|---|---|---|
| #1 Contrast tokens | **Fixed** | `metrics.json`: text colours in use are #1a1d23, #4a5060, #3d5be3, #6b7385, #b5bbc8 (footer only), #15803d and #b42318. No failing colour remains. Input borders are visible on /contact (`contact_375_full.jpg`). |
| #2 Chart print | **Fixed for flute, partly fixed overall** | Flute Beginner prints on 1 page and All on 3 (`pdf\chart-flute-beginner_p1.png`, `chart-flute-all_p1..3.png`). Controls are hidden and the "Showing:" line is present. Recorder All prints on 4 pages, about one-third blank each (H2). |
| #3 Default "All notes" and octave labels | **Fixed** | `chart-flute_1280_fold.png`: All notes is active, 38 notes, "C♯4 D♭4". |
| #4 Mobile menu | Deferred to Release 5 (not worse) | `home_375_fold.png` |
| #5, #6 Home | Deferred (not worse) | `home_1280_full.jpg` |
| #7 Builder print fits 1 page | **Not fixed** | Flute reference, 13 notes: 2 pages (`pdf\builder-ref_p1.png`, `_p2.png`). Trumpet identify: 1 page. |
| #8 Focus ring and skip link | **Fixed** | `focus_1280_flute_skip_fold.png` and `focus_1280_flute_16.png`. Every stop has a 2 px #3d5be3 outline, or a focus-within ring on card links (`focus2_note_20.png`). |
| #9 404 | **Fixed** | `404_1280_fold.png`, `404-note_1280_fold.png`, `404-note_375_full.jpg`: nowrap buttons, the footer reaches the bottom, the instrument's note grid is shown. |
| #10 First-five button list | **Fixed** | `first-five_1280_full.jpg`, `first-five_375_full.jpg` |
| #11 Compact chart cards on phones | **Partly fixed** | Trumpet: 2 across, about 5 notes per screen (good). Flute row card: about 265 px tall, the same as v43's 264, and its diagram width varies by row (H4). Recorder: 3 across, cramped (H5). |
| #12 /import one column, sample score | Deferred | The intro is now `text-sm text-body` (`import_1280_fold.png`). |
| #13 One related-link component, standard header buttons | **Partly fixed** | Done on chart "More for", scale index, first-five and note-page scale links. Not done on the note page "Practice and print" links, the scale-sheet "Same scale for" pills, the /scales recorder line and the first-five link (M2, M4). |
| #14 Stacked table on phones | **Fixed** | `c_flute375_tbl.png`, `c_rec375_tbl.png`. Alternates inside a row run on (M8). |
| #15 Alternate captions and "Print this fingering" | **Fixed** | `c_noteflute1280_b.png`: "Thumb B♭" and "Side-lever B♭" with sentences, and the button is present. |
| Subtitle "G#. ·" glitch | Fixed | "closed G♯ · 38 notes" |
| `text-xs` header buttons | Fixed | `chart-trumpet-table_1280_fold.png` |
| /instruments tags (nowrap, ♭) | Fixed | `instruments_1280_fold.png` |
| Sight-reading grey print button | Fixed | `sight_1280_fold.png` |
| Truncated sight-reading selects | Fixed at 1280 | `sight_1280_fold.png` |
| Note page: duplicate name sub-line | Not fixed (backlog) | `note-flute-bb4_1280_fold.png`: "B♭4 (A♯4)" under the h1 |
| Mobile breadcrumb wraps | Not fixed (backlog) | `chart-recorder-table_375_fold.png`, `note-tuba-e1_375_fold.png` |
| Scale-sheet phone diagrams about 85 px; text wraps | **Not fixed, slightly worse** | `c_scaleflute375.png`: diagrams about 110 px, and the fingering now breaks inside a token ("T 123 G#\|-- / - Eb"). See M4. |
| Scale print uses about 60% of the page | Not fixed | `pdf\scale-trumpet-e_p1.png` |
| Scale title wording | Not fixed | "G♭ major scale for flute with fingerings" vs "Concert E major scale for trumpet" |
| /scales recorder run-on line | Not fixed | `scales_1280_full.jpg` |
| Sight-reading "More options" | Not fixed | `sight_1280_fold.png` |
| Builder: sentence-case mode names; single column under 420 px | Not fixed | `builder-id_1280_full.jpg`: "Quiz: Identify Note" |
| First-five mobile scroll cue | Not fixed | `first-five_375_full.jpg` |
| /import page edge | **Partly; looks worse** | Only a bottom shadow line shows, floating under the part (`c_importloaded.png`). See L5. |
| Engraved titles in Times | Unchanged (by choice) | `pdf\import_p1.png`, `pdf\rhythm_p1.png` |

---

## New findings

### High (blocks the push)

**H1. JetBrains Mono ligatures change the fingering shorthand.**
- **Where:** every page and print that shows `font-mono` fingering text. That is chart cards, the all-notes table, note pages ("Notes around"), the builder preview and PDFs, and first-five. The recorder is worst: most notes in octave 2 are affected.
- **What is wrong:**
  - `-|` becomes ⊣ and `|-` becomes ⊢.
  - Flute A4 reads `T 12⊣--- Eb`; recorder F♯4 reads `T 123⊢56-`; recorder A4 reads `T 12⊣----`.
  - Teachers copy this shorthand onto whiteboards. A glyph that is not in the notation is a wrong fingering on paper.
- **Evidence:**
  - `pdf\chart-recorder-all_p1.png` (F♯4), `pdf\chart-recorder-all_p2.png` (A♭4, A4, C5, C♯5, D5)
  - `pdf\chart-flute-all_p1.png` (A4), `pdf\builder-ref_p1.png` (A)
  - `c_flute375_tbl.png`, `c_rec375_tbl.png`, `chart-flute-open_375_fold.png`
  - This was already present in v43 (`design1\shots\chart-flute-open_1280_fold.png`) and I missed it then.
- **Breaks:** Strategy "Trust: nothing false is printed"; principle 1.
- **Fix:** in `src/app/globals.css`:
  ```css
  .font-mono, code, kbd, samp { font-variant-ligatures: none; font-feature-settings: "liga" 0, "calt" 0; }
  ```
  - Alternative: pass `JetBrains_Mono({ …, adjustFontFallback: false })` and add the Tailwind class `[font-variant-ligatures:none]` to every fingering span.
  - Acceptance: the text of `pdf\chart-recorder-all.pdf` rendered to an image shows `T 123|-56-` for F♯4, and no ⊣ or ⊢ appears on any page.

**H2. The recorder chart prints on 4 pages with about one-third of each page blank.**
- **Where:** `/instruments/recorder`, Ctrl+P, All notes. Evidence: `pdf\chart-recorder-all_p1.png` to `_p4.png`.
- **What is wrong:** 8 cards per page, then 30–35% white space on every page; the last page holds 3 cards. The cards are about 3.3 in tall, so a third row of 4 does not fit.
- **Breaks:** principle 15 and the rule "A chart page printed with Ctrl+P is a usable handout"; new principle 24.
- **Fix:** keep `print:grid-cols-4` and cap the recorder diagram in print so 3 rows fit:
  - recorder diagram wrapper: `print:h-[1.55in] print:w-auto`
  - staff: `print:h-[0.35in]`
  - sentence: `print:text-[7pt] print:leading-tight` (already set)
  - That gives 12 per page and 27 notes on 3 pages.
  - Alternative: `print:grid-cols-5` for the recorder only, at the current height (10 per page, 3 pages).
  - Acceptance: recorder All prints on 3 pages or fewer, and no page except the last is under two-thirds full.

**H3. Opening a card stretches its row neighbours into tall empty cards.**
- **Where:** chart pages at 768 and 1280. Evidence: `chart-flute-open_1280_fold.png` (A♭4 and A4 run to about 600 px of white), `chart-flute-open_768_fold.png`. Also in v43 (`design1\shots\chart-flute-open_1280_fold.png`).
- **Breaks:** "be strict about anything that looks broken"; card rules.
- **Fix:**
  - Add `items-start` to the card grid (`grid ${phone.grid} sm:grid-cols-2 md:grid-cols-3 …`).
  - Alternatively, make the opened card span the row: `md:col-span-3 sm:col-span-2`, with the alternates laid out `md:grid md:grid-cols-3 md:gap-4` inside it.
  - The span is the better fix because the alternates get room. Use it.

**H4. Flute and trombone phone rows: the diagram width and position depend on the name, and opened cards invert the hierarchy.**
- **Where:** 375. Evidence: `c_flute375_a.png` (B3, C4 and D4 diagrams start at x≈90; C♯4 and E♭4 at x≈108) and `chart-flute-open_375_fold.png` (B♭4 primary about 190 px wide, its alternates about 330 px).
- **What is wrong:**
  - The `grid-cols-[auto_1fr]` column grows with "C♯4 D♭4" and "+2 alt".
  - With the pill, the name row also pushes the diagram up beside the name.
  - So rows do not line up, and in an opened card the eye lands on the alternates first.
- **Breaks:** principle 1 (the fingering first); new principle 23 (fixed positions in phone rows).
- **Fix** (in `PHONE.row`):
  - button: `max-sm:grid max-sm:grid-cols-[52px_1fr] max-sm:gap-x-2 max-sm:gap-y-1`
  - name line: `max-sm:col-span-2 flex items-baseline gap-2`, with the A♯ name and the alt pill inline on that line
  - staff: column 1, row 2; diagram: column 2, row 2 (`max-sm:w-full`)
  - mono text and sentence: `max-sm:col-span-2`
  - Alternates inside an opened phone card: `max-w-[260px] mx-auto`, so no alternate is wider than the primary.
  - Acceptance: at 375 every flute row's diagram has the same left x and width (±2 px), opened or not.

**H5. Recorder phone cards, 3 across, are cramped and misaligned.**
- **Where:** 375. Evidence: `c_rec375_cards.png`, `chart-recorder-open_375_fold.png`.
- **What is wrong:**
  - "+1 alt" wraps under the name on F♯4, A♭4 and B♭4, so staves and diagrams sit at different heights in the same row.
  - The fingering text is left-aligned under centred sentences.
  - Sentences run 4–6 lines in a 100 px column.
  - The link is a bare "F♯4→".
  - The opened card's "Alternate fingerings" heading wraps.
- **Breaks:** principle 23; consistency.
- **Fix:**
  - `PHONE.recorder`: grid `grid-cols-2 gap-3`, card `p-3`.
  - Alt pill moves to the bottom row next to the link, or onto the name line with `whitespace-nowrap` and `text-xs`.
  - Fingering text: `text-sm text-center whitespace-nowrap`.
  - Drop the `max-sm:sr-only` on "More about ", or make the whole card the link target.
  - Acceptance: at 375 every recorder card in a row has its diagram top at the same y.

### Medium

**M1. Chart header buttons stack at uneven widths beside long titles.**
- **Where:** flute and recorder at 768 and 1280; trumpet at 768. Evidence: `chart-flute_1280_fold.png` ("Build a printable chart" over a narrower "Create a quiz", and the h1 wraps "3 / Octaves"), `chart-trumpet_768_fold.png`.
- **Fix:**
  - Button group: `flex gap-2 shrink-0 md:flex-nowrap`.
  - Title block: `min-w-0 md:max-w-[60%]`.
  - Below md the buttons sit under the title, side by side, as at 375.

**M2. Note page "Practice and print" mixes the button and link roles.**
- **Where:** `c_noteflute1280_b.png`, `note-flute-bb4_375_full.jpg`.
- **What is wrong:** 5 boxes in button style. Three are navigation (full chart, first five, sight-reading), so they should use the related-link component, as the "Flute scales with…" row directly above does. "Full Flute fingering chart" also capitalises Flute.
- **Fix:**
  - Keep the primary "Make a worksheet with B♭4" and the secondary "Print this fingering".
  - Move the others to a "More for flute" row of `RelatedLink`s: "Flute fingering chart", "Beginning band first five notes", "Sight-reading with B♭ and nearby notes".

**M3. "Other octaves" and "Same fingering" lines wrap their monospace parentheticals.**
- **Where:** `note-flute-bb4_375_full.jpg` ("B♭6 (T ---|1 / Dtr)"); `note-horn-cs6_1280_fold.png` has 3 octaves on one line, which works only at desktop width.
- **Fix:** render as a list, `<ul class="space-y-1">`, each item `<li class="flex flex-wrap gap-x-2"><a …>B♭5</a><span class="font-mono text-sm text-body whitespace-nowrap">T 1--|1-- Eb</span></li>`.

**M4. Scale sheet on phones: diagrams about 110 px wide, the fingering breaks inside a token, and "Same scale for" uses the filter-pill shape for links.**
- **Where:** `c_scaleflute375.png`, `scale-flute-gb_375_fold.png`.
- **Fix:**
  - Below sm the row becomes `grid grid-cols-[auto_1fr]`, with name, number and staff on line 1 and the diagram `col-span-2 w-full` on line 2.
  - Fingering text: `whitespace-nowrap`.
  - "Same scale for": `RelatedLink` items in `flex flex-wrap gap-2`, the current one as `aria-current="page"` with `border-accent text-accent`.
  - Print: `print:py-4` cards and diagram `print:w-[90%]`, so the trumpet sheet fills more than 60% (`pdf\scale-trumpet-e_p1.png`).

**M5. The French horn caveat on the note page is `text-xs` grey.**
- **Where:** `note-horn-cs6_1280_fold.png`, `pdf\note-horn-cs6_p1.png`.
- **What is wrong:** two sentences that qualify the fingering ("No single F horn chart we could check goes this high…") sit at 12 px #6b7385 inside the diagram card. That breaks "Explanatory text is never `text-xs` grey paragraphs".
- **Fix:** move it under the facts list as an info callout, `rounded-card bg-[#f8f9fb] border border-line p-4 text-sm text-body`, or set it in-card as `text-sm text-body`.

**M6. Flute phone cards are as tall as in v43 (about 265 px), and the page is 16,553 px at 375.**
- **Where:** `chart-flute_375_full.jpg`.
- **What is wrong:** the "More about B3 →" row costs about 50 px per card, which is 1,900 px over 38 notes.
- **Fix:** below sm, move the link to the name line, right-aligned: `max-sm:col-span-2 flex justify-between` with the link `text-sm font-semibold text-accent min-h-11 inline-flex items-center`. Keep it full-width at sm and up.

**M7. Printed chart staves are tiny and pale.**
- **Where:** `pdf\chart-flute-all_p1.png`, `pdf\chart-trumpet-all_p1.png`.
- **What is wrong:** the staff is `print:h-[0.4in]` with line ink of about #b0b5c0, against the rule "staff and clefs at #555 or darker". At arm's length the note position is hard to read.
- **Fix:** `print:h-[0.55in]` (flute and valves; recorder stays at 0.35in per H2), and in print CSS `.staff-line { stroke: #555 }` and `.clef { fill: #333 }`.

**M8. Phone table rows: alternates run on as one paragraph.**
- **Where:** `c_flute375_tbl.png` (B♭5: "Thumb B♭: Bb 1--|--- Eb – Left hand: … Side-lever B♭: T 1--|Bb--- Eb – Left hand…").
- **Fix:** `<ul class="mt-1 space-y-1.5 text-sm">`, with each item `<span class="font-semibold text-ink">Thumb B♭</span> <span class="font-mono whitespace-nowrap">Bb 1--|--- Eb</span><span class="block text-body">Left hand: …</span>`.

**M9. The same status is said several times on import** (principle 19).
- Rests-only file (`import-rests_1280_fold.png`): "This file has no pitched notes, so there is no instrument to choose" and "This file has no pitched notes, so there are no fingerings to add."
  - Fix: keep the second line only; the disabled select's own text "No instrument needed" says the rest.
- Band parts card (`c_band1280.png`): "Every note in every part has a fingering" (header), plus "All 73 notes have a fingering" in each row, plus "73/73 ✓ Every note".
  - Fix: drop the per-row sentence when it equals the column. Keep only the octave-move note ("Moved down 1 octave to fit the trombone").

**M10. Screen readers hear every fingering twice.**
- `FingeringDiagram` sets `role="img" aria-label="<sentence>"`, and the same sentence is visible next to it on note pages, chart cards, alternate cards and the table.
- **Fix** (WAI decorative-image guidance): where the visible sentence is adjacent, pass no `label`, so the SVG is `aria-hidden="true"`. Keep the label only where no words are shown (Notes-around thumbnails, builder preview, print-only sheets).

**M11. Builder: note-name spelling flips by instrument, and mode names are in Title Case.**
- **Where:** `builder-id_1280_full.jpg` (flute chips "A♯/B♭", "C♯/D♭"), `builder-fill_375_full.jpg` (trumpet "B♭/A♯"). Mode names: "Quiz: Identify Note", "Reference Chart".
- **Fix:** band spelling first on every chip ("B♭", with A♯ in the title attribute), and sentence case: "Reference chart", "Quiz: identify the note", "Quiz: fill the chart". The printed headings follow suit ("Flute fingering quiz: identify the note").

**M12. The builder default worksheet still prints on 2 pages** (v43 #7). See `pdf\builder-ref_p1.png`, `_p2.png`. Use the v43 fix: `print:grid-cols-4 print:gap-3`, cards `print:py-2`, diagram sized for 16 per page.

### Low
- **L1.** "More about B3→": the arrow touches the text in every chart card. Give the arrow span `ml-1`.
- **L2.** Table cells: the monospace fingering sits about 2 px above the sentence baseline (`c_trumpettbl1280.png`). Give the td `align-baseline`, or use `leading-6` on both.
- **L3.** h1s still in Title Case, against the sentence-case rule:
  - "Flute Fingering Chart – All Notes, 3 Octaves", "Score Import: Add Fingerings to Your Sheet Music", "Worksheet Builder", "Sight-Reading Builder", "Contact Us", "Band Instrument Fingering Charts", "Key Reference".
  - Change the visible h1s and keep the `<title>` wording for search.
- **L4.** The missing-note 404 leads with the generic "Sorry…" and puts five buttons below the grid, leaving "FAQ and help" alone on a row.
  - Fix: h1 "That note is not on the flute chart"; the grid comes next; then one primary "Flute fingering chart" and one secondary "All instruments".
- **L5.** The on-screen import part shows only a bottom shadow line under a tall white area, so it reads as a stray rule (`c_importloaded.png`). Use `ring-1 ring-line shadow-sm bg-white` on each page box, or remove the shadow.
- **L6.** The import error leaves the drop zone showing "lt.musicxml" in the success style. In the error state, the zone title becomes "Choose another file" and gets `border-error`.
- **L7.** The "Notes around" current card (`border-accent`) looks like a focus ring. Give it `bg-accent-light` with `aria-current="page"`, and no accent border.
- **L8.** "French Horn" is capitalised mid-sentence on note and first-five pages ("French Horn: reads F5"). Use "French horn".
- **L9.** /contact: the help text under the button is `text-xs`. Use `text-sm text-muted`.
- **L10.** Printed note page: the alternate cards drop their sentences (`pdf\note-flute-bb4_p1.png`). Print the sentence at `print:text-[8pt]`, so the handout has the words for the alternates too.

---

## Consistency audit: one system or not?

**Now consistent:**
- **Colour:** tokens are used everywhere; no failing grey.
- **Type:** 8 sizes (12, 14, 16, 20, 24, 30, 36, 48 px), every one allowed.
- **Primary and secondary buttons:** the same height (44 px), radius and accent outline on chart, note, first-five, 404, import, sight-reading and builder.
- **Filter pills:** one shape with `aria-pressed`.
- **Focus:** one ring.
- **Related links:** scale index, chart "More for…", note-page scale links, first-five scale links and builder "Instruments covered" now look the same.
- **Cards:** one border and radius.
- **Tables:** one header style.

**Remaining deviations:**
1. Navigation links styled as secondary buttons:
   - note page "Practice and print" (M2)
   - 404 button row (L4)
   - home "Concert scale sheets" / "First five notes" (home is deferred)
2. Links in filter-pill shape: scale sheet "Same scale for" (M4).
3. A plain inline link instead of a related link: /scales "Beginning band first five notes" and the recorder run-on line.
4. "Concert … on other instruments" is a two-line variant of the related link (`py-1.5`, mono second line). It is acceptable as a documented variant: add it to the rules as "Related link, two-line: `py-2` with `block font-mono text-xs text-muted`".
5. Three looks for choice controls:
   - segmented track (sight-reading "Sheet type")
   - accent-light chips (sight-reading quick start)
   - round pills (builder quick pick)

   Principle 18 asks for one segmented style. Quick start and quick pick should be the same component: the filter pill.
6. Two note-chip spellings and looks: builder "C♯/D♭" square chips vs sight-reading "C♯4" chips with subscript octaves (M11).
7. Title Case h1s on 7 pages (L3).
8. Explanatory `text-xs` grey on the horn note card, /contact, and the home cards (home deferred).
9. Header actions stack inconsistently between chart pages (M1).

---

## The words-next-to-diagram treatment

**Note pages: works well; do not touch.**
- Order: diagram, then the big monospace shorthand (`text-2xl`), then the alternate's name ("One-and-one B♭", `text-sm font-semibold text-muted`), then the sentence at `text-base`, centred and at most 2 lines at 1280.
- The eye lands on the diagram, then the shorthand. The sentence reads as a caption, not clutter.
- At 375 it is all above the fold (`note-flute-bb4_375_fold.png`).
- On recorder the sentence plus the hole-numbering hint fits (`note-recorder-bb4_375_fold.png`).
- Only the horn caveat is wrong (M5).

**Chart cards, desktop: works.**
- The sentence is `text-xs text-body`, centred, 2–3 lines under the shorthand. The diagram still dominates (`chart-flute_1280_fold.png`).
- For valves and trombone, "Press valves 1 and 2." / "Play in 2nd position." mostly repeats the shorthand. That is acceptable: one short line, and it helps beginners.

**Chart cards, phone: mixed.**
- Trumpet, 2 across: works (`chart-trumpet-open_375_fold.png`).
- Flute rows: the sentence is fine, but the row geometry is not (H4).
- Recorder, 3 across: the sentence runs 4–6 lines and drives the misalignment (H5). Two across fixes it.

**Table: right idea.**
- The words now sit in their own "In words" column at 1280 (`c_trumpettbl1280.png`) and on line 2 at 375.
- Alternates need their own lines (M8).

**Print: works.**
- 7 pt sentences under each card. A teacher can hand this to a student.
- The chart PDFs are where H1's broken glyphs show most.

**Wording:** consistent ("Left hand: … Right hand: …", "Cover the thumb hole and holes 1, 3 and 4."). The only verbal duplication is to screen readers (M10).

---

## Print: judged as a handout

| PDF | Verdict |
|---|---|
| Note page, flute B♭4 (`pdf\note-flute-bb4_p1.png`) | **Good.** One page, a clear hierarchy, and the URL at the foot. It uses the top 75% of the page; fine for a single note. The alternates lack their sentences (L10). |
| Note page, horn C♯6 (`pdf\note-horn-cs6_p1.png`) | **Good**, apart from the tiny grey caveat (M5). |
| Scale sheet, flute G♭ (`pdf\scale-flute-gb_p1.png`) | **Usable.** The name line, the numbering, and ascending/descending columns are right. The fingering wraps onto two lines (A♭ "T 123 G#\|--- / Eb"). Use `whitespace-nowrap` and a narrower staff column. |
| Scale sheet, trumpet E (`pdf\scale-trumpet-e_p1.png`) | **Usable but undersized.** The content fills about 60% of the page and the valve diagrams are small (M4 print sizes). |
| First-five (`pdf\first-five_p1.png`) | **Excellent.** Landscape, one page, the best handout on the site. |
| Flute chart, Beginner (`pdf\chart-flute-beginner_p1.png`) | **Good.** One page of 13 notes, says "Showing: Beginner (13 notes)", and has sentences. It needs the ligature fix (A4, A5 show ⊣) and a larger, darker staff (M7). |
| Flute chart, All (`pdf\chart-flute-all_p1..3.png`) | **Good.** 3 pages, 16/16/6. Same two fixes. |
| Recorder chart, All (`pdf\chart-recorder-all_p1..4.png`) | **Not acceptable yet.** 4 pages, each about a third blank, and most octave-2 shorthands are corrupted by ligatures (H1, H2). |
| Trumpet chart, All (`pdf\chart-trumpet-all_p1.png`) | **Good.** 2 pages, crisp valve diagrams. |
| Builder, flute reference (`pdf\builder-ref_p1.png`, `_p2.png`) | **Not fixed.** 2 pages for 13 notes. The diagrams sit at uneven heights from card to card. Chip labels read "A♯/B♭" (M11, M12). |
| Builder, trumpet identify (`pdf\builder-id_p1.png`) | **Good.** One page, a clear instruction line, answer blanks. |
| Rhythm sheet (`pdf\rhythm_p1.png`) | **Good and clean.** The engraving fonts are Times (an engraving choice; beta tool, no further investment). |
| Import part, trumpet (`pdf\import_p1.png`) | **Good.** A fingering under every note. |

---

## Proposed additions to DESIGN-PRINCIPLES.md

22. **The words are the text alternative.**
    - Every fingering diagram has one visible sentence directly under its shorthand, at `text-base` on note pages and `text-xs text-body` on cards.
    - When that sentence is adjacent, the diagram is `aria-hidden` (no `role="img"` label), so assistive tech reads the fingering once.
    - Sources: https://www.w3.org/WAI/tutorials/images/complex/ , https://www.w3.org/WAI/tutorials/images/decorative/ , WCAG 1.1.1.
    - For Arpelio: note pages, chart cards, alternate cards and table rows.
23. **On phones, items people compare go in rows with fixed positions.**
    - Name, staff and diagram start at the same x in every row, whatever the note name or alternate count; badges never change a column's width.
    - Sources: https://www.nngroup.com/articles/cards-component/ , https://developer.apple.com/design/human-interface-guidelines/lists-and-tables
    - For Arpelio: chart pages below sm use `grid-cols-[52px_1fr]` rows (flute, trombone) or 2-across cards (valves, recorder). An opened card never shows an alternate larger than its primary.
24. **A printed reference fills its pages.**
    - Size print cells so every page except the last is at least two-thirds full, and say which subset is printed.
    - Sources: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Printing , https://www.smashingmagazine.com/2018/05/print-stylesheets-in-2018/
    - For Arpelio: chart All prints in 3 pages or fewer per instrument; the builder default fits 1 page.
25. **Fingering shorthand is set without ligatures.**
    - `font-variant-ligatures: none` and `font-feature-settings: "liga" 0, "calt" 0` on all monospace text.
    - The shorthand is notation, and a coding font's ligatures (⊣, ⊢) change it.
    - Source: observed in this review (H1). For the property, see https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-ligatures (not re-read this session).

Design-system rule additions:
- Related link, two-line variant: `py-2` with a second line `block font-mono text-xs text-muted`.
- Quick-pick chips on builder and sight-reading use the filter pill. Segmented controls stay only for mutually exclusive modes.
- The opened chart card spans the row (`sm:col-span-2 md:col-span-3`) and the grid is `items-start`.

## What I could not check
- Real iOS and Android rendering, and real screen readers. M10 comes from the markup, not from listening.
- Whether Chrome's interactive print preview differs from puppeteer `page.pdf`. I used print media and Letter size with `preferCSSPageSize`.
- The rendered "All notes" table screenshot for the recorder at 375 came from a crop of the full page; the table scroll target was not found by the script.
