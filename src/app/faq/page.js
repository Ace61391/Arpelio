import Link from 'next/link';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/buttons';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import { SITE_URL, OG_BASE } from '@/data/site';

export const metadata = {
  title: 'FAQ & Help — Frequently Asked Questions',
  description: 'Answers about the fingering charts, the worksheet builder, score import with a fingering under every note, the sight-reading builder and printing.',
  openGraph: {
    ...OG_BASE,
    type: 'website',
    title: 'FAQ & Help | Arpelio',
    description: 'Answers to common questions about Arpelio fingering charts, worksheets, and supported instruments.',
    url: `${SITE_URL}/faq`,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Arpelio — fingering charts for recorder, flute and brass' }],
  },
  twitter: {
    card: 'summary',
    title: 'FAQ & Help | Arpelio',
    description: 'Answers to common questions about Arpelio fingering charts and worksheets.',
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: `${SITE_URL}/faq`,
  },
};

const FAQS = [
  {
    category: 'General',
    questions: [
      {
        q: 'What is Arpelio?',
        a: 'Arpelio is a free music education tool that provides interactive fingering charts and printable worksheets for band instruments. Fingerings are checked against independent fingering charts and, for brass, the harmonic series.',
      },
      {
        q: 'Is Arpelio really free?',
        a: 'Yes — 100% free. No account needed, no paywalls, no limits on PDF downloads. Arpelio is built for teachers and students.',
      },
      {
        q: 'Who is Arpelio for?',
        a: 'Band directors, private lesson teachers, and students at any level. Full-range charts serve high school and college players.',
      },
    ],
  },
  {
    category: 'Instruments',
    questions: [
      {
        q: 'Which instruments are supported?',
        a: 'Arpelio currently covers 7 band instruments across 239 notes: Recorder, Flute, Trumpet (B♭), French Horn (F), Trombone, Euphonium, and Tuba (BB♭). Clarinet and saxophone charts are not available yet.',
      },
      {
        id: 'accuracy', q: 'Are the fingerings accurate?',
        a: <>Every primary fingering is compared with independent fingering charts (for example the Woodwind Fingering Guide and, for recorder, the Dolmetsch chart): at least two charts for recorder, flute, trumpet and trombone, and at least one for euphonium, tuba, and French horn up to written C6. Every brass fingering is also checked against the harmonic series, which shows whether the valves or slide position can sound the note. Five high horn notes, written C♯6 to F6, are above every single F horn chart we could check, so they rest on the harmonic series alone. Flute fingerings follow the standard Boehm system (closed G♯). The horn chart is for single F horn and the tuba chart for three-valve BB♭ tuba. Recorder uses English (Baroque) fingering. If you find an error, <Link href="/contact" className="text-accent font-semibold hover:underline">please let us know</Link>.</>,
        // Plain-text copy for structured data — JSON.stringify cannot serialize the JSX above.
        text: 'Every primary fingering is compared with independent fingering charts (for example the Woodwind Fingering Guide and, for recorder, the Dolmetsch chart): at least two charts for recorder, flute, trumpet and trombone, and at least one for euphonium, tuba, and French horn up to written C6. Every brass fingering is also checked against the harmonic series, which shows whether the valves or slide position can sound the note. Five high horn notes, written C♯6 to F6, are above every single F horn chart we could check, so they rest on the harmonic series alone. Flute fingerings follow the standard Boehm system (closed G♯). The horn chart is for single F horn and the tuba chart for three-valve BB♭ tuba. Recorder uses English (Baroque) fingering. If you find an error, please let us know.',
      },
      {
        q: 'What fingering system does the recorder use?',
        a: 'English (Baroque) fingering — the professional standard used worldwide. German fingering differs mainly in how F is played. Arpelio also offers a Single holes / Double holes toggle for holes 6 and 7.',
      },
      {
        q: 'What system does the flute use?',
        a: 'Standard Boehm system with closed G# — the most common professional setup. All 38 notes across 3 octaves are included, from B3 to C7, with standard method book fingerings as primaries and common alternates listed where applicable.',
      },
      {
        q: 'What about trombone slide positions?',
        a: 'Trombone uses slide positions 1 through 7 instead of valves. Position 1 is fully in (shortest), position 7 is fully extended (longest). Arpelio shows the correct position for every note across the charted range, E2 to B♭4.',
      },
      {
        q: 'Will you add more instruments?',
        a: 'Clarinet and saxophone charts are not available yet.',
      },
    ],
  },
  {
    category: 'Fingering Charts',
    questions: [
      {
        q: 'How do I read the fingering diagrams?',
        a: 'Filled (black) circles or keys mean pressed/covered. Open (white) circles mean not pressed. Half-filled circles (on recorder) mean the hole is partially covered. For brass instruments, filled valve circles mean the valve is pressed down.',
      },
      {
        q: 'What does the text notation mean?',
        a: 'The text notation shows the fingering in shorthand. For example, "T 123|45--" means: Thumb covered, left hand fingers 1-2-3 all down, right hand fingers 4-5 down, 6-7 open. The "|" divides left hand from right hand. "T" means thumb is pressed, "-" means thumb is open.',
      },
      {
        q: 'What are beginner notes?',
        a: <>On recorder, trumpet and French horn the Beginner button shows the notes most first-year books start with. For flute, trombone, euphonium and tuba, use the <Link href="/first-five-notes" className="text-accent font-semibold hover:underline">first five notes chart</Link>.</>,
        text: 'On recorder, trumpet and French horn the Beginner button shows the notes most first-year books start with. For flute, trombone, euphonium and tuba, use the first five notes chart.',
      },
      {
        q: 'Can I filter by octave?',
        a: 'Yes. Each instrument page has filter buttons for All notes, 1st octave, 2nd octave and 3rd octave (where the range has them), and Beginner on recorder, trumpet and French horn. The available filters depend on the instrument\'s range.',
      },
    ],
  },
  {
    category: 'Worksheet Builder',
    questions: [
      {
        q: 'How do I create a worksheet?',
        a: 'Go to the Worksheet Builder, choose an instrument, select a worksheet type (Reference Chart, Identify the Note quiz, or Fill the Chart quiz), pick which notes to include, add an optional title and school name, then preview it and print — or choose "Save as PDF" in your browser\'s print dialog.',
      },
      {
        q: 'What worksheet types are available?',
        a: 'Three types: (1) Reference Chart — a study guide with filled diagrams and note names. (2) Identify the Note — students see a filled diagram and write the note name. (3) Fill the Chart — students see a note on the staff and fill in a blank diagram by hand.',
      },
      {
        q: 'Can I generate an answer key?',
        a: 'Yes. When creating a quiz worksheet (Identify or Fill mode), check the "Generate answer key" box. This creates a teacher copy with all answers filled in.',
      },
      {
        q: 'How many notes fit on one page?',
        a: 'Worksheets print three fingering charts per row on letter paper. Individual cards are never split across a page break, so a chart always stays whole.',
      },
      {
        q: 'What format is the download?',
        a: 'Worksheets print straight from the browser, and the print view hides the site navigation and footer so you get just the worksheet. To keep a digital copy, choose "Save as PDF" as the destination in the print dialog.',
      },
      {
        q: 'Do I need an account to download PDFs?',
        a: 'No. Everything works without signing up. Just build your worksheet and download.',
      },
    ],
  },
  {
    category: 'Score import',
    questions: [
      {
        q: 'Can I add fingerings to my own sheet music?',
        a: 'Yes. Score import opens a MusicXML file of your music, transposes it for the instrument you pick, and prints the part with a fingering diagram under every note. It works for recorder, flute, trumpet, French horn, trombone, euphonium and tuba. The file is read in your browser and is not uploaded. Check each page before handing it out.',
      },
      {
        q: 'What file types can I import?',
        a: 'Uncompressed MusicXML files (.musicxml or .xml), which MuseScore, Finale, Sibelius, Dorico and most other notation programs can export. Compressed .mxl files, PDFs and photos of printed music are not supported. Start from a concert-pitch score; Arpelio does the transposing.',
      },
      {
        q: 'How do I export MusicXML from MuseScore?',
        a: 'Open the score in MuseScore and choose File → Export. Pick MusicXML as the format and choose the uncompressed option (.musicxml or .xml), not compressed .mxl. Save the file, then open it in Arpelio score import.',
      },
      {
        q: 'Can I make parts for my whole band from one score?',
        a: 'Yes, from one melody line. After you open a MusicXML score, choose Make parts for the whole band: you get a flute, trumpet, horn, trombone, euphonium and tuba part of the same tune, each in its own key, clef and octave. When you print a part, every note on that instrument’s chart has its fingering under it; any note outside the chart is marked n/a. You can download all the parts as MusicXML in one ZIP file. Arpelio does not split a full band score into separate parts, and clarinet and saxophone are not included yet.',
      },
    ],
  },
  {
    category: 'Sight-reading builder (beta)',
    questions: [
      {
        q: 'What does the sight-reading builder do?',
        a: 'Tick the notes your students know and pick a rhythm level, and it writes fresh, printable sight-reading exercises that use only those notes. Fingering diagrams can go under every note, under the first appearance only, or nowhere. It is a beta tool.',
      },
      {
        q: 'Can the whole class use the same sight-reading sheet?',
        a: 'Yes. Every sheet has a code and a shareable link that opens exactly the same exercises. You can also play an exercise back or download it as MusicXML.',
      },
      {
        q: 'Can I print rhythm-only worksheets?',
        a: 'Yes. Rhythm reading makes fresh exercises on a one-line staff, with no pitches and no fingerings, at four rhythm levels in 2/4, 3/4 or 4/4. Choose Answer key to print the same sheet with the counts under every note.',
      },
      {
        q: 'How are the counts written on the answer key?',
        a: 'Beats are 1, 2, 3, 4 and the eighth after a beat is “+” (“and”). The count is written where each note starts; beats that are held or rested are in parentheses, counted silently. For example, a half note on beat 1 is “1 (2)”.',
      },
    ],
  },
  {
    category: 'Technical',
    questions: [
      {
        q: 'What browsers are supported?',
        a: 'Arpelio works in all modern browsers — Chrome, Firefox, Safari, and Edge. Printing and "Save as PDF" are most reliable in Chrome and Edge.',
      },
      {
        q: 'Does Arpelio work on mobile?',
        a: 'Yes. The site is fully responsive, and fingering charts read fine on a phone. Building a worksheet is easiest on a larger screen, since you are selecting notes and then printing.',
      },
      {
        q: 'I found a fingering error. How do I report it?',
        a: 'We take accuracy seriously. Please reach out and describe which instrument, note, and what you believe the correct fingering should be. Include a reference source if possible.',
      },
    ],
  },
];

export default function FAQPage() {
  return (
    <>
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 py-10 max-w-[800px] mx-auto">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-ink mb-2 tracking-tight">
          FAQ & Help
        </h1>
        <p className="text-base text-body mb-10">
          Everything you need to know about Arpelio fingering charts, worksheets, score import, and supported instruments.
        </p>

        {FAQS.map(section => (
          <div key={section.category} className="mb-10">
            <h2 className="text-xs font-bold text-muted uppercase tracking-widest mb-4">{section.category}</h2>
            <div className="space-y-4">
              {section.questions.map((item, i) => (
                <div key={i} id={item.id} className="border border-line rounded-xl p-5 bg-white">
                  <h3 className="text-base font-bold text-ink mb-2">{item.q}</h3>
                  <p className="text-sm text-body leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="border border-accent rounded-xl p-6 bg-accent-light text-center mt-12">
          <h2 className="text-xl font-bold text-ink mb-2">Still have questions?</h2>
          <p className="text-sm text-body mb-4">We are always happy to help with instrument fingerings, worksheets, or anything else.</p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link href="/contact" className={BTN_PRIMARY}>
              Contact Us
            </Link>
            <Link href="/builder" className={BTN_SECONDARY}>
              Build a Worksheet
            </Link>
          </div>
        </div>

        {/* JSON-LD FAQ structured data for rich results */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: FAQS.flatMap(section =>
                section.questions.map(item => ({
                  '@type': 'Question',
                  name: item.q,
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: item.text || item.a,
                  },
                }))
              ),
            }),
          }}
        />
      </main>
      <Footer />
    </>
  );
}
