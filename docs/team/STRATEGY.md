# Strategy

Owner's direction, 2026-12-08: the site must have one clear purpose. It should become the place people go for anything about fingerings. Iterate with a strategy, not a list.

## Purpose

**Arpelio is where you find the fingering.** For any note, on any band or classroom instrument, in the form you need it: on a chart, on its own page, on a worksheet, or under the notes of your own music.

One sentence for the home page, the title tags and every pitch: *"Every fingering for every band instrument: charts, printable worksheets, and fingerings added to your own sheet music."*

## Who it is for

1. **Band directors and general-music teachers.** They print. They need a correct chart, a quiz, a scale sheet, a part with fingerings under the notes.
2. **Students and parents.** They search one question on a phone: "how to play B flat on flute".

## The test for every piece of work

Before a bet enters the backlog it must pass one of these. If it passes none, it is not built.

1. **Answers a fingering question.** Someone could search for it and land on the answer (a note, a scale, an alternate, a trill, an instrument).
2. **Puts fingerings where the player is looking.** On their music, their worksheet, their scale sheet, their phone.
3. **Makes an existing fingering answer more correct, easier to read, or easier to find.**

Features that teach something other than fingerings (rhythm, theory, ear training, tuning) fail the test even when they are good.

## Three pillars

| Pillar | What it is | State |
|---|---|---|
| **1. Reference** | Every note of every instrument: chart, a page per note, alternates, the same pitch on other instruments | 7 instruments, 239 note pages live. Text on them is thin (Release 4). |
| **2. Fingerings on your music** | Import a score, get a part with the fingering under every note; one melody for the whole band | MusicXML only in production. Band pack in Release 3. |
| **3. Practice with fingerings** | Quiz worksheets, scale sheets, first-five chart, sight-reading with fingerings that fade | Live. |

## What makes it "the place for fingerings": coverage, depth, trust

- **Coverage is the largest gap.** A fingering site without clarinet and saxophone is not the fingering site. They are built and hidden, waiting on the owner. After them: oboe, bassoon, alto and bass clarinet, the saxophone family by name, alto recorder, baritone treble clef, four-valve euphonium and tuba, double horn, trombone with F attachment, then strings and ukulele or guitar if the owner wants to go past band.
- **Depth.** Alternate fingerings with when each is the standard one, trill fingerings, enharmonic names, every octave linked, the fingering stated in words.
- **Trust.** Every fingering has a source (`docs/fingering-sources.md`). Nothing false is printed: chart prose that the Music Specialist could not stand behind is hidden until corrected. One wrong fingering costs more than ten missing pages.

## Order of work

1. **Release 3 (in verification):** whole-band pack on import. Rhythm reading ships with it because it is built and verified, but see "Not doing".
2. **Release 4:** readable reference pages. Fingering in words on every note page, titles people type ("flute B flat fingering"), other octaves linked, accessible diagram names, false chart prose hidden.
3. **Release 5: say what the site is.** Home page, navigation and titles restated around the purpose above. A `/fingerings` hub that answers "which instrument, which note" in two clicks. One image per note for image search and link previews.
4. **Release 6: depth.** Alternate-fingering and trill pages for the instruments whose data is verified; "same note on every instrument" pages by concert pitch.
5. **Coverage, as the owner allows.** Clarinet and saxophone need only a decision. Each further instrument needs sourced data, a diagram (drawing is owner-only) and the Music Specialist's pass.

## Not doing

- **More rhythm, theory or ear-training tools.** Rhythm reading stays as a beta side tool under Worksheets. It gets no further investment and no place in the headline.
- **Microphone play-along.** Large, and a rival offers it free.
- **Leading with import in the headline** while production reads MusicXML only.
- **Anything that trades correctness for page count.**

## How the strategy is checked

Each release names the pillar it serves and the measure it expects to move. Until Search Console shows data, the measures are countable facts on the site (pages with a fingering in words, instruments covered, notes with verified alternates). Once it does: impressions and clicks for queries containing "fingering", "slide position", "how to play", by instrument.
