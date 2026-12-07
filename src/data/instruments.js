// chartName: anchor text for links to the chart ("Trombone slide position chart").
// chartTitle: the h1 on the chart page. seoTitle / seoDescription: the page <title> (before " | Arpelio") and meta description.
// Keep `}` and the field names id / clef / notes / hidden out of these strings: scripts/ read this file with regexes.
export const INSTRUMENTS = [
  { id: 'recorder', name: 'Recorder', shortName: 'Recorder', family: 'woodwind', familyColor: 'recorder', clef: 'treble', transposition: 'C', audience: 'Elementary', notes: 27, description: 'Soprano & alto recorder. English (Baroque) fingering. Same fingerings for all sizes.', chartName: 'Recorder fingering chart', chartTitle: 'Recorder Fingering Chart – Soprano & Alto', seoTitle: 'Recorder Fingering Chart – Soprano & Alto, Printable', seoDescription: 'Recorder fingering chart for soprano and alto: all 27 notes from low C to high D, English (Baroque) fingering, double holes, alternates and beginner tips.' },
  { id: 'flute', name: 'Flute', shortName: 'Flute', family: 'woodwind', familyColor: 'woodwind', clef: 'treble', transposition: 'C', audience: 'Band', notes: 38, description: 'Concert C flute. Boehm system, closed G#.', chartName: 'Flute fingering chart', chartTitle: 'Flute Fingering Chart – All Notes, 3 Octaves', seoTitle: 'Flute Fingering Chart – All Notes, 3 Octaves, Printable', seoDescription: 'Flute fingering chart with all 38 notes from low B to high C: Boehm system key diagrams, closed G#, alternates and practice tips. Print a chart or quiz.' },
  { id: 'clarinet', name: 'Clarinet', shortName: 'Clarinet', family: 'woodwind', familyColor: 'woodwind', clef: 'treble', transposition: 'Bb', audience: 'Band', notes: 40, description: 'Boehm system. Same fingerings for B♭ soprano and bass clarinet.', hidden: true },
  { id: 'saxophone', name: 'Saxophone', shortName: 'Saxophone', family: 'woodwind', familyColor: 'woodwind', clef: 'treble', transposition: 'variable', audience: 'Band / Jazz', notes: 33, description: 'All saxophones share the same fingerings — alto, tenor, baritone, soprano.', hidden: true },
  { id: 'bb-trumpet', name: 'B♭ Trumpet', shortName: 'Trumpet', family: 'brass', familyColor: 'brass', clef: 'treble', transposition: 'Bb', audience: 'Band / Jazz', notes: 31, description: 'Three valves. The most common brass beginner instrument.', chartName: 'Trumpet fingering chart', chartTitle: 'Trumpet Fingering Chart (B♭ / Bb)', seoTitle: 'Trumpet Fingering Chart (B♭ / Bb) – All Notes, Printable', seoDescription: 'B♭ trumpet fingering chart: all 31 notes from low F♯ to high C with valve diagrams, alternate fingerings and common beginner errors. Print a chart or quiz.' },
  { id: 'french-horn', name: 'French Horn', shortName: 'French Horn', family: 'brass', familyColor: 'brass', clef: 'treble', transposition: 'F', audience: 'Band / Orchestra', notes: 43, description: 'Horn in F. Left-hand valves. Wide range.', chartName: 'French horn fingering chart', chartTitle: 'French Horn Fingering Chart (Horn in F)', seoTitle: 'French Horn Fingering Chart (F Horn) – All Notes, Printable', seoDescription: 'French horn fingering chart for horn in F: all 43 notes from low B to high F with valve diagrams, beginner notes and practice tips. Print a chart or quiz.' },
  { id: 'trombone', name: 'Trombone', shortName: 'Trombone', family: 'brass', familyColor: 'brass', clef: 'bass', transposition: 'C', audience: 'Band / Jazz', notes: 31, description: 'Slide positions 1–7. Reads concert pitch in bass clef.', chartName: 'Trombone slide position chart', chartTitle: 'Trombone Slide Position Chart', seoTitle: 'Trombone Slide Position Chart – All Notes, Printable', seoDescription: 'Trombone slide position chart: all 31 notes from low E to high B♭ in bass clef, positions 1–7, alternate positions and practice tips. Print a chart or quiz.' },
  { id: 'euphonium', name: 'Euphonium', shortName: 'Euphonium', family: 'brass', familyColor: 'brass', clef: 'bass', transposition: 'C', audience: 'Band', notes: 31, description: 'Three valves. Bass clef, concert pitch.', chartName: 'Euphonium fingering chart', chartTitle: 'Euphonium Fingering Chart (Bass Clef)', seoTitle: 'Euphonium Fingering Chart (Bass Clef) – All Notes, Printable', seoDescription: 'Euphonium fingering chart in bass clef at concert pitch: all 31 notes from low E to high B♭ with three-valve diagrams and beginner tips. Print a chart or quiz.' },
  { id: 'bb-tuba', name: 'BB♭ Tuba', shortName: 'Tuba', family: 'brass', familyColor: 'brass', clef: 'bass', transposition: 'C', audience: 'Band', notes: 38, description: 'Three valves. Lowest standard band instrument.', chartName: 'Tuba fingering chart', chartTitle: 'Tuba Fingering Chart (BB♭)', seoTitle: 'Tuba Fingering Chart (BB♭) – All Notes, Printable', seoDescription: 'BB♭ tuba fingering chart: all 38 notes from low E to the F above the bass staff, three-valve diagrams, alternates and beginner notes. Print a chart or quiz.' },
];

export function getInstrument(id) {
  return INSTRUMENTS.find(i => i.id === id);
}

export function getInstrumentsByFamily(family) {
  const visible = INSTRUMENTS.filter(i => !i.hidden);
  if (!family || family === 'all') return visible;
  return visible.filter(i => i.family === family);
}

export const VISIBLE_INSTRUMENTS = INSTRUMENTS.filter(i => !i.hidden);

// Fallbacks so a page never breaks if an instrument has no SEO copy yet.
export const chartNameOf = inst => inst.chartName || `${inst.name} fingering chart`;
export const chartTitleOf = inst => inst.chartTitle || `${inst.name} Fingering Chart`;
