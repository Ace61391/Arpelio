// Which of the chart data's practice tips and common errors a generated note or
// scale page may print.
//
//   printableTips(fingering)  -> { tips: ['Keep D# key up.'], errors: [...], dropped: [{ field, index, sentence, topics }] }
//   tipTopics('Fourth partial of open series.') -> ['harmonic-partial']
//
// pedagogy.practice_tips and pedagogy.common_errors mix fingering facts with
// statements the Music Specialist has ruled out on these pages. Each tip is split
// into sentences; a sentence that matches any topic in NOT_PRINTED is dropped whole,
// the others are kept exactly as written (never rewritten) and rejoined with a
// space. A tip with nothing left is dropped. To change what is printed, edit the
// table below; tests/tips.test.mjs has one forbidden example per topic.

/**
 * Topics never printed. Each row: id, why, patterns (a sentence is dropped if any
 * pattern matches; all case-insensitive except the sharp/flat one).
 */
export const NOT_PRINTED = [
  {
    id: 'harmonic-partial',
    why: 'Harmonic partial numbers, the harmonic series, fundamentals, overtones.',
    patterns: [
      /\bpartials?\b/i, // 'partial 2', '7th partial'; not 'partially' (recorder 'partially uncover hole 7')
      /harmonic series/i,
      /\bfundamental\b/i,
      /\bovertones?\b/i,
    ],
  },
  {
    id: 'intonation',
    why: 'Intonation tendencies and tuning: sharp/flat as a pitch tendency, in/out of tune, tuning notes, tuners, frequencies, slide adjustments for pitch.',
    patterns: [
      /intonation/i,
      /\b(in|out of)[\s-]tune\b/i, // 'in tune', 'in-tune alternate'
      /\btun(ing|er|ed)\b/i,
      /\bA\s?=?\s?440\b/i,
      /\d\s?Hz\b/i,
      // 'very sharp', 'slightly sharper', 'extremely flat'; not a note name ('F sharp', 'B flat') or 'sharp/flat key'
      // (case-sensitive on purpose: the note-name exception needs an upper-case letter)
      /(?<!\b[A-G][\s-])\b([Ss]harp(er|est)?|[Ff]lat(ter|test)?|SHARP|FLAT)\b(?!\s+keys?\b)/,
      /\b(3rd|third|1st|first)\s+(valve\s+)?slide\b/i, // valve-slide extension to correct pitch
      /\bplayed (short|long)\b/i, // trombone position adjusted for pitch
      /\bextend(s|ed|ing)? (the )?slide\b/i, // 'forget to extend slide' (valve slide); not trombone 'full slide extension'
    ],
  },
  {
    id: 'embouchure-air',
    why: 'Embouchure, lips, air and breath advice, overblowing.',
    patterns: [
      /embouchure/i,
      /\blips?\b/i,
      /\bair\b(?!\s+leaks?\b)/i, // 'faster air', 'air stream'; not 'air leaks from poorly covered holes'
      /\bbreath/i,
      /\bbuzz/i,
      /\baperture\b/i,
      /\boverblow(n|ing)?\b/i,
    ],
  },
  {
    id: 'difficulty-level',
    why: 'Easy/hard and level claims, beginner or "first notes learned" claims.',
    patterns: [
      /\bbeginners?\b/i,
      /\bfirst[- ]year\b/i,
      /\beas(y|ier|iest|ily)\b/i,
      /\bhard(er|est)?\b/i,
      /\bdifficult/i,
      /\btricky\b/i,
      /\bchalleng/i,
      /\bcomplex\b/i,
      /\badvanced\b/i,
      /\bintermediate\b/i,
      /\bprofessional\b/i,
      /\bgrade \d/i,
      /\b(taught|learn|learns|learned|learnt)\b/i, // 'often taught as the very first note', 'first notes learned'
      /\bfirst five\b/i,
    ],
  },
];

/** Topic ids a sentence touches (empty when it may be printed). */
export function tipTopics(sentence) {
  return NOT_PRINTED.filter(t => t.patterns.some(re => re.test(sentence))).map(t => t.id);
}

/**
 * Sentences of a tip, unchanged. Splits after . ! ? followed by space and an
 * upper-case letter, digit or opening quote/bracket ('A=440. Often the second...').
 */
export function tipSentences(text) {
  return String(text ?? '').trim().split(/(?<=[.!?])\s+(?=[A-Z0-9'"‘“(])/).map(x => x.trim()).filter(Boolean);
}

const FIELDS = [['practice_tips', 'tips'], ['common_errors', 'errors']];

/**
 * The printable practice tips and common errors of a chart entry (or of its
 * pedagogy block). Kept sentences are unchanged; pages add their own wording
 * (e.g. "Watch for: " before an error).
 * -> { tips: string[], errors: string[], dropped: [{ field, index, sentence, topics }] }
 */
export function printableTips(fingeringOrPedagogy) {
  const ped = fingeringOrPedagogy?.pedagogy ?? fingeringOrPedagogy ?? {};
  const out = { tips: [], errors: [], dropped: [] };
  for (const [field, key] of FIELDS) {
    (ped[field] || []).forEach((tip, index) => {
      const kept = [];
      for (const sentence of tipSentences(tip)) {
        const topics = tipTopics(sentence);
        if (topics.length) out.dropped.push({ field, index, sentence, topics });
        else kept.push(sentence);
      }
      if (kept.length) out[key].push(kept.join(' '));
    });
  }
  return out;
}
