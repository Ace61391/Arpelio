// node --test tests/
// Every library entry point the /import page calls on an uploaded file is total:
// malformed, truncated, empty, non-XML or non-MusicXML input gives the documented
// failure value, never a throw. Run with @xmldom (which throws on bad XML) and with
// two stand-ins for a browser DOMParser (which returns a <parsererror> document).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DOMParser as XmlDomParser, XMLSerializer } from '@xmldom/xmldom';
import { prepareForInstrument, noteCounts, withTransposeDeclaration, scoreProblem, cleanScoreText } from '../src/lib/instrumentPart.js';
import { inspectScore, prepareBandPack, bandPackSummary, bandPackZip, bandPackReadme } from '../src/lib/bandPack.js';
import { INSTRUMENTS } from '../src/data/instruments.js';

const data = id => JSON.parse(readFileSync(new URL(`../src/data/${id}.json`, import.meta.url)));
const instruments = INSTRUMENTS.map(i => ({ ...i, ...data(i.id) }));
const VISIBLE7 = ['recorder', 'flute', 'bb-trumpet', 'french-horn', 'trombone', 'euphonium', 'bb-tuba'];
const TRUTH = new URL('../omr/qa/fixtures/truth/', import.meta.url);
const truth = f => readFileSync(new URL(f, TRUTH), 'utf8');

const xmldom = { DOMParser: XmlDomParser, XMLSerializer };
// A browser DOMParser never throws. Firefox: the document's root is <parsererror>.
// Chrome: the root read so far, with a <parsererror> inside it and the partial content after.
// Unlike @xmldom, a browser also rejects characters XML 1.0 forbids (NUL, 0x1A, ...) and
// text after the root element, so the stand-ins do too.
const browserLike = errorDoc => ({
  XMLSerializer,
  DOMParser: class {
    parseFromString(s, type) {
      // eslint-disable-next-line no-control-regex
      if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(s) || /\S/.test(s.slice(s.lastIndexOf('>') + 1))) return new XmlDomParser().parseFromString(errorDoc, type);
      try { return new XmlDomParser({ onError() {} }).parseFromString(s, type); } catch { return new XmlDomParser().parseFromString(errorDoc, type); }
    }
  },
});
const firefox = browserLike('<parsererror xmlns="http://www.mozilla.org/newlayout/xml/parsererror.xml">XML Parsing Error: no root element found<sourcetext>&lt;</sourcetext></parsererror>');
const chrome = browserLike('<score-partwise><parsererror xmlns="http://www.w3.org/1999/xhtml"><h3>This page contains the following errors:</h3><div>error on line 40: Premature end of data</div></parsererror>'
  + '<part-list><score-part id="P1"><part-name>Flute</part-name></score-part></part-list><part id="P1"><measure number="1"><note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration></note><note><pitch><step>D</step></pitch></note></measure></part></score-partwise>');
const DOMS = { xmldom, firefox, chrome };

const head = '<?xml version="1.0" encoding="UTF-8"?>';
const partList = '<part-list><score-part id="P1"><part-name>x</part-name></score-part></part-list>';
const attrs = '<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>';
const score = body => `${head}<score-partwise>${partList}${body}</score-partwise>`;
const src = truth('03_f_major_waltz.musicxml');
const cut = f => src.slice(0, Math.floor(src.length * f));

// [name, xml, expected scoreProblem code]
const CASES = [
  ['empty string', '', 'empty'],
  ['whitespace', '  \n ', 'empty'],
  ['a lone <', '<', 'unreadable'],
  ['plain text', 'Twinkle twinkle little star', 'unreadable'],
  ['cut at 40%', cut(0.4), 'truncated'],
  ['cut at 60%', cut(0.6), 'truncated'],
  ['cut at 90%', cut(0.9), 'truncated'],
  ['cut mid-tag', src.slice(0, src.indexOf('<step>', src.length / 2) + 3), 'truncated'],
  ['XML, not MusicXML', `${head}<html><body><p>hello</p></body></html>`, 'not-partwise'],
  ['score-timewise', `${head}<score-timewise>${partList}<measure number="1"><part id="P1"/></measure></score-timewise>`, 'not-partwise'],
  ['score-partwise, no parts', score(''), 'no-parts'],
  ['a part with no measures', score('<part id="P1"></part>'), 'no-measures'],
  ['notes missing <pitch> children', score(`<part id="P1"><measure number="1">${attrs}<note><pitch></pitch><duration>1</duration><type>quarter</type></note><note><pitch><step>C</step></pitch><duration>1</duration></note><note><pitch><step>H</step><octave>4</octave></pitch><duration>1</duration></note><note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration></note></measure></part>`), 'bad-pitch'],
  ['notes missing <duration>', score(`<part id="P1"><measure number="1">${attrs}<note><pitch><step>C</step><octave>4</octave></pitch><type>quarter</type></note><note><pitch><step>D</step><octave>4</octave></pitch></note></measure></part>`), 'no-duration'],
  ['garbage numbers', score(`<part id="P1"><measure number="1"><attributes><divisions>x</divisions><key><fifths>12</fifths></key><transpose><chromatic>abc</chromatic></transpose></attributes><note><pitch><step>C</step><alter>q</alter><octave>4</octave></pitch><duration>1</duration></note></measure></part>`), null],
];

test('scoreProblem: one documented code per kind of bad file, null for every truth fixture', () => {
  for (const [domName, dom] of Object.entries(DOMS)) {
    for (const [name, xml, code] of CASES) {
      let r;
      assert.doesNotThrow(() => { r = scoreProblem(xml, dom); }, `${domName} ${name}`);
      // the browser stand-ins parse every damaged file to a parsererror document, so truncated stays truncated
      assert.equal(r?.code ?? null, code, `${domName} ${name}`);
      if (r) assert.ok(typeof r.message === 'string' && r.message.endsWith('.'), r.message);
    }
    for (const f of readdirSync(TRUTH).filter(f => f.endsWith('.musicxml'))) assert.equal(scoreProblem(truth(f), dom), null, `${domName} ${f}`);
  }
  assert.equal(scoreProblem(null).code, 'empty');
  assert.equal(scoreProblem(undefined, xmldom).code, 'empty');
});

test('cleanScoreText + scoreProblem: stray bytes after a complete score are trimmed, not reported as truncated', () => {
  const TAIL = [
    ['NUL padding', '\0\0\0\0\0\0\0\0'],
    ['a 0x1A DOS end-of-file byte', '\x1A'],
    ['one stray character', 'x'],
    ['CRLF + spaces + NUL', '\r\n  \n\0'],
  ];
  for (const [domName, dom] of Object.entries(DOMS)) {
    for (const [name, tail] of TAIL) {
      const raw = src + tail;
      const text = cleanScoreText(raw, dom);
      assert.equal(text, src.slice(0, src.lastIndexOf('</score-partwise>') + '</score-partwise>'.length), `${domName} ${name}`);
      assert.equal(scoreProblem(text, dom), null, `${domName} ${name}`);
      assert.equal(scoreProblem(raw, dom), null, `${domName} ${name} (scoreProblem cleans internally)`);
      // a browser cannot read the raw file: the page must render the cleaned text
      if (domName !== 'xmldom') assert.equal(noteCounts(raw, dom), null, `${domName} ${name}`);
      assert.equal(prepareForInstrument(text, data('flute').instrument, data('flute').fingerings, dom).ok, true, `${domName} ${name}`);
    }
    // already valid: returned unchanged, including trailing whitespace/newlines and a trailing comment
    for (const [name, raw] of [['the fixture', src], ['trailing whitespace/newlines', `${src}\n\n  \r\n\t`], ['a trailing comment', `${src}\n<!-- exported by X -->\n`]]) {
      assert.equal(cleanScoreText(raw, dom), raw, `${domName} ${name}`);
      assert.equal(scoreProblem(raw, dom), null, `${domName} ${name}`);
    }
    // a genuinely truncated file is still reported and left unchanged
    assert.equal(cleanScoreText(cut(0.6), dom), cut(0.6));
    assert.equal(scoreProblem(cut(0.6), dom).code, 'truncated', domName);
    assert.equal(scoreProblem(cut(0.6) + '\0\0', dom).code, 'truncated', domName);
    // closing tag present but the body is damaged, junk after it: trimming cannot rescue it
    const damaged = src.replace('<step>', '<step') + 'x';
    assert.equal(cleanScoreText(damaged, dom), damaged, domName);
    assert.equal(scoreProblem(damaged, dom).code, 'truncated', domName);
  }
  assert.equal(cleanScoreText(null), '');
  assert.equal(cleanScoreText('Twinkle'), 'Twinkle');
});

test('scoreProblem: null for valid scores with grace, cue, chord, backup/forward, percussion, whole-measure rest, pickup, 3 parts', () => {
  const n = (p, extra = '') => `<note>${extra}<pitch><step>${p[0]}</step><octave>${p[1]}</octave></pitch><duration>1</duration><type>quarter</type></note>`;
  const m = (num, body, a = '') => `<measure number="${num}"${a}>${body}</measure>`;
  const VALID = [
    ['grace notes (no duration)', score(`<part id="P1">${m(1, `${attrs}<note><grace slash="yes"/><pitch><step>B</step><octave>4</octave></pitch><type>eighth</type></note>${n('C4')}${n('D4')}${n('E4')}${n('F4')}`)}</part>`)],
    ['cue notes', score(`<part id="P1">${m(1, `${attrs}<note><cue/><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><type size="cue">quarter</type></note>${n('D4')}${n('E4')}${n('F4')}`)}</part>`)],
    ['chords', score(`<part id="P1">${m(1, `${attrs}${n('C4')}${n('E4', '<chord/>')}${n('G4', '<chord/>')}${n('D4')}${n('E4')}${n('F4')}`)}</part>`)],
    ['backup/forward (two voices)', score(`<part id="P1">${m(1, `${attrs}${n('C5')}${n('D5')}${n('E5')}${n('F5')}<backup><duration>4</duration></backup><forward><duration>2</duration></forward>${n('C4')}${n('D4')}`)}</part>`)],
    ['unpitched percussion', score(`<part id="P1">${m(1, `<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>percussion</sign></clef></attributes>${'<note><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>1</duration><type>quarter</type></note>'.repeat(4)}`)}</part>`)],
    ['<rest measure="yes">', score(`<part id="P1">${m(1, `${attrs}<note><rest measure="yes"/><duration>4</duration></note>`)}${m(2, `${n('C4')}${n('D4')}${n('E4')}${n('F4')}`)}</part>`)],
    ['a pickup measure', score(`<part id="P1">${m(0, `${attrs}${n('G4')}`, ' implicit="yes"')}${m(1, `${n('C5')}${n('D5')}${n('E5')}${n('F5')}`)}</part>`)],
    ['3 parts', `${head}<score-partwise><part-list>${[1, 2, 3].map(i => `<score-part id="P${i}"><part-name>p${i}</part-name></score-part>`).join('')}</part-list>${[1, 2, 3].map(i => `<part id="P${i}">${m(1, `${attrs}${n('C4')}${n('D4')}${n('E4')}${n('F4')}`)}</part>`).join('')}</score-partwise>`],
  ];
  for (const [domName, dom] of Object.entries(DOMS)) {
    for (const [name, xml] of VALID) {
      assert.equal(scoreProblem(xml, dom), null, `${domName} ${name}`);
      assert.equal(cleanScoreText(xml, dom), xml, `${domName} ${name}`);
    }
  }
});

test('scoreProblem: the no-duration message has no XML jargon', () => {
  const r = scoreProblem(CASES.find(c => c[2] === 'no-duration')[1], xmldom);
  assert.equal(r.message, 'This file has a note with no length, so it cannot be drawn. Export it again from your notation program as MusicXML.');
  assert.doesNotMatch(r.message, /[<>]|duration|engrave/);
});

test('prepareForInstrument: never throws; unreadable input comes back unchanged with ok: false', () => {
  for (const [domName, dom] of Object.entries(DOMS)) {
    for (const [name, xml, code] of CASES) {
      for (const id of VISIBLE7) {
        const d = data(id);
        let r;
        assert.doesNotThrow(() => { r = prepareForInstrument(xml, d.instrument, d.fingerings, dom); }, `${domName} ${name} ${id}`);
        assert.equal(typeof r.ok, 'boolean');
        if (['empty', 'unreadable', 'truncated'].includes(code)) {
          assert.equal(r.ok, false, `${domName} ${name} ${id}`);
          assert.equal(r.error, 'unreadable');
          assert.equal(r.xml, xml);
          assert.equal(r.report.total, 0);
        } else if (code === 'not-partwise') {
          assert.deepEqual([r.ok, r.error, r.xml], [false, 'not-partwise', xml]);
        } else {
          assert.deepEqual([r.ok, r.error], [true, null], `${domName} ${name} ${id}`);
          assert.doesNotMatch(r.xml, /NaN|undefined/, `${domName} ${name} ${id}`);
        }
      }
    }
  }
  assert.deepEqual(prepareForInstrument('<x/>', null, [], xmldom).error, 'no-instrument');
});

test('prepareForInstrument: unreadable pitches are left alone and counted apart, readable ones are moved', () => {
  const xml = CASES.find(c => c[0] === 'notes missing <pitch> children')[1];
  const d = data('bb-trumpet');
  const { xml: out, report, ok } = prepareForInstrument(xml, d.instrument, d.fingerings, xmldom);
  assert.equal(ok, true);
  assert.equal(report.unreadablePitches, 3);
  assert.equal(report.total, 1);
  assert.match(out, /<pitch><\/pitch>|<pitch\/>/);
  assert.match(out, /<pitch><step>C<\/step><\/pitch>/);
  assert.match(out, /<step>H<\/step>/);
  assert.match(out, /<pitch><step>F<\/step><alter>1<\/alter><octave>4<\/octave><\/pitch>/); // E4 concert -> F#4 written
  // a valid file reports zero
  assert.equal(prepareForInstrument(src, d.instrument, d.fingerings, xmldom).report.unreadablePitches, 0);
});

test('noteCounts, withTransposeDeclaration: null / unchanged on unreadable input, never a throw', () => {
  const trumpet = data('bb-trumpet').instrument;
  for (const [domName, dom] of Object.entries(DOMS)) {
    for (const [name, xml, code] of CASES) {
      let counts, declared;
      assert.doesNotThrow(() => { counts = noteCounts(xml, dom); }, `${domName} ${name}`);
      assert.doesNotThrow(() => { declared = withTransposeDeclaration(xml, trumpet, dom); }, `${domName} ${name}`);
      if (['empty', 'unreadable', 'truncated'].includes(code)) {
        assert.equal(counts, null, `${domName} ${name}`);
        assert.equal(declared, xml, `${domName} ${name}`);
      } else {
        assert.equal(typeof counts.pitched, 'number');
        assert.equal(typeof declared, 'string');
      }
    }
  }
});

test('inspectScore and the band pack: never throw; an unreadable file gives valid: false and every part failed', () => {
  for (const [domName, dom] of Object.entries(DOMS)) {
    for (const [name, xml, code] of CASES) {
      let info, pack;
      assert.doesNotThrow(() => { info = inspectScore(xml, dom); }, `${domName} ${name}`);
      assert.doesNotThrow(() => { pack = prepareBandPack(xml, instruments, dom, { title: 'T' }); }, `${domName} ${name}`);
      const readable = !['empty', 'unreadable', 'truncated', 'not-partwise'].includes(code);
      assert.equal(info.valid, readable, `${domName} ${name}`);
      if (!readable) {
        assert.deepEqual([info.parts, info.sourcePart], [[], null]);
        assert.match(info.warnings[0], /not a readable MusicXML/);
        assert.ok(pack.parts.length > 0 && pack.parts.every(p => !p.ok && p.error), `${domName} ${name}`);
        assert.equal(pack.empty, false);
      }
      assert.doesNotThrow(() => { bandPackSummary(pack); bandPackReadme(pack); bandPackZip(pack); }, `${domName} ${name}`);
    }
  }
});
