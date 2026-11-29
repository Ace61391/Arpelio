import test from 'node:test';
import assert from 'node:assert/strict';
import { musicXmlFileName, musicXmlFileText } from '../src/lib/download.js';

test('file names are safe on every OS and say what is inside', () => {
  assert.equal(musicXmlFileName('Band Part Mmrest', 'B♭ Trumpet'), 'Band Part Mmrest - B♭ Trumpet.musicxml');
  assert.equal(musicXmlFileName('A/B: "Waltz"?', 'as read'), 'A - B - Waltz - as read.musicxml');
  assert.equal(musicXmlFileName('', 'Flute'), 'Score - Flute.musicxml');
  assert.equal(musicXmlFileName('...', ''), 'Score.musicxml');
  assert.ok(musicXmlFileName('x'.repeat(300), 'Tuba').length <= 130);
});

test('downloaded text is a standalone XML document', () => {
  assert.match(musicXmlFileText('<score-partwise/>'), /^<\?xml version="1.0" encoding="UTF-8"\?>\n<score-partwise\/>/);
  const withDecl = '<?xml version="1.0"?><score-partwise/>';
  assert.equal(musicXmlFileText('\uFEFF' + withDecl), withDecl);
});
