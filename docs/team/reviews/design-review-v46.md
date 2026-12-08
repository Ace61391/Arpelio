# Design review, Release 5 part A, candidate v46 (cc58294), 2026-12-08

Reviewer: Product Designer. Build: `.next` of `team/night-2026-12-07` at cc58294, served by `next start -p 3134` (PID 23904; I stopped it at the end). Production v45 was used for before-and-after.
Paths below are under `C:\Users\mlhfa\AppData\Local\Temp\claude\s\119603027655\scratchpad\design6\` (written `d6\`).
- Screenshots are in `d6\shots\`:
  - Home: `local-home_<w>_fold.png` / `_full.jpg` for 320 to 1440; `_pick-<inst>_fold.png` and `_picker.png` for each instrument; `local-home-nojs_*`; `prod-home_*`.
  - Other: header `hdr-<page>_<w>.png` with montages `hdr-montage_<w>.png`; menus `menu0/1_<w>_<page>.png`; phone menu `phmenu_<w>_{top,mid,end}.png`; focus `focus_*.png`; pages `<page>_<w>_fold.png` / `_full.jpg`; zooms `z-*.png`; montages `other-{a,b,c}_375.png`.
- Data: `d6\home-local.json`, `home-prod.json`, `nav.json`, `metrics.json`, `zoom.json`.
- Print: `d6\pdf\*.pdf` (Chrome, Letter) and print-media renders `d6\pdf\print-*.jpg`. Turning the PDFs into images was blocked in this session (the pdf.js load was denied and no local renderer is installed). Page counts come from the PDF page tree, and the layout comes from the print-media render at 720 px.

## Verdict: ship after fixes

The functional build is sound:
- The picker works with no JavaScript, has 44 px targets and keyboard support.
- There is no horizontal overflow on any page at 320 to 1440.
- The header and menus follow the disclosure pattern and behave correctly.
- `/instruments` dropped from 3093 to 1588 px at 375.
- N2 and N5 are fixed.

One High finding blocks the push: **H1, the hero reads as a form, and the blue "See all fingering charts" button outranks the picker.** The fix is classes and copy only, about an hour of work. Everything else can ship and follow.

## Duty 1: research used
- **Make the main task the most prominent thing; show real content.** NN/g, "Homepage design principles" (https://www.nngroup.com/articles/homepage-design-principles/):
  - "The most crucial tasks should be visually prominent … if everything is emphasized, nothing stands out." (4.2)
  - Display samples of your content so users form a mental model. (3.2)
  - The content above the fold "serves as a gatekeeper". (3.1)
- **Empty states.** NN/g, "Empty state interface design" (https://www.nngroup.com/articles/empty-state-interface-design/): an empty state should give system status, a learning cue in context, and a direct path to the key task. "Totally empty states cause confusion."
- **Empty or preselected.** Default-value guidance (LinkedIn Learning "UX for Web Forms: Default values", https://www.lynda.com/Adobe-XD-tutorials/Default-values/2813267/2280105-4.html; UX Planet "The power of defaults", https://uxplanet.org/the-power-of-defaults-992d50b73968):
  - Preselect only when a large share of users (one source says about 95%) would choose that value.
  - "Smart" defaults based on known information about the user are the exception.
  - No instrument has anything near that share, so **the empty default is right**. The one acceptable smart default later is "the instrument you last chose" (recommendation R6).
- **Reference finders.** The finders that teachers know are app-style: Fingering & Tuning Charts and Musician's NOTEbook on iOS pick the instrument first, then a note on a staff or grid.
  - The open web has no good select-instrument-then-note fingering site; Manchester Museum's recorder chart is click-a-note on one instrument.
  - That gap is the opportunity. The model to copy is the app pattern: a picture-led instrument choice, then a pitch grid.
  - Sources: https://apps.apple.com/us/app/id1490174488, https://apps.apple.com/us/app/id1523098465, https://live.museum.manchester.ac.uk/library/instrument-fingering-charts.html
- **Mobile navigation.** NN/g, "Hamburger menus" and "Find navigation on mobile" (2016, 179 participants):
  - Sources: https://www.nngroup.com/articles/hamburger-menus/, https://www.nngroup.com/articles/find-navigation-mobile-even-hamburger/
  - Combo navigation (some links visible plus a menu) was used 86% of the time, against 57% for fully hidden navigation.
  - The menu should be visually salient, distinct from the logo, and labelled with high-contrast text.
  - Support the hidden menu with in-page links.
  - **The built header matches this:** a visible "Fingerings" link plus a bordered "Menu" button with a label.
- **Navigation surface.**
  - NN/g's bottom-sheet article (https://www.nngroup.com/articles/bottom-sheet/) treats sheets as surfaces for content and actions next to the main page. An expanded sheet looks like a page, so Back must dismiss it.
  - Baymard (https://baymard.com/mcommerce-usability/benchmark/mobile-page-types/navigation-menu) says mobile menus must depart from the desktop mega menu and let users reach broad parent pages.
  - So a full-height panel with grouped headings and parent links ("All charts") is the right choice over a sheet for 21 links.
  - GOV.UK Service navigation (https://design-system.service.gov.uk/components/service-navigation) uses a "Menu" text toggle and shows all links without JS. The DWP variant adds that without JS the full navigation should always be visible. Arpelio's JS-off fallback is the footer plus `/fingerings`, which is acceptable.

## The 5-second test (strategy)
- **Laptop, 1280** (`local-home_1280_fold.png`): the h1 says fingering charts, and seven instrument pills sit in a box. Before the trust line, the eye lands on the solid blue **See all fingering charts**, the only saturated object on the screen.
  - The path to a specific note is readable ("Pick an instrument, then a note") but **told, not shown**. Nothing above the fold is a fingering.
  - The picker box is pale grey on white with a 14 px "1. Instrument" label and a muted "2. Note: choose an instrument…" line. It reads as a settings form.
- **Phone, 375** (`local-home_375_fold.png`): better. The pills are big and centred in the screen, and the h1 is clear. The full-width blue button still sits right under the picker and wins the eye. There is no diagram on the first screen.
- **Before choosing:** obviously actionable, yes (pills look tappable). Inviting, no: it is an empty box with a grey sentence where the answer will appear.
- **After choosing** (`local-home_1280_pick-flute_fold.png`, `local-home_375_pick-french-horn_picker.png`): excellent. The octave-aligned grid is clear, fast and calm, and C to B per row reads like a keyboard. This is the best finder on the open web for this job. The problem is only the moment before the choice.

## Findings

### High (blocks the push)

**H1. The hero reads as a form; the primary button competes with the picker.** (Home, every width.)
- Evidence: `local-home_1280_fold.png`, `local-home_375_fold.png`, `local-home_768_fold.png`.
- Principles: 2 (make one task most prominent), NN/g 4.2, and principle 14 (empty states give a learning cue).
- Problems:
  1. A filled `bg-accent` "See all fingering charts" sits directly under the picker. It is the strongest object above the fold and sends people away from the finder to a list.
  2. "Print a worksheet" appears twice in the first viewport at ≥lg (header and hero).
  3. The picker's labels are form-style: "1. Instrument" in `text-sm font-semibold`, and the empty step in `text-sm text-muted`.
  4. At 768 "Tuba" wraps alone onto a second row (`local-home_768_fold.png`). It looks unfinished.
  5. The h1 breaks "flute / and brass" at 1024 to 1440, and the trust line leaves "account." alone on a line.
- Fix (`src/app/page.js`, `src/components/NotePicker.js`):
  - **Hero buttons:** delete the two-button row from the hero. Replace it with one line under the picker:
    `<p class="mt-4 text-sm text-body">Or <Link href="/instruments" class="{link}">see all fingering charts</Link></p>`
    - "Print a worksheet" stays in the header (lg), in the phone menu, in "Print it for class" and in the closing CTA.
    - Acceptance 1.7.8 changes from "one bg-accent button" to **"no bg-accent button in the first viewport; the picker is the call to action."**
  - **Picker frame:** `note-picker mx-auto max-w-3xl rounded-card border border-accent-border bg-white p-4 sm:p-6 shadow-md text-left`. This replaces `border-line … p-4 sm:p-5`, which made it look like a form panel.
  - **Legend:** `text-base font-bold text-ink`, copy **Choose your instrument**. Drop the "1." and "2." numbering: the two zones already make the order clear.
  - **Empty line:** `text-sm text-body` with copy **Then tap a note to see its fingering diagram.**
  - **Panel heading:** **Choose a {flute} note** `<span class="font-normal text-muted">· 38 notes, low to high</span>` (keep the h2).
  - **Chip row:** `mt-3 flex flex-wrap gap-2 sm:justify-center`. Chip padding `px-4 sm:px-3.5 md:px-4` with gap `gap-2 sm:gap-1.5 md:gap-2`, so all 7 fit on one line at 768 (measured total 696 px against 664 available; the change brings it to about 656).
  - **h1:** add `text-balance`. **Trust line:** add `text-pretty`.
- Acceptance:
  - At 375, 768 and 1280 the picker is the most salient object below the h1, with no filled button.
  - The 7 chips are on one line from 768.
  - The h1 has no one-word last line.

### Medium (follow in the next round; M1 strongly recommended in this one if it fits)

**M1. The empty picker shows no fingering.** (Home, all widths.)
- Principle 2 says "the hero shows real diagrams". Principle 14 and NN/g ask for a learning cue.
- Fix: in the empty state, replace the sentence with a static example link, so the empty zone shows what the answer looks like.
  - Copy: **Then tap a note to see its fingering, like this one:**
  - The example is a `flex items-center gap-3 rounded-lg border border-line px-3 min-h-11` link to `/instruments/flute/b-flat-4`, containing:
    - the flute B♭4 diagram (`h-8 w-auto`, `aria-hidden`)
    - `font-mono text-sm` "T 1--|1-- Eb"
    - text `text-sm font-semibold text-ink` "Flute B♭4"
  - The example is hidden with the empty line (`:has(input:checked)`).

**M2. `/fingerings` shows the same seven instruments twice in a row, in two styles.**
- Evidence: `fingerings_1280_fold.png`, `fingerings_375_fold.png`. Radio pills in the picker, then jump-link pills 70 px below. It is unclear which to tap.
- Fix: delete the jump-link row. The picker covers "which instrument", and each list section keeps its `id`, so links into `#flute` still work.
- If the owner wants a jump list for the long page, put it after the h2 "Every note, by instrument" as a text line: `text-sm text-body`, "Jump to:" plus inline links.

**M3. Flute diagrams on phone scale sheets shrank from 123 to 95 px.**
- Evidence: `z-scale-flute_375.png`. Production measures 123 px, v46 measures 95 px (`f3.mjs` output). The cause is the new shorthand column ("T 123 G#|--- Eb").
- The keys are now too small to read. The shorthand helps, but the diagram is the product (principle 23).
- Fix: in the scale-sheet row, below sm and for the wide families (flute, trombone), stack the row:
  - `grid grid-cols-[auto_1fr] gap-x-3` holding name, shorthand and staff
  - diagram on its own line: `col-span-2 mt-2 w-full max-w-[300px] mx-auto`
- Acceptance: the flute diagram is at least 240 px wide at 375. Valves are unchanged. The PDF stays at 1 page.

**M4. Home instrument cards on phones are 7 × about 380 px tall** (`local-home_375_full.jpg`, about 2680 px).
- Fix: below sm, use the `/instruments` compact row (tile `size-16`, name, "38 notes · treble clef") and keep the two sample diagrams from sm up.
- Saves about 1800 px. The print-for-class section then starts on the 3rd screen, not the 6th.

**M5. Instrument names are inconsistent across the new components.**
- Chips and menus say "Trumpet", "French horn" and "Tuba".
- Home cards, `/instruments`, the scale index, the scale-sheet pills ("French Horn (F♯ major)") and the builder say "B♭ Trumpet", "French Horn" and "BB♭ Tuba".
- Fix: sentence case everywhere ("French horn"). Use the short name in navigation and finders, and the long name ("B♭ trumpet", "BB♭ tuba") on cards and h1s. This is the engineer's weak spot 5 and old L8.

### Low
- **L1. Footer misalignment and wrap at 1280.**
  - Evidence: `instruments_1280_full.jpg`, `local-home_1280_full.jpg`.
  - Footer content starts at x=60 while the header and page start at x=92. Adding "Find a note" pushed "Contact" onto its own row.
  - Fix: footer inner `mx-auto max-w-[1160px] px-4 sm:px-6 md:px-8`; links `flex flex-wrap gap-x-6 gap-y-2`. Alternatively, group the links into 3 columns: Fingerings (Fingering charts, Find a note, Scale sheets, First five notes) / Worksheets (Worksheet builder, Score import, Sight-reading, Rhythm reading) / Help (FAQ, Contact, Privacy).
- **L2. Phone menu: "All charts" and "Find a note" sit 44 px left of the instrument names above them** (`phmenu_375_top.png`).
  - Fix: give these rows the same leading `<span class="size-8 shrink-0" aria-hidden="true"></span>`.
  - Also add `border-t border-line` to `#nav-mobile`. When the panel scrolls, "Scales" butts against the header with no rule (`phmenu_414_mid.png`).
- **L3. Home prints 4 pages with buttons and "Open the chart" links** (`pdf\print-home.jpg`). The intro still says "Pick an instrument" with the picker hidden.
  - Nobody needs this page on paper, so the fix is cheap:
    - `print:hidden` on the hero sub-line, the trust link, the "Open…" links and the closing CTA section.
    - Or add a print-only line: "Fingering charts for 7 instruments at arpelio.com/instruments."
  - `/fingerings` prints all lists sensibly (3 pages, `pdf\print-fingerings.jpg`). Its "Pick an instrument, then a note" intro also needs `print:hidden`.
- **L4. "Print a worksheet" in the header stays a link on `/builder`** (`hdr-builder_1280.png`). Fix: give it `aria-current="page"` and `pointer-events-none opacity-60`, or hide it on `/builder`.
- **L5. `/instruments` at 1280: the horn tags wrap to two rows**, so its card is taller than the others in its row (`instruments_1280_full.jpg`). Fix: shorten "Band / Orchestra" to "Band, orchestra" and "F transposition" to "In F". Or drop the Band tags from cards entirely; they add no information.
- **L6. The chart-page phone back link sits 8 px lower than on note and scale pages** (`hdr-montage_375.png`: chart y≈125, others y≈117). Fix: same `pt-6` on the chart page wrapper as the note page.
- **L7. Weak spot: "Quiz: identify the note" wraps in the 5-card row at 1280.** The card heights are equal and "Open →" aligns, so this is acceptable. If wanted: `lg:grid-cols-5` → `lg:grid-cols-3 xl:grid-cols-5`.
- **L8. Weak spot: picker note chips are 37 × 44 at 320** (`local-home_320_pick-trombone_picker.png`). They pass WCAG 2.5.8 (24 px), and every label fits, including "D♭3" and "F♯2". **No change.**
- **L9. Title Case h1s carried over:** "Flute Fingering Chart – All Notes, 3 Octaves", "Worksheet Builder", "Score Import: Add Fingerings to Your Sheet Music", "Sight-Reading Builder", "Contact Us", "FAQ & Help". Old L3/M11.

## Status of N2-N6 and the engineer's weak spots
| Item | Status | Evidence |
|---|---|---|
| N2 phone breadcrumbs | **Fixed.** "← Flute fingering chart", "← Flute scales" and "← Fingering charts" are single 44 px links. | `hdr-montage_320.png`, `note-flute-bb4_375_fold.png` |
| N3 "Same fingering" line break | Not in this round; not re-checked | |
| N4 opened-card heading / "Alternate positions" | **Not fixed.** Trombone still says "Alternate fingerings". | `chart-trombone-open_375_fold.png` |
| N5 cards without alternates toggle | **Fixed.** Only cards with alternates are buttons; a click on E4 does nothing. | `z-chart-noalt-click_1280.png`, `zoom.json` |
| N6 widowed last words | **Not fixed** ("key." alone on E4 and B3) | `z-chart-noalt-click_1280.png` |
| N1 ragged card bottoms (v45) | **Fixed.** "More about" links align in every row. | same |
| M1 chart header buttons at 768 | **Fixed.** One line, equal height. | `chart-flute_768_fold.png` |
| Weak spot: chips at 320 | Acceptable (L8) | |
| Weak spot: quiz title wrap | Acceptable (L7) | |
| Weak spot: flute scale diagrams | **Worse than reported:** 95 px, against 123 in production (M3) | `z-scale-flute_375.png` |
| Weak spot: breadcrumb-to-h1 on /fingerings | Fine. It matches note pages (about 55 px at 1280, 43 px at 375). | `fingerings_1280_fold.png` |
| Weak spot: "French Horn" | Still present (M5) | |

**Engineer's deviations: all accepted.**
- h2 panel headings: correct, because they sit under the h1 and before the section h2s.
- Solid white header: cleaner than blur, and no contrast risk.
- Static SVG art in the phone menu: reads well at `size-8`.
- "Fingerings" link hidden at 320: Logo + Menu fits cleanly with no overlap, and old pre-existing finding 1 is resolved.
- Shorter `/fingerings` title: fine.

## Checked and working (do not touch)
- **Picker:** works identically with JavaScript off (`local-home-nojs_*`).
- **Picker grid and keyboard:**
  - Tab → Recorder; → selects Flute; Tab reaches B3 with a 2 px accent outline (`focus_picker_note_1280.png`).
  - Chips show the outline on the label (`focus_1280_07.png`).
  - Note chips are 44 px tall at every width, and partial octaves line up by pitch class.
- **Header:**
  - 65 px on every page and width, and no wrap.
  - The active group is accent: Fingering charts on chart, note and /fingerings pages; Scales on scales; Worksheets on builder.
  - The skip link comes first.
  - Every control has a visible 2 px ring (`focus_375_04.png`).
- **Desktop disclosure menus** (`menu0_1280_note.png`, `menu1_1280_note.png`):
  - Aligned and grouped, with note counts. The current instrument is highlighted.
  - Escape returns focus to the trigger. Tabbing past the last link closes the panel.
- **Phone menu:**
  - Full-height panel, grouped and labelled. Every row is 44 px or taller.
  - Page scroll is locked and `#main` is inert; Escape closes it and returns focus to "Menu" (`nav.json`).
  - Visible "Fingerings" link beside the bordered "Menu" button from 360 up (NN/g combo navigation).
- **`/instruments`:** compact phone rows, 1588 px at 375 (production 3093) (`instruments_375_full.jpg`).
- **FAQ `#accuracy`:** lands below the sticky header with the corrected wording (`faq-accuracy_375.png`).
- **Print:** the header, the phone menu and the footer do not print on any page. Note page 1 page; scale sheets 1 page; flute chart 3 pages; trombone chart 2 pages.
- **Other pages:** no regressions from the new header on builder, import (empty and loaded), sight-reading, rhythm, first-five, scales, FAQ, contact, privacy or 404 (`other-{a,b,c}_375.png`, `metrics.json` overflow 0).

## Before and after: home vs production
- **Production** (`prod-home_1280_fold.png`, `prod-home_375_fold.png`):
  - It leads with "Fingering charts and quiz worksheets, ready to print", an eyebrow pill, three paragraphs and three competing buttons ("Build a worksheet" is primary).
  - The first fingering is about 3,000 px down on a phone, and the page is 7,043 px long at 375.
- **v46:**
  - The h1 says the purpose. The finder is in the first screen on every width.
  - The instruments h2 is at y=861 at 375 (spec ≤1218), and the page is 5,535 px.
  - Rhythm, sight-reading and the value-prop trio are gone from home.
- **Clearly better on purpose and on the path to a note.** It falls short of excellent only in the pre-choice moment (H1, M1) and in phone length (M4).

## Consistency audit of the new components
- **Tokens:** the picker, menus, `/fingerings` lists and `/instruments` rows use `line`, `control`, `accent`, `accent-light`, `ink`, `body` and `muted`. I saw no raw greys outside the menu hover `#f8f9fb`, which is the documented surface.
- **Type:**
  - Picker legend and panel heading at 14 px, below the H3 scale (16 px). H1 raises the legend to 16 px.
  - Note chips at 14 px semibold match related links.
  - Menu descriptions use `text-xs muted`, which is allowed for captions.
- **Pills:** the instrument chips follow the filter-pill spec (`min-h-11`, ring when selected). The `/fingerings` jump links use the related-link style; that style is correct, but they duplicate the chips (M2).
- **Cards:**
  - Home instrument card titles are `text-sm font-bold`. `/instruments` uses `text-xl`, and the `/scales` index uses `text-base`. Three sizes for the same object; standardise on `text-base font-bold` (H3).
  - Home card sample diagrams float at different heights (the trumpet and horn pairs sit lower than the flute pair). Pin samples to the top with `items-start`, per principle 29.
- **Buttons:** there are three button sizes in the header/hero area: 44 px header secondary, 44 px hero, and 48 px production. v46 is consistent at `min-h-11`.
- **Spacing:** sections `mt-12 md:mt-16`, page padding and breadcrumb → h1 are consistent. The exceptions are the chart-page back link (L6) and the footer container (L1).

## Next round: to make the home page excellent (ranked)
1. **Picture-led instrument choice.** Replace the text chips with instrument tiles, using the menu's `InstrumentTile` art.
   - Layout: `grid grid-cols-4 sm:grid-cols-7 gap-2`. Each tile is `flex flex-col items-center justify-center gap-1 rounded-xl border border-control min-h-[76px] p-2` with art `h-7 w-auto` and name `text-xs sm:text-sm font-semibold`. The checked state is unchanged.
   - Two rows at 375 (4 + 3, centred) and one row from 640.
   - This is the app pattern teachers know. It makes the hero recognisably about instruments, not a form.
2. **A real fingering in the empty state** (M1). If not done this round, it is the single change that makes the hero "show, not tell".
3. **Keyboard reading of the note grid:** accidental chips `bg-[#f8f9fb]`; naturals white; the C of each octave `font-bold`. Scanning for "B♭4" gets faster.
4. **Compact phone instrument rows on home** (M4).
5. **Hero band:** a `bg-[#f8f9fb]` band from the header to below the picker (`pb-10`), with the picker card white and `shadow-md`. The finder then sits on a stage. No gradients or illustrations.
6. **Remember the last instrument** (smart default; progressive enhancement). Store it in `localStorage` on change, and pre-check it on return with a "Last used" caption. The server HTML stays empty and neutral.
7. **`/fingerings`:** drop the duplicate jump row (M2). Consider showing every list in a 12-column grid from md with the instrument name in a sticky left column; it is a reference page.

## Proposed principle additions
30. **A finder's empty state shows one real answer.**
    - Before a choice is made, the empty zone shows a worked example (one note, its diagram, its shorthand) as a link, not a grey instruction.
    - Sources: NN/g empty states (status, learning cue, direct path); NN/g homepage 3.2 (show real samples).
    - For Arpelio: home and `/fingerings` pickers.
31. **No preselection unless one option dominates; the only acceptable default is the user's own last choice.**
    - Sources: default-value guidance (preselect only when about 95% would choose it; smart defaults from known user data).
    - For Arpelio: the picker opens empty and may restore the last instrument from `localStorage`.
32. **The finder is the call to action; nothing filled competes with it in the first viewport.**
    - Source: NN/g homepage 4.2 ("if everything is emphasized, nothing stands out").
    - For Arpelio: home and hub heroes carry no `bg-accent` button. Secondary routes are text links under the finder.
33. **Phone navigation is combo navigation:** one visible key link beside a labelled, bordered Menu button. The menu is a full-height grouped panel, not a sheet.
    - Sources: NN/g hamburger study (86% vs 57% use); NN/g bottom sheets; GOV.UK Service navigation "Menu" toggle.
    - For Arpelio: the header as built; "Fingerings" is the key link.
34. **One name per instrument per context:** short name in navigation and finders ("Trumpet"); full name on cards, h1s and print ("B♭ trumpet"). Always sentence case.
