// chartName: anchor text for links to the chart ("Trombone slide position chart").
// chartTitle: the h1 on the chart page. seoTitle / seoDescription: the page <title> (before " | Arpelio") and meta description.
// Keep `}` and the field names id / clef / notes / hidden out of these strings: scripts/ read this file with regexes.
export const INSTRUMENTS = [
  { id: 'recorder', name: 'Recorder', shortName: 'Recorder', family: 'woodwind', familyColor: 'recorder', clef: 'treble', transposition: 'C', audience: 'Elementary', notes: 27, description: 'Soprano recorder. English (Baroque) fingering. Alto recorder uses the same finger patterns with different note names.', chartName: 'Recorder fingering chart', chartTitle: 'Recorder Fingering Chart (Soprano)', seoTitle: 'Soprano Recorder Fingering Chart – All 27 Notes', seoDescription: 'Soprano recorder fingering chart: all 27 notes from low C to high D, English (Baroque) fingering, double holes and each fingering in words.' },
  { id: 'flute', name: 'Flute', shortName: 'Flute', family: 'woodwind', familyColor: 'woodwind', clef: 'treble', transposition: 'C', audience: 'Band', notes: 38, description: 'Concert C flute. Boehm system, closed G♯.', chartName: 'Flute fingering chart', chartTitle: 'Flute Fingering Chart – All Notes, 3 Octaves', seoTitle: 'Flute Fingering Chart – All Notes, Printable', seoDescription: 'Flute fingering chart with all 38 notes from low B to high C: Boehm system key diagrams, each fingering in words and alternates. Print a chart or quiz.' },
  { id: 'clarinet', name: 'Clarinet', shortName: 'Clarinet', family: 'woodwind', familyColor: 'woodwind', clef: 'treble', transposition: 'Bb', audience: 'Band', notes: 40, description: 'Boehm system. Same fingerings for B♭ soprano and bass clarinet.', hidden: true },
  { id: 'saxophone', name: 'Saxophone', shortName: 'Saxophone', family: 'woodwind', familyColor: 'woodwind', clef: 'treble', transposition: 'variable', audience: 'Band / Jazz', notes: 33, description: 'All saxophones share the same fingerings — alto, tenor, baritone, soprano.', hidden: true },
  { id: 'bb-trumpet', name: 'B♭ Trumpet', shortName: 'Trumpet', family: 'brass', familyColor: 'brass', clef: 'treble', transposition: 'Bb', audience: 'Band / Jazz', notes: 31, description: 'Three valves. Written pitch, as in your part.', chartName: 'Trumpet fingering chart', chartTitle: 'Trumpet Fingering Chart (B♭ / Bb)', seoTitle: 'Trumpet Fingering Chart (B♭ / Bb) – All Notes', seoDescription: 'B♭ trumpet fingering chart: all 31 notes from low F♯ to high C with valve diagrams, each fingering in words and alternates. Print a chart or quiz.' },
  { id: 'french-horn', name: 'French Horn', shortName: 'French Horn', family: 'brass', familyColor: 'brass', clef: 'treble', transposition: 'F', audience: 'Band / Orchestra', notes: 43, description: 'Horn in F. Left-hand valves. Single F horn, written pitch.', chartName: 'French horn fingering chart', chartTitle: 'French Horn Fingering Chart (Horn in F)', seoTitle: 'French Horn Fingering Chart (F Horn) – All Notes', seoDescription: 'French horn fingering chart for horn in F: all 43 notes from low B to high F with valve diagrams and each fingering in words. Print a chart or quiz.' },
  { id: 'trombone', name: 'Trombone', shortName: 'Trombone', family: 'brass', familyColor: 'brass', clef: 'bass', transposition: 'C', audience: 'Band / Jazz', notes: 31, description: 'Slide positions 1–7. Reads concert pitch in bass clef.', chartName: 'Trombone slide position chart', chartTitle: 'Trombone Slide Position Chart', seoTitle: 'Trombone Slide Position Chart – All Notes', seoDescription: 'Trombone slide position chart: all 31 notes from low E to high B♭ in bass clef, each position in words and alternate positions. Print a chart or quiz.' },
  { id: 'euphonium', name: 'Euphonium', shortName: 'Euphonium', family: 'brass', familyColor: 'brass', clef: 'bass', transposition: 'C', audience: 'Band', notes: 31, description: 'Three valves. Bass clef, concert pitch.', chartName: 'Euphonium fingering chart', chartTitle: 'Euphonium Fingering Chart (Bass Clef)', seoTitle: 'Euphonium Fingering Chart (Bass Clef) – All Notes', seoDescription: 'Euphonium fingering chart in bass clef at concert pitch: all 31 notes from low E to high B♭ with valve diagrams and each fingering in words. Print a chart.' },
  { id: 'bb-tuba', name: 'BB♭ Tuba', shortName: 'Tuba', family: 'brass', familyColor: 'brass', clef: 'bass', transposition: 'C', audience: 'Band', notes: 38, description: 'Three-valve BB♭ tuba.', chartName: 'Tuba fingering chart', chartTitle: 'Tuba Fingering Chart (BB♭)', seoTitle: 'Tuba Fingering Chart (BB♭) – All Notes, Printable', seoDescription: 'BB♭ tuba fingering chart: all 38 notes from low E to the F above the bass staff, valve diagrams, each fingering in words and alternates. Print a chart.' },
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
// Short sentence-case name for chips, menus and jump links: "Trumpet", "French horn", "Tuba".
export const labelOf = inst => (inst.id === 'french-horn' ? 'French horn' : inst.shortName);
// The specific name in sentence case, for subtitles, descriptions and print footers: "B♭ trumpet", "French horn",
// "BB♭ tuba". Page titles and chart h1s keep their own strings (chartTitle, seoTitle).
export const fullNameOf = inst => inst.name.replace(/ (\p{Lu})(?=\p{Ll})/gu, (m, c) => ` ${c.toLowerCase()}`);
export const chartTitleOf = inst => inst.chartTitle || `${inst.name} Fingering Chart`;
// The chart page's sub-line: the description's sentences joined with " · ", then the note count
// ("Concert C flute · Boehm system, closed G♯ · 38 notes").
export const chartSubtitleOf = inst => [...inst.description.replace(/\.\s*$/, '').split(/\.\s+/), `${inst.notes} notes`].join(' · ');
