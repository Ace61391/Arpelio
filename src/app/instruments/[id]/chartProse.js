// The one switch for the chart data's free text (alternates' descriptions, practice_tips, common_errors).
// While it is false none of it is rendered on a chart page: the Music Specialist could not stand behind it
// (Release 4). Read by AllNotesTable.js (the table's "Teaching notes" column, server-rendered). The chart
// cards are a client component and never receive the prose (page.js passes only the fields they draw).
export const SHOW_DATA_PROSE = false;

// Recorder alternates on the chart page (cards: "+N alt" badge and alternates panel; table: Alternates column).
// Off by Music Specialist ruling (v45 gate): they are unverified and three are German-system fingerings.
// Set to true to show them again. Read by page.js (which tells InstrumentChart.js and AllNotesTable.js).
export const SHOW_RECORDER_ALTERNATES = false;

// Instruments whose chart page shows the "Beginner" filter pill. The beginner_note flags of flute, trombone,
// euphonium and tuba await correction (Music Specialist, v45 gate); add an id back here once its flags are fixed.
// The builder and sight-reading still read the flags directly.
export const BEGINNER_FILTER_INSTRUMENTS = ['recorder', 'bb-trumpet', 'french-horn'];

// Whether the chart page shows alternates for this instrument.
export const showAlternatesOn = id => id !== 'recorder' || SHOW_RECORDER_ALTERNATES;
