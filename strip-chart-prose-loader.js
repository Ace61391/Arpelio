// Webpack loader for src/data/*.json in the BROWSER build only (next.config.js). The builder, score import
// and sight-reading builder import the chart data in client components, so without this every page using
// them shipped the data's free text to the browser: practice tips, common errors, descriptions and use
// cases, which no client code reads and which the Music Specialist could not stand behind (Release 4).
// The server build keeps the full files; scripts/ and tests/ read the JSON directly and are unaffected.
const DROP = new Set(['description', 'practice_tips', 'common_errors', 'use_case']);

function strip(value) {
  if (Array.isArray(value)) return value.map(strip);
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (DROP.has(k)) continue;
    out[k] = strip(v);
  }
  return out;
}

module.exports = function stripChartProse(source) {
  const data = JSON.parse(source);
  if (data && data.instrument) {
    // instrument.notes and chart_types[*].notes are free text too
    delete data.instrument.notes;
    delete data.instrument.chart_types;
  }
  return JSON.stringify(strip(data));
};
