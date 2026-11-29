// Let the user save MusicXML that the import page holds in memory.

const MUSICXML_MIME = 'application/vnd.recordare.musicxml+xml';

/** "Band Part / Mmrest" + "B♭ Trumpet" -> "Band Part - Mmrest - B♭ Trumpet.musicxml" */
export function musicXmlFileName(title, suffix) {
  const clean = s => String(s || '')
    .replace(/\s*(?:[\\/:*?"<>|\u0000-\u001f]\s*)+/g, ' - ') // characters Windows/macOS reject (one separator per run)
    .replace(/\s+/g, ' ')
    .replace(/^[\s.-]+|[\s.-]+$/g, '');
  const base = [clean(title) || 'Score', clean(suffix)].filter(Boolean).join(' - ');
  return `${base.slice(0, 120)}.musicxml`;
}

/** Text of a standalone MusicXML file (XMLSerializer output has no XML declaration). */
export function musicXmlFileText(xml) {
  const body = String(xml).replace(/^﻿/, '').trimStart();
  return body.startsWith('<?xml') ? body : `<?xml version="1.0" encoding="UTF-8"?>\n${body}`;
}

export function downloadMusicXml(xml, fileName) {
  const url = URL.createObjectURL(new Blob([musicXmlFileText(xml)], { type: MUSICXML_MIME }));
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
