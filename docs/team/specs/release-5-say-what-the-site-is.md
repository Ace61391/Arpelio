# Release 5 spec: say what the site is

Product Designer, 2026-12-08. Pillar 1 (Reference), test 3 (easier to find).
- Read with `docs/team/STRATEGY.md` and `docs/team/DESIGN-PRINCIPLES.md`. Every class here uses their tokens and scales (`ink`, `body`, `muted`, `line`, `control`, `accent`) and nothing else.
- v44 screenshots are in `scratchpad\design3\*_fold.png`.
- On v44 the home h2 "Every note for every instrument" sits at y = 3268 of 7083 at 375, and y = 1729 of 3392 at 1280.

## Research used
- **Finders over real links.** MBTA schedules (https://www.mbta.com/schedules) lists every mode, then every route, as plain links on one page: one tap, no script. unitconverters.net (https://www.unitconverters.net/) runs its category step through a `javascript:` pop-up and keeps the converters as plain links further down. Copy MBTA, not that. NN/g (https://www.nngroup.com/articles/mega-menus-work-well/): every dropdown needs a plain HTML page listing the same options. Here that page is `/fingerings`.
- **Browse, not search.** The domain is finite (7 instruments × 27–43 notes), so a two-step picker beats a search box (https://www.nngroup.com/articles/search-visible-and-simple/, principle 12).
- **Picker semantics.** Native radios (https://www.w3.org/WAI/ARIA/apg/patterns/radio/) are one Tab stop, and the arrow keys change the selection, so the next Tab goes into the notes. The panel switch is CSS `:has()`, Baseline since 2023-12-19 (https://developer.mozilla.org/docs/Web/CSS/:has), so it works with JS off.
- **Navigation.** APG disclosure navigation (https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/): buttons with `aria-expanded`/`aria-controls` show lists of links. Escape closes and returns focus. Focus leaving the panel closes it. `aria-current="page"` marks the current link; Never use `role="menu"` or `menubar` (https://adrianroselli.com/2017/10/dont-use-aria-menu-roles-for-site-nav.html, https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/Menu_role); Hidden navigation is found less often, and its icon needs a text label (https://www.nngroup.com/articles/find-navigation-mobile-even-hamburger/, https://www.nngroup.com/articles/hamburger-menu-icon-recognizability/). So the button says "Menu".
- **Images.** Google indexes `<img src>` only, never CSS images. Alt text is the key attribute. `og:image` and schema `image` influence the preview. Avoid text-heavy images (https://developers.google.com/search/docs/appearance/google-images); Next 14 `opengraph-image.js` builds statically, with the alt from an export or from `generateImageMetadata` and fonts passed as ArrayBuffer (https://nextjs.org/docs/14/app/api-reference/file-conventions/metadata/opengraph-image); Next 14's `@vercel/og` takes ttf/otf/woff (no woff2), lays out with flexbox only, and has a 500 KB limit on edge (https://vercel.com/docs/og-image-generation); Satori renders `<img>` data URIs but ignores `<style>` (https://github.com/vercel/satori).

## 1. Home page (`src/app/page.js`)
**Metadata**
- Title (absolute): `Fingering Charts for Recorder, Flute and Brass | Arpelio`.
- `HOME_DESCRIPTION` in `src/data/site.js`: `Free fingering charts for recorder, flute, trumpet, horn, trombone, euphonium and tuba: a page per note, printable quizzes, and fingerings under your music.`
- JSON-LD unchanged, with no ratings.
- **Do not build** "Every fingering for every band instrument" into the h1, title or description while clarinet and saxophone are missing: it overclaims. Use it when they ship.

**Section order.** Sections are `mt-12 md:mt-16`, inner `mx-auto max-w-[1160px] px-4 sm:px-6 md:px-8`:
1. Hero with picker
2. Trust line
3. Instruments
4. Print it for class
5. Fingerings under your own music
6. Closing CTA

Delete the value-prop trio, the "Three worksheets" section and the clarinet/saxophone line. Rhythm reading and sight-reading do not appear on home.

### 1.1 Hero (`<section class="pt-6 md:pt-12 text-center">`)
1. **h1** `text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-ink max-w-3xl mx-auto`: **Fingering charts for recorder, flute and brass**
2. **Sub-line** `mt-4 text-base sm:text-lg leading-relaxed text-body max-w-prose mx-auto`: **Pick an instrument, then a note, to see its fingering. Print charts and quizzes for class, or add fingerings under your own music.**
3. **`<NotePicker />`** `mt-6` (1.2).
4. **Buttons** `mt-6 flex flex-col sm:flex-row gap-3 justify-center max-w-sm sm:max-w-none mx-auto`. Both use the button base classes plus `w-full sm:w-auto`: primary **See all fingering charts** → `/instruments`; secondary **Print a worksheet** → `/builder`

There is no eyebrow pill: "Free, no account" moves to the trust line, which keeps the picker above the fold. **Do not build** a "Find a fingering" button that scrolls to the picker; the picker is right above it.

### 1.2 `NotePicker` (new server component `src/components/NotePicker.js`; zero client JS; everything in the server HTML)
```
<div class="note-picker mx-auto max-w-3xl rounded-card border border-line bg-white p-4 sm:p-5 text-left print:hidden">
  <style>{rules below}</style>
  <fieldset><legend class="text-sm font-semibold text-ink">1. Instrument</legend>
    <div class="mt-3 flex flex-wrap gap-2">  (×7, VISIBLE_INSTRUMENTS order)
      <label class="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-control bg-white px-4 text-sm font-semibold text-ink hover:border-accent has-[:checked]:border-accent has-[:checked]:bg-accent-light has-[:checked]:text-accent has-[:checked]:ring-1 has-[:checked]:ring-accent has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent">
        <input type="radio" name="np-instrument" value="flute" class="sr-only"> Flute</label>
  </div></fieldset>
  <div class="mt-5 border-t border-line pt-4">
    <p data-np-empty class="text-sm text-muted">2. Note: choose an instrument to see its notes.</p>
    (×7) <section data-np="flute" aria-labelledby="np-h-flute">…</section>
</div></div>
.note-picker [data-np]{display:none}
.note-picker:has(input[value="flute"]:checked) [data-np="flute"]{display:block}   (one per VISIBLE instrument)
.note-picker:has(input:checked) [data-np-empty]{display:none}
```
**Chip labels** (a map in the component): Recorder, Flute, Trumpet, French horn, Trombone, Euphonium, Tuba.

**Panel contents, in order:**
1. `<h3 id="np-h-flute" class="text-sm font-semibold text-ink">2. Flute note <span class="font-normal text-muted">· 38 notes, low to high</span></h3>`
2. Trumpet and horn only: `mt-1 text-sm text-muted` **Notes are written pitch, as in your part.**
3. `<NoteGrid>` at `mt-3`
4. A related link at `mt-4`: **See the whole chart**`<span class="sr-only"> for flute</span>` → `/instruments/flute`

**`NoteGrid`** (shared with `/fingerings`)
- Markup: `<ul aria-label="Flute notes" class="grid grid-cols-6 md:grid-cols-12 gap-1.5">`, in chart order, lowest note first.
- Placement: each `<li>` gets a fixed column by pitch class (`pc = midi % 12`): `col-start-{(pc%6)+1} md:col-start-{pc+1}`. Write the 18 class names as literals so Tailwind sees them; from md up, a row is one octave, C to B; below md, an octave takes two rows: C–F, then F♯–B; notes keep their column, so partial octaves (flute B3, horn B2, tuba E1–B1) line up with full ones.
- Link: `<a class="flex min-h-11 items-center justify-center whitespace-nowrap rounded-lg border border-line bg-white px-1 text-sm font-semibold text-ink hover:border-accent hover:text-accent"><span aria-hidden="true">B♭4</span><span class="sr-only">B flat 4</span></a>`; href from `canonicalNoteSlug`; label from `primaryWritten`; spoken words as in `spokenNote`; spelling: B♭, E♭, A♭ and F♯ everywhere. C♯ on recorder, flute, trumpet and horn; D♭ on trombone, euphonium and tuba.
- At 375: 6 columns of about 48 × 44 px. The horn (43 notes) takes 8 rows, about 400 px.

**States**
- **Default:** nothing is selected, so the hero stays short and no instrument is favoured. Only the empty line shows.
- **Chosen:** that instrument's panel shows, with no animation.
- **JS off:** identical.
- **No `:has()` support:** the empty line stays. The "See all fingering charts" button and `/fingerings` are the fallback.
- **Loading, error:** none (static HTML).

**Keyboard and screen reader**
- Tab enters the radio group; the arrow keys change the instrument; the next Tab reaches the first note.
- Hidden panels are `display:none`: out of the tab order and the accessibility tree.
- Announced: "1. Instrument, group" → "Flute, radio button, 2 of 7" → "2. Flute note, heading" → "Flute notes, list, 38 items" → "B flat 4, link".

**Crawlers:** all 239 note links and the 7 chart links are in the HTML of `/` and of `/fingerings`.

### 1.3 Trust line, under the hero
`<p class="mt-8 text-sm text-body text-center max-w-prose mx-auto">`: **Every primary fingering is checked against independent references: published fingering charts and, for brass, the harmonic series. Free, no account.** `<Link href="/faq#accuracy">` (link style) **How fingerings are checked**. Add `id="accuracy" class="scroll-mt-20"` to the FAQ item "Are the fingerings accurate?".

**Flag.** The FAQ answer, its JSON-LD and the v44 home card say "at least two independent published charts". `docs/fingering-verification.md` does not support that:
- Horn and tuba primaries rest on one published chart (NOTEbook) plus the harmonic series.
- Horn C♯6–F6 rest on the harmonic series only ("Still open" 1 in `fingering-sources.md`).

The line above is true. Correct the FAQ to match it in this release.

### 1.4 Instruments
- h2: **Fingering charts for 7 instruments** (count derived).
- Intro `mt-2 text-base text-body max-w-prose`: **Each chart shows every note in the instrument's range with a diagram, the fingering in words and any alternates.**
- Grid `mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4`. Keep `InstrumentCard`, with: card `bg-white border border-line rounded-card p-4 sm:p-5 hover:border-[#c9ced8] hover:shadow-sm` (no translate); sample labels `text-sm font-bold text-ink`; notation `text-xs font-mono text-muted`; link `text-sm font-semibold text-accent` **Open the chart**, plus sr-only " for {name}"; euphonium and tuba samples B♭ (open) and C (1-3)
- Under the grid, `mt-4`, a related link: **Find a note on any instrument** → `/fingerings`.

### 1.5 Print it for class
- h2: **Print it for class**
- Intro: **Pick the notes you are teaching, print, and hand it out. The quizzes come with an answer key.**
- Grid `mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4`.
- Card: a `<Link>` with the interactive card classes and `flex flex-col`. Inside: the h3 (H3 class), the description (`mt-1 text-sm text-body flex-1`), then `mt-3 text-sm font-semibold text-accent` **Open →** (arrow `aria-hidden`).
- No icons: only three of the five cards have one.

| Title | Description | Link |
|---|---|---|
| Reference chart | The notes you choose, each with its diagram and staff position. | `/builder?mode=reference` |
| Quiz: identify the note | Students see a fingering and write the note name. | `/builder?mode=identify` |
| Quiz: fill the chart | Students see a note and fill in the blank diagram. | `/builder?mode=fill` |
| Scale sheets | Twelve concert scales with a fingering under every note. | `/scales` |
| First five notes | Concert B♭ to F for brass and flute. | `/first-five-notes` |

### 1.6 Fingerings under your own music, and closing CTA
**Import card** `rounded-card border border-accent-border bg-white p-4 sm:p-6 md:flex md:items-center md:gap-6`:
- h2: **Fingerings under your own music**
- Body `mt-2 text-base text-body max-w-prose`: **Open a MusicXML file from {NOTATION_PROGRAMS} and print the part, transposed, with a fingering under every note. The whole-band pack makes a flute, trumpet, horn, trombone, euphonium and tuba part from one melody.**
- Caption `mt-2 text-sm text-muted`: **MusicXML only. The file is read in your browser, not uploaded.**
- Secondary button **Open score import** → `/import`.

**Closing CTA** `text-center pb-16`:
- h2: **Find the fingering, then print it**
- Primary **Find a note** → `/fingerings`
- Secondary **Print a worksheet** → `/builder`

### 1.7 Acceptance
1. At 375×812 the h1, sub-line and all 7 chips are visible without scrolling.
2. With JS disabled, Flute → B♭4 reaches `/instruments/flute/b-flat-4`.
3. The server HTML has 239 distinct note hrefs, each 200 with no redirect, and none for clarinet or saxophone.
4. Tab, Right arrow, Tab focuses flute B3, with a 2 px accent outline.
5. Trombone shows D♭3 and trumpet shows C♯4. No A♯, D♯ or G♯ chip appears.
6. With nothing chosen, the instruments h2 is at y ≤ 1218 at 375.
7. None of "rhythm", "clarinet", "saxophone", "beginner", "easy" or "hard" appears on `/`.
8. The first viewport has one `bg-accent` button.

## 2. `/fingerings` hub (new static server component `src/app/fingerings/page.js`)
**Metadata**
- Title: `Fingerings for Every Note – Recorder, Flute and Brass` (the layout appends " | Arpelio").
- Description: `Find the fingering for any note on recorder, flute, trumpet, French horn, trombone, euphonium or tuba. Pick the instrument, then the note: 239 notes.` (count derived).
- Canonical `${SITE_URL}/fingerings`; Open Graph `website` with `/og-image.png`; a sitemap entry with `LASTMOD.indexes`.
- JSON-LD: `BreadcrumbList`, plus a `CollectionPage` whose `mainEntity` is an `ItemList` of the 7 chart URLs. No ratings, no `HowTo`.

**Order**
1. Breadcrumb `Home / Find a note`.
2. h1 `mt-4` **Find the fingering for any note**.
3. Intro `mt-4 text-base text-body max-w-prose`: **Pick an instrument, then a note. Each note has its own page with the diagram, the fingering in words and any alternates.**
4. `<NotePicker />` `mt-6`, left-aligned.
5. `mt-4 text-sm text-body`: **Want the whole range on one page?** + link **See all fingering charts** → `/instruments`.
6. Jump links `mt-8 flex flex-wrap gap-2 print:hidden`: 7 related links, `#recorder` … `#bb-tuba`.
7. h2 `mt-8` **Every note, by instrument**.
8. Per instrument, `<section id="{id}" class="mt-8 scroll-mt-20">`: h3 `text-base font-bold`: a link to `{chartName}` + `<span class="text-sm font-normal text-muted">· 38 notes</span>`; the written-pitch caption (trumpet and horn); `<NoteGrid>`, always visible

The lists print; nothing else needs a print rule.

**Keep `/instruments` live.**
- It answers "which chart"; `/fingerings` answers "which note". Each links to the other.
- No redirect: decide with Search Console data. Redirecting is the owner's call.
- Footer: add **Find a note** after "Fingering charts".

**Acceptance** 200. Every note href appears at least twice, plus the 7 chart hrefs. No overflow at 375. Lighthouse accessibility shows no failures. The page is listed in `sitemap.xml`.

## 3. Header and navigation (`src/components/Nav.js`, every page)
**Frame**
- `<header class="sticky top-0 z-50 border-b border-line bg-white/95 backdrop-blur-sm print:hidden">` > `<div class="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6 md:px-8">`.
- Logo: `<Link href="/" class="flex min-h-11 items-center gap-2">` (32 px mark + "Arpelio" `text-xl font-extrabold tracking-tight text-ink`).
- Then `<nav aria-label="Main">`. The skip link stays first in `body`.

**Desktop, md and up: APG disclosure navigation.** `<ul class="hidden md:flex items-center gap-5 lg:gap-7">`, four items:
1. **Fingering charts** `<li class="relative">`; Button: `<button type="button" aria-expanded aria-controls="nav-charts" class="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-body hover:text-accent aria-expanded:text-accent">`, with a `size-4` chevron (`aria-hidden`) that rotates 180° when open; Panel: `id="nav-charts"` `hidden`/`block` `absolute left-0 top-full mt-1 w-72 rounded-card border border-line bg-white p-1.5 shadow-lg`; Two `<ul>`s split by `my-1.5 border-t border-[#eef0f4]`: The 7 instruments: `<a class="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-ink hover:bg-[#f8f9fb] [&[aria-current]]:bg-accent-light [&[aria-current]]:text-accent">{name}<span class="ml-auto text-xs font-normal text-muted">{n} notes</span></a>`; **All charts** → `/instruments`; **Find a note** → `/fingerings`.
2. **Scales** → `/scales`: a link, `inline-flex min-h-11 items-center text-sm font-semibold text-body hover:text-accent [&[aria-current]]:text-accent`.
3. **Worksheets**: same pattern, `id="nav-worksheets"`, panel `right-0 w-80`; Rows: `block min-h-11 rounded-lg px-3 py-2`, title `text-sm font-semibold text-ink` + description `text-xs text-muted`; In order: Reference chart (Pick notes, print a study guide); Quiz: identify the note (Diagram shown, students name the note); Quiz: fill the chart (Note shown, students fill a blank diagram); First five notes (Concert B♭ to F for brass and flute); *divider*; Score import (Fingerings under every note of your MusicXML music); Sight-reading builder `Beta`; **Rhythm reading `Beta`**, last; "Scale sheets" leaves this menu: Scales is top-level, and each option appears once (NN/g); `Beta` uses the Tag style instead of the 10 px badge.
4. `<li class="hidden lg:block">` secondary **Print a worksheet** → `/builder`. It is hidden from md to lg because it cannot fit at 768 at the standard size; Worksheets covers it there.

**Behaviour.** Click, Enter or Space toggles a panel; only one is open at a time. These close it:
- Escape (focus returns to the trigger)
- mousedown outside the `<li>`
- `focusout` leaving the `<li>`
- route change

There is no hover-open. Closed panels are `hidden` but always rendered, so their links stay in the server HTML.

**Active state**
- A trigger is `text-accent` when the page is in its group. Charts: `/instruments`, `/fingerings`. Worksheets: `/builder`, `/import`, `/sight-reading`, `/rhythm-reading`, `/first-five-notes`.
- `aria-current="page"` on an exact match. An instrument link gets `aria-current="true"` on its chart and its note pages.

**Mobile, below md**
- Button: `<button type="button" class="md:hidden inline-flex min-h-11 items-center gap-2 rounded-lg border border-control px-3 text-sm font-semibold text-ink" aria-expanded aria-controls="nav-mobile">` with a `size-5` icon (`aria-hidden`) and the word **Menu**. When open: an X icon and **Close**.
- Panel: `<div id="nav-mobile" hidden={!open} class="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto overscroll-contain bg-white px-4 pb-8 pt-4 md:hidden">`, always in the HTML.
- Groups headed `<h2 class="text-sm font-semibold text-muted">`, separated by `mt-6 border-t border-line pt-4`:
  1. **Fingering charts**: the 7 instruments, then All charts, then Find a note. Rows are `flex min-h-11 items-center gap-3 rounded-lg px-2 text-base font-semibold text-ink hover:bg-[#f8f9fb]`, each starting with a `size-8` tile in the `InstrumentTile` tint holding `InstrumentArt h-5 w-auto`.
  2. **Scales**
  3. **Worksheets**: the 7 rows above, Rhythm reading last
  4. **Help**: FAQ, Contact
- **Open:** `overflow-hidden` on `<html>`; `inert` on `#main` and the footer; focus stays on the button. The panel follows the button in the DOM, so Tab enters the panel.
- **Close** (Escape, the button, a route change, or a resize to 768 or wider): undo all of that and focus the button, except after a route change.

**JS off:** the triggers do nothing. Every link is still reachable from the footer, `/instruments`, `/fingerings` and `/builder`.

**Acceptance** At 375: one 64 px header line with the logo and Menu. Menu is at least 44 × 44. The panel lists the instruments first, then Scales, Worksheets, FAQ and Contact. Rows are at least 44 px. The page does not scroll behind it. Escape returns focus to Menu. At 1280, Enter on Fingering charts shows 9 links, all reachable by Tab. Tabbing past the last link closes the panel. Every page's server HTML has every menu href. axe shows no ARIA errors. There is no `role="menu"`. At 768 the header does not wrap.

## 4. `/instruments` on phones
**Changes**
- Remove the family filter; the grid is server-rendered.
- One responsive link per instrument: link `flex items-center gap-4 rounded-card border border-line bg-white p-3 min-h-[72px] hover:border-[#c9ced8] hover:shadow-sm sm:block sm:p-5`; tile `size-16 shrink-0 rounded-xl sm:h-28 sm:w-full sm:mb-4`, art `h-10 sm:h-20 w-auto`; name `text-base sm:text-xl font-bold text-ink`; meta `text-sm text-muted` ("38 notes · treble clef"); description `hidden sm:block mt-3 text-sm text-body`; tags `hidden sm:flex mt-3 flex-wrap gap-2`
- Tags use the Tag style plus `whitespace-nowrap`. The trumpet tag reads "B♭ transposition".
- The intro gets `max-w-prose`, followed by `mt-2 text-sm text-body` **Looking for one note?** with a link **Find a note** → `/fingerings`.

**Acceptance** At 375 the page is at most 1700 px tall (v44: 3163). No pills. No tag wraps at 768 or 1280. No "Bb" anywhere.

## 5. `/import` step order
One column, `mx-auto max-w-xl`. The band parts card and the score pages stay full width below it.

**Header**
- h1 **Add fingerings to your sheet music**.
- Intro `mt-4 text-base text-body max-w-prose`: **Open a concert-pitch score. Arpelio transposes it for your instrument and prints the part with a fingering diagram under every note.**
- Info callout: **Export uncompressed MusicXML (.musicxml or .xml) from {NOTATION_PROGRAMS}. In MuseScore choose "Uncompressed MusicXML". Check each page before handing it out.**
- `<noscript>` caution callout: **Score import runs in your browser and needs JavaScript turned on.**

**Steps.** `<ol class="mt-8 space-y-6">`; each `<li>` opens with an h2 `text-base font-bold text-ink`.

1. **File**; **Empty:** `<label class="flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-card border-2 border-dashed border-control bg-white p-6 text-center hover:border-accent">`; **Drop a MusicXML file here or choose one** (`text-base font-semibold text-ink`); **.musicxml or .xml** (`text-sm text-muted`); Below the zone, `mt-3`: secondary **Try a sample score**; **Loading:** the zone reads **Opening {filename}…**. The sample button has `aria-busy="true"` and reads **Loading the sample…**; **Loaded:** the zone collapses to one row, `flex min-h-11 items-center gap-3 rounded-lg border border-line bg-[#f8f9fb] px-4`: filename (`truncate text-sm font-semibold text-ink`); `· {n} part(s)` (`text-sm text-muted`); a link-style **Change file** at `ml-auto`, with the filename in sr-only; **Error:** a `role="alert"` caution callout with the current message. The zone stays open.
2. **Instrument**; Before a file: **Open a file first.** (`text-sm text-muted`); Single part: label **Instrument**; a form-control select with `min-w-[12rem]`; help **We transpose from concert pitch.** Multi-part: the current part list, with form-control selects, rows `min-h-11`, and "View" as a link-style button with the part name in sr-only.
3. **Print**; Primary **Print the {shortName} part**, full width below sm. Before a file it is `aria-disabled="true"`, with help **Your part appears below once a file is open.** Then the stats line (`mt-2 text-sm text-muted`); Then two `text-sm` text links: **Download the {shortName} part (MusicXML)**, **Download the original score (MusicXML)**.

**Band parts entry**
- After step 3, inside the column, `mt-8 border-t border-line pt-6`.
- h2 `text-base font-bold` **Parts for the whole band**.
- The current sentence as `text-sm text-body`, without "Clarinet and saxophone are not included yet".
- The secondary button keeps its states.
- `BandPartsCard` opens full width directly after the column, before the score pages.

**Score pages:** reserve `min-h-[70vh]` while engraving; each page `shadow-sm ring-1 ring-line`.

**Sample**
- None of the 20 fixtures in `omr/qa/fixtures/truth/` is a tune. All are generated "Arpelio QA" exercises; I read the opening pitches of each.
- **Recommended:** the Music Specialist encodes **Ode to Joy** fresh (Beethoven's melody, public domain; do not copy an arrangement). 16 bars, one line, concert B♭ major, 4/4, quarter and half notes. File: `public/samples/ode-to-joy-concert-b-flat.musicxml`, titled "Ode to Joy (sample)". It shows the band pack too.
- **Fallback:** `01_c_major_quarters.musicxml` copied to `public/samples/sample-exercise-c-major.musicxml`, retitled "Sample exercise in C major", creator removed. The button then reads **Try a sample exercise**.
- The button fetches the file and passes it to the normal file handler.
- On failure: **The sample could not be loaded. Choose your own file above.**

**Acceptance** DOM and visual order: File → Instrument → Print → band parts, at 375 and 1280. The sample renders a part in 3 s or less on production. The loaded file row is at most 56 px tall. The band pack builds from the sample. The printed PDF is unchanged. No `text-xs` paragraphs.

## 6. Builder default worksheet on one Letter page (`src/app/builder/Builder.js`)
**Measured (v43, `design1\pdf\builder-*`).** Reference and fill: 3 × 3 per page, rows about 2.9 in. Identify: 3 × 4, rows about 2.1 in.

**Budget.** 10 in printable − 0.75 in header − 0.3 in footer = 8.95 in. A 4 × 4 grid of 2.05 in rows with 0.12 in gaps needs 8.56 in, so it fits.

**Grid, card and header**
- Grid: `print:grid-cols-4 print:gap-[0.12in]`. Delete the `.print\:grid-cols-3` and `.print\:p-4` overrides in `<style jsx>`.
- Card: `print:p-[0.08in] print:gap-[0.04in] print:h-[2.05in] print:break-inside-avoid print:border-gray-400`. Inner width is 1.6 in.
- Header: `print:mb-[0.12in] print:pb-[0.08in]`; title `print:text-[16pt]`.

| Mode | Print layout | Diagram cap |
|---|---|---|
| Reference | Row 1 `print:flex print:items-center print:justify-between print:w-full`: "1." + name (`print:text-[13pt] font-bold`) on the left, `StaffNote width={56}` on the right. Then the diagram. Then the text, `font-mono print:text-[9pt] whitespace-nowrap`. | Flute, trombone: `print:[&_svg]:w-full print:[&_svg]:max-h-[0.6in]`. Valves: `print:[&_svg]:max-h-[1in] print:[&_svg]:w-auto`. |
| Identify | "1.", diagram, text, blanks `print:h-[0.3in]` | Flute, trombone: full width, `max-h-[0.75in]`. Valves: `max-h-[1.3in]`. Recorder: `max-h-[1.45in]`. |
| Fill | As reference, with the blank diagram and no text | As reference |

**Recorder, reference and fill.** `print:grid print:grid-cols-[1fr_auto] print:items-center`: name, staff and text on the left; the diagram on the right at `print:[&_svg]:h-[1.85in] print:[&_svg]:w-auto`. Stacked, it would print under 1 in tall.

Notes 17 and up flow to page 2 in whole rows. The screen layout is unchanged.

**Acceptance (Chrome, Letter, default margins)** Flute, trumpet, trombone and recorder give 1 page each in reference, identify, fill and answer key, for both the 13-note default and 16 notes (24 PDFs). No card is clipped. 17 notes give 2 pages. Minimum diagram size in reference mode: flute 1.5 in wide, valves 0.9 in tall, recorder 1.7 in tall.

## 7. Per-note image (`src/app/instruments/[id]/[note]/opengraph-image.js`)
**Generation and fonts**
- Node runtime, built statically for all 239 params.
- `generateImageMetadata({ params })` returns `[{ id: 'card', size: { width: 1200, height: 630 }, contentType: 'image/png', alt }]`.
- Note pages set `twitter.card` to `summary_large_image`.
- Fonts: Plus Jakarta Sans ExtraBold and SemiBold `.ttf` (OFL), stored in `src/assets/og/` and read with `fs.readFile`, plus Noto Music (OFL) for ♭ and ♯. No woff2.

**Layout** (flexbox only): white background, a 12 px left bar in `#3d5be3`, 64 px padding. The text, top to bottom:
1. `Arpelio`: 28 px SemiBold, `#4a5060`
2. `titleName(inst)`: 40 px SemiBold, `#4a5060`
3. the note, e.g. `B♭4`: 150 px ExtraBold, `#1a1d23`; ` (A♯4)` follows at 44 px, `#6b7385`, on the same baseline
4. `fingeringSentence(id, f.primary)`: 30 px SemiBold, `#1a1d23`, line-height 1.3
5. `arpelio.com · {chartName}`: 24 px, `#6b7385`

Two arrangements:
- **Tall** (recorder, valves): text 600 px wide on the left; the diagram on the right in a `#f8f9fb` panel, 440 × 502, radius 24, diagram height at most 440.
- **Wide** (flute, trombone): text on top; the diagram below at 1072 wide, at most 200 tall.

**Never cut the sentence.** Over 3 lines, drop to 26 px; if it still does not fit, show `text_notation` in mono instead. A cut-off fingering is a false one.

**Diagram: include it in v1.**
- Google advises against text-heavy images, and the diagram is what image searchers want.
- Satori ignores the diagrams' SVG `<style>`. So run `renderToStaticMarkup` on the component from `src/components/diagrams/*` (not the `'use client'` wrapper) and pass the result as `<img src="data:image/svg+xml;base64,…">`; resvg then draws it. The geometry is untouched.
- **Gate:** QA compares 3 notes per family (recorder, flute, valve, slide) with the page, key by key. A family that does not match ships text-only (the tall layout without the panel).

**Alt.** `fingeringLabel(id, f.primary, noteTitle)`, e.g. "Trumpet C sharp 4 fingering: valves 1, 2 and 3". Words, no ♯ or ♭. Used for `og:image:alt` and for the visible `<img>`.

**Visible on the page: yes.**
- Google Images indexes only `<img>`, and teachers paste images into slides.
- Last in "Practice and print": `<figure class="mt-6 max-w-sm print:hidden"><img src="{og url}" width="600" height="315" loading="lazy" class="w-full rounded-card border border-line" alt="{alt}">`.
- Caption: `<figcaption class="mt-2 text-sm text-body">` with the link **Download this fingering as an image** (`download="arpelio-{id}-{note}.png"`).
- Add `image` to the page JSON-LD.

**Acceptance** `/instruments/flute/b-flat-4/opengraph-image/card` returns 200 `image/png`; the second request is a cache HIT. All 239 pages carry `og:image`, `og:image:alt`, `og:image:width=1200` and `twitter:card=summary_large_image`. No tofu in B♭4, C♯4 or D♭3. The longest flute sentence is complete. The note-page PDF is still 1 page. The PR reports the build-time increase.

## Needs the Music Specialist
1. Picker order (low to high), the spelling per `primarySpelling`, and the written-pitch caption for trumpet and horn.
2. The trust line and the FAQ correction (1.3).
3. The euphonium and tuba sample notes on home.
4. The Ode to Joy sample: notes, key and range.
5. Sign-off on the flute B♭4, trombone F♯4 (raised 3rd) and recorder G♯4 images before launch.

## Principles to add to DESIGN-PRINCIPLES.md
22. **Finders are progressive enhancement over real links.** Every picker or menu option is an `<a href>` in the server HTML, and one plain page lists them all; Sources: MBTA, NN/g mega menus; Arpelio: NotePicker, `/fingerings`.
23. **Site navigation uses the disclosure pattern, never `role="menu"`.** Sources: APG, Roselli, MDN; Arpelio: the header.
24. **Images for image search are `<img>` elements with the real diagram and descriptive alt, not text cards.** Source: Google Images; Arpelio: per-note images.
25. **Instrument chips are native radios in a fieldset**, replacing the `aria-pressed` chips in "Navigation structure". The picker then needs no JS.

## Orchestrator decisions (2026-12-08)

1. h1 is "Fingering charts for recorder, flute and brass". No "every band instrument" claim anywhere until clarinet and saxophone are shown (owner's decision).
2. Mobile header: logo, one visible "Fingerings" link if it fits at 320 px, and the Menu button.
3. Per-note image, first version: text only (instrument, note, fingering in words, site name). The diagram is added per family later, once QA has compared it with the page.
4. The FAQ accuracy claim is corrected in Release 4 (v45), with wording ruled by the Music Specialist. It does not wait for Release 5.
5. `/instruments` stays live and links to `/fingerings`. No redirect.
6. Sample score: only a melody the Music Specialist has encoded and checked. If none is ready, the sample button is left out.

## Music Specialist rulings (2026-12-08): these override the body above

**Accuracy wording (ships in v45, not Release 5).** The claim "at least two independent published charts" is false for horn, tuba and euphonium F♯4 to B♭4. Horn C♯6 to F6 rest on the harmonic series alone.
- FAQ "Are the fingerings accurate?" (JSX and JSON-LD text): "Every primary fingering is compared with independent fingering charts (for example the Woodwind Fingering Guide and, for recorder, the Dolmetsch chart): at least two charts for recorder, flute, trumpet and trombone, and at least one for euphonium, tuba, and French horn up to written C6. Every brass fingering is also checked against the harmonic series, which shows whether the valves or slide position can sound the note. Five high horn notes, written C♯6 to F6, are above every single F horn chart we could check, so they rest on the harmonic series alone. Flute fingerings follow the standard Boehm system (closed G♯). The horn chart is for single F horn and the tuba chart for three-valve BB♭ tuba. Recorder uses English (Baroque) fingering. If you find an error, please let us know."
- FAQ "What is Arpelio": "Fingerings are checked against independent fingering charts and, for brass, the harmonic series."
- FAQ coverage answer: "Clarinet and saxophone charts are not available yet." (drop the sentence about adding instruments once checked).
- Home trust line: "Main fingerings are checked against independent charts and, for brass, the harmonic series. Free, no account." with the link "How fingerings are checked" to `/faq#accuracy`.
- llms.txt lines 8 to 12: "Arpelio covers 7 instruments and 239 notes. For every note it shows the primary fingering as a diagram and in words, and alternates where the chart has them. Primary fingerings are compared with independent fingering charts: at least two for recorder, flute, trumpet and trombone; at least one for euphonium, tuba, and French horn up to written C6. Brass fingerings are also checked against the harmonic series; horn C♯6 to F6 rest on the harmonic series alone."
- Horn C♯6 to F6 note pages get a fixed line: "No single F horn chart we could check goes this high; this fingering follows the harmonic series."

**Picker captions.** Trumpet: "Notes are written pitch, as in your part." Horn: "Notes are written pitch, as in your part. These are F horn fingerings; on a double horn, keep the thumb valve up." Trombone: "Notes are concert pitch in bass clef, as in your part." Euphonium: "Notes are concert pitch in bass clef. Treble-clef baritone parts are written a ninth higher and are not charted here." Tuba: "Notes are concert pitch in bass clef. Fingerings are for three-valve BB♭ tuba." Recorder: "Soprano recorder, English (Baroque) fingering." Flute: none. Order and spellings confirmed.

**Home card sample notes (written).** Recorder B4, A4. Flute C5, D5. Trumpet C4, D4. Horn F4, G4. Trombone B♭2, D3. Euphonium B♭2, C3. Tuba B♭1, C2.

**Sample score.** "Ode to Joy", concert B♭ major, tonic B♭4, range F4 to F5, 62 notes, zero off chart on all seven parts. File prepared by the Music Specialist; copy to `public/samples/ode-to-joy.musicxml`. Title is plain "Ode to Joy". It has dotted-quarter and eighth figures (the spec's "quarter and half notes" is wrong). Do not present it as a recorder demo.

**Per-note image.** Name the instrument version on the image: "F horn", "BB♭ tuba", "Euphonium (bass clef)", "Soprano recorder". Flute B♭4 and B♭5: the `fluteBflatName` name before the sentence. Alt text for flute C♯5 must include "left hand no keys pressed".

**Copy corrections.** 1.4 intro: "Each chart shows every note from low to high, for example F♯3 to C6 on trumpet, with a diagram, the fingering in words and any alternates." /fingerings intro: "…the fingering in words and, except on recorder, its alternates." Scales card: "Major scales in all twelve concert keys (six on recorder), with a fingering under every note."
