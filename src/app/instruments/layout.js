// Pass-through. The /instruments metadata lives in page.js: a plain-string `title` in this layout would
// reset the root title template for the child /instruments/[id] pages and drop " | Arpelio" from their titles.
export default function InstrumentsLayout({ children }) {
  return children;
}
