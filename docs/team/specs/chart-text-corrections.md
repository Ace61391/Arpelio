# Teaching-note and alternate text corrections (not applied)

Source: Music Specialist review of the Release 2 pages, 2026-12-07. These statements are in `src/data/*.json` (`pedagogy.practice_tips`, `common_errors`, alternate descriptions) and are printed today on the live chart pages. The new note and scale pages print no tips and no alternate descriptions until this is settled. Nothing here changes a fingering.

## False or forbidden statements to remove or reword

| Note | Printed now | Should be |
|---|---|---|
| Euphonium B♭2 | "Fundamental Bb. First note many students learn." | "First note many students learn." (B♭2 is the 2nd partial, not the fundamental) |
| Tuba G1 | "Pedal register on BBb tuba." | Remove (G1 is fingered 1-2; it is not a pedal note) |
| Trombone F3, alternate | "6th position (partial 3)" | "6th position" |
| Trombone D4, alternate | "4th position (runs sharp — play it slightly long)" | "4th position" |
| Recorder F5 | "Same fork fingering as F4 but with thumb pinched." | "Like F4 with the thumb pinched, but the bottom hole stays open." |
| Trumpet A3 | "Alt fingering (3) is slightly sharper but useful in fast passages." | Remove (3rd valve alone usually runs flat) |
| Horn C♯6-F6 | "...fingering follows the harmonic series." | "Above the range of most published single-F horn charts." |
| Flute B♭4 | "Primary (forked) fingering is standard. Bb lever alt useful in passages without B4/B5." | "The 1-and-1 fingering shown works in most passages; the thumb B♭ lever (see alternates) is easier in flat keys without B♮." |
| Flute F♯4 | "...Alternate with R2 is for E4 trill." | Keep only "Standard fingering uses R3 (ring finger)." |
| Flute C5 | "Thumb comes OFF the Bb lever." | "Thumb comes off." |
| Flute E4 | "Eb key stays down from here on." | "The E♭ key goes down here and stays down for most higher notes." |
| Recorder C♯4 | "WFG shows same notation as C4 with bottom double-hole half-covered..." | "Same as C4, but cover only one of the two small bottom holes. On single-hole models, half-cover hole 7." |
| Recorder E♭4 | "cover only the top hole of 6" | "cover only one of the two small holes at hole 6" (a teacher should confirm which) |
| Trumpet C♯4 | "approximately 1/2 inch" | "Extend the 3rd valve slide." |
| Flute B6, Horn F6, Tuba F4 | "advanced players only" / "Professional level." / "Advanced players." | Remove the phrases |
| Recorder alternates | German-model fingerings, "Flat — good for tremolos", unexplained alternates for B♭4 and B4 | Recorder alternates are marked `not_started` in the data: hide or verify |

## Wrong partial numbers elsewhere in the tips

Trumpet C5 "third", E5 "fourth", G5 "fifth"; horn G4 "5th", C5 "6th", E5 "8th"; trombone F3 "partial 3", F4 "partial 4", B♭4 "partial 6"; tuba B♭1 "Fundamental… 2nd partial". Remove the partial numbers.

## Useful lines worth keeping once the forbidden part is cut

Recorder A4 "Often the second note taught after G or B."; recorder D5 "Just one finger."; flute G4 "All right-hand fingers are up (the little finger stays on the E♭ key)."; trumpet D4 "Extend the 3rd valve slide slightly."; trumpet C5 "Watch for: playing G4 by accident with the same fingering."; horn C4 "Written C = concert F."; horn G4 "Concert middle C."; tuba E1 "Lowest valved note on a 3-valve BB♭ tuba. Pull the 3rd slide."
