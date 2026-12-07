'use client';
import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { NOTATION_PROGRAMS } from '@/data/structuredData';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import { setupEngraving, engraveFingerings } from '@/lib/engraveFingerings';
import { INSTRUMENTS, getInstrument } from '@/data/instruments';
import { getInstrumentData } from '@/data/loader';
import { prepareForInstrument, parseNoteName, withTransposeDeclaration } from '@/lib/instrumentPart';
import { downloadMusicXml, musicXmlFileName } from '@/lib/download';

// Score-reading (OMR) service: turns PDFs and photos into MusicXML. See /omr in the repo.
const OMR_URL = (process.env.NEXT_PUBLIC_OMR_URL || '').replace(/\/$/, '');
const OMR_EXTS = ['pdf', 'png', 'jpg', 'jpeg', 'mxl'];

// Put the title and instrument name into the MusicXML so OSMD engraves them on page 1.
function labelPart(xml, title, instrumentName) {
  try {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) return xml;
    const root = doc.documentElement;
    if (title) {
      let mt = root.querySelector(':scope > movement-title');
      const work = root.querySelector(':scope > work');
      if (work) work.remove();
      if (!mt) { mt = doc.createElement('movement-title'); root.insertBefore(mt, root.firstElementChild); }
      mt.textContent = title;
    }
    if (instrumentName) {
      const pn = root.querySelector('part-list > score-part > part-name');
      if (pn) pn.textContent = instrumentName;
    }
    return new XMLSerializer().serializeToString(doc);
  } catch (e) {
    return xml;
  }
}

export default function ImportPage() {
  const [omrBusy, setOmrBusy] = useState(false);
  const [omrInfo, setOmrInfo] = useState(null); // { engine, confidence, warnings }
  const [scoreTitle, setScoreTitle] = useState('');
  const [instrumentId, setInstrumentId] = useState('flute');
  const [xmlContent, setXmlContent] = useState(null);
  const [fileName, setFileName] = useState('');
  const [osmdReady, setOsmdReady] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [rendered, setRendered] = useState(false);
  const [stats, setStats] = useState({ total: 0, matched: 0 });
  const [parts, setParts] = useState([]); // [{id, name}]
  const [activePartId, setActivePartId] = useState(null);
  const [partInstrument, setPartInstrument] = useState({}); // { partId: instrumentId }

  const containerRef = useRef(null);
  const osmdRef = useRef(null);
  const partXmlRef = useRef(null); // the engraved part as MusicXML (written pitch, for download)

  useEffect(() => {
    import('opensheetmusicdisplay').then(mod => {
      osmdRef.current = mod.OpenSheetMusicDisplay;
      setOsmdReady(true);
    }).catch(() => setError('Failed to load notation engine'));
  }, []);

  // A MusicXML text is ready: read its title and parts.
  const loadXmlText = useCallback((text) => {
    setXmlContent(text);
    let title = '', detected = [];
    try {
      const doc = new DOMParser().parseFromString(text, 'application/xml');
      title = (doc.querySelector('work > work-title')?.textContent || doc.querySelector('movement-title')?.textContent || '').trim();
      detected = Array.from(doc.querySelectorAll('part-list > score-part')).map(sp => ({
        id: sp.getAttribute('id'),
        name: (sp.querySelector('part-name')?.textContent || sp.getAttribute('id') || 'Part').trim(),
      }));
    } catch (e) { /* unreadable XML: rendering reports the error */ }
    setScoreTitle(title);
    setParts(detected);      // one part: rendered via the instrument dropdown
    setActivePartId(null);
    setLoading(false);
  }, []);

  // Development-only QA hook: /import?qa=<file in /public>&inst=<instrument id>
  // loads a score without the file picker (used by omr/qa/js/engraving_lint.mjs).
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    const q = new URLSearchParams(window.location.search);
    const file = q.get('qa');
    if (!file || !/^[\w.-]+$/.test(file)) return;
    if (q.get('inst')) setInstrumentId(q.get('inst'));
    fetch('/' + file).then(r => r.text()).then(text => { setFileName(file); loadXmlText(text); });
  }, [loadXmlText]);

  const isMultiPart = parts.length > 1;
  // Which instrument's fingerings to show, and which part to render.
  // Single-part: instrument dropdown + whole file. Multi-part: active part + its chosen instrument.
  const effectiveInstrument = isMultiPart ? (partInstrument[activePartId] || null) : instrumentId;
  const effectivePartId = isMultiPart ? activePartId : null;
  const readyToRender = isMultiPart ? Boolean(activePartId && partInstrument[activePartId]) : Boolean(xmlContent);

  const instData = effectiveInstrument ? getInstrumentData(effectiveInstrument) : null;
  const instMeta = effectiveInstrument ? getInstrument(effectiveInstrument) : null;
  const displayTitle = scoreTitle || fileName.replace(/\.[a-z0-9]+$/i, '');

  // Fingerings keyed by MIDI number, so any spelling of a note (E#, Fb, Cbb...) finds its chart entry.
  const fingeringByMidi = useMemo(() => {
    const map = new Map();
    for (const f of instData?.fingerings || []) {
      const m = parseNoteName(f.note.written);
      if (m != null && !map.has(m)) map.set(m, f);
    }
    return map;
  }, [instData]);

  const handleFileUpload = useCallback(async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // picking the same file again must fire onChange
    if (!file) return;
    setError(null); setLoading(true); setRendered(false); setFileName(file.name);
    setXmlContent(null); setParts([]); setActivePartId(null); setPartInstrument({});
    setOmrInfo(null);
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!OMR_EXTS.includes(ext)) {
      file.text().then(loadXmlText, () => { setError('Failed to read file'); setLoading(false); });
      return;
    }
    // PDF / photo / compressed MusicXML: the score-reading service turns it into MusicXML.
    if (!OMR_URL) {
      setError('Reading PDFs and photos is not switched on here yet. Upload a MusicXML file instead.');
      setLoading(false);
      return;
    }
    setOmrBusy(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch(`${OMR_URL}/convert`, { method: 'POST', body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.detail || 'Could not read this file.');
      setOmrInfo({ engine: json.engine, confidence: json.confidence, warnings: json.warnings || [] });
      loadXmlText(json.musicxml);
    } catch (err) {
      setError(err.message || 'Could not read this file.');
      setLoading(false);
    } finally {
      setOmrBusy(false);
    }
  }, [loadXmlText]);

  // Build a MusicXML string containing only the selected part (for isolation).
  const filterToPart = useCallback((xml, partId) => {
    if (!partId) return xml;
    try {
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      // Remove other <part> elements
      doc.querySelectorAll('score-partwise > part').forEach(p => {
        if (p.getAttribute('id') !== partId) p.remove();
      });
      // Remove other <score-part> entries and any part-group brackets
      doc.querySelectorAll('part-list > score-part').forEach(sp => {
        if (sp.getAttribute('id') !== partId) sp.remove();
      });
      doc.querySelectorAll('part-list > part-group').forEach(pg => pg.remove());
      return new XMLSerializer().serializeToString(doc);
    } catch (err) {
      return xml;
    }
  }, []);

  useEffect(() => {
    if (!xmlContent || !osmdReady || !containerRef.current || !readyToRender) return;
    let cancelled = false;
    setRendered(false);
    const container = containerRef.current;
    container.innerHTML = '';

    const OSMD = osmdRef.current;
    // Paged layout (US Letter): what you see on screen is exactly what prints,
    // one SVG per sheet, with the fingerings drawn inside the engraving.
    const osmd = new OSMD(container, {
      autoResize: false, backend: 'svg',
      pageFormat: 'Letter_P', pageBackgroundColor: '#FFFFFF',
      drawTitle: true, drawSubtitle: false, drawComposer: true,
      drawLyricist: false, drawCredits: false, drawPartNames: true,
      drawMeasureNumbers: true,
      drawingParameters: 'default',
    });

    // Single-line concert-pitch file: rewrite it as a proper part for the chosen
    // instrument (written pitch, playable octave, its clef, readable key).
    let xmlToLoad = isMultiPart ? filterToPart(xmlContent, effectivePartId) : xmlContent;
    let partReport = null;
    if (!isMultiPart && instData) {
      try {
        const prepared = prepareForInstrument(xmlToLoad, instData.instrument, instData.fingerings);
        xmlToLoad = prepared.xml;
        partReport = prepared.report;
      } catch (e) { console.warn('Instrument preparation failed:', e); }
    }
    // Title and instrument name engraved on the page, like a real part
    xmlToLoad = labelPart(xmlToLoad, displayTitle, instMeta?.name);
    partXmlRef.current = xmlToLoad;

    osmd.load(xmlToLoad).then(() => {
      if (cancelled) return;

      setupEngraving(osmd, effectiveInstrument, instData?.fingerings);
      if (process.env.NODE_ENV !== 'production') window.__arpelioOsmd = osmd; // dev-only QA hook (engraving lint)
      const { total, matched, pages } = engraveFingerings(osmd, {
        instrumentId: effectiveInstrument,
        fingeringFor: note => fingeringByMidi.get(parseNoteName(note)) || null,
        title: displayTitle,
        fingerings: instData?.fingerings,
        instrumentName: instMeta?.name,
      });

      if (cancelled) return;
      setStats({ total, matched, octaves: partReport?.octaves || 0, undid: partReport?.undidFileTransposition || false, pages });
      setRendered(true);
    }).catch(err => {
      console.error('OSMD error:', err);
      if (!cancelled) setError('Could not render this file. Make sure it is valid, uncompressed MusicXML (.xml or .musicxml).');
    });

    return () => { cancelled = true; };
  }, [xmlContent, osmdReady, effectiveInstrument, effectivePartId, isMultiPart, readyToRender, filterToPart, fingeringByMidi, instData, instMeta, displayTitle]);

  // Print CSS (globals.css) hides the page chrome and prints one engraved page per sheet,
  // so the button and the browser's own Print command give the same result.
  const handleExport = () => window.print();
  // The score exactly as uploaded / read from the PDF or photo (concert pitch)...
  const cameViaOmr = OMR_EXTS.includes((fileName.split('.').pop() || '').toLowerCase());
  const downloadOriginal = () => downloadMusicXml(xmlContent, musicXmlFileName(displayTitle, cameViaOmr ? 'as read' : 'original'));
  // ...and the part as engraved here: transposed, octave-fitted, in the instrument's clef,
  // declared as a transposing part so notation programs play it at the right pitch.
  // (A part picked from a full score keeps the transposition its file already declares.)
  const downloadPart = () => downloadMusicXml(
    isMultiPart ? partXmlRef.current : withTransposeDeclaration(partXmlRef.current, instData?.instrument),
    musicXmlFileName(displayTitle, instMeta?.name));

  return (
    <>
      <Nav />
      <main className="px-6 md:px-8 py-8 max-w-[1160px] mx-auto print:p-0 print:max-w-none">
        {/* Page chrome: hidden when printing, so the handout is just the music */}
        <div className="no-print mb-6">
          <h1 className="text-3xl font-extrabold text-[#1a1d23] tracking-tight mb-2">
            Score Import: Add Fingerings to Your Sheet Music
          </h1>
          <p className="text-sm text-[#4a5060]">
            {OMR_URL ? 'Upload' : 'Open'} a concert-pitch score. We transpose it for your instrument and print fingering diagrams under every note — ready to hand to students.
          </p>
          <p className="text-xs text-[#7a8294] mt-2 max-w-[640px]">
            {OMR_URL ? (
              <>Upload MusicXML, a PDF, or a clear, straight-on photo of a single-line part. Photos and PDFs are read automatically and can contain wrong notes. Clarinet and saxophone charts are not available yet. Multi-part scores are shown as written, so pick the fingerings that match the part. Always check a page before handing it out.</>
            ) : (
              <>Export your music as an <strong className="font-semibold">uncompressed</strong> .xml or .musicxml file from {NOTATION_PROGRAMS} (in MuseScore, choose &ldquo;Uncompressed MusicXML&rdquo;). It works for every instrument with a fingering chart on this site. Clarinet and saxophone charts are not available yet. Multi-part scores are shown as written, so pick the fingerings that match the part. Check each page before handing it out.</>
            )}
          </p>
        </div>

        <div className="no-print bg-white border border-[#e5e8ed] rounded-2xl p-6 mb-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start mb-4">
            <label className="flex-1 border-2 border-dashed border-[#d0d4dc] rounded-xl p-6 text-center cursor-pointer hover:border-accent hover:bg-accent-light/30 transition-all">
              <input type="file" accept={OMR_URL ? '.xml,.musicxml,.mxl,.pdf,.png,.jpg,.jpeg' : '.xml,.musicxml'} onChange={handleFileUpload} className="hidden" />
              <div className="text-sm font-semibold text-[#4a5060]">
                {omrBusy ? 'Reading the music… this can take up to a minute per page' : (fileName || (OMR_URL ? 'Click to upload a score' : 'Click to choose a MusicXML file'))}
              </div>
              <div className="text-xs text-[#6b7385] mt-1">
                {OMR_URL
                  ? 'MusicXML (.xml, .musicxml, .mxl), a PDF, or a clear photo of a single-line part'
                  : `Uncompressed .musicxml or .xml from ${NOTATION_PROGRAMS}`}
              </div>
            </label>
            {rendered && (
              <div className="flex flex-col gap-2 sm:w-56">
                <button onClick={handleExport}
                  className="bg-accent hover:bg-accent-hover text-white text-sm font-bold px-6 py-3 rounded-lg transition-colors whitespace-nowrap">
                  Print / Export PDF
                </button>
                <button onClick={downloadPart} data-download="part"
                  className="border border-[#d0d4dc] hover:border-accent text-[#1a1d23] text-xs font-semibold px-4 py-2 rounded-lg transition-colors text-left">
                  Download {instMeta?.shortName || 'part'} part (MusicXML)
                  <span className="block font-normal text-[#7a8294]">Transposed, ready for {NOTATION_PROGRAMS}</span>
                </button>
                <button onClick={downloadOriginal} data-download="original"
                  className="border border-[#d0d4dc] hover:border-accent text-[#1a1d23] text-xs font-semibold px-4 py-2 rounded-lg transition-colors text-left">
                  {/* "As read" and "misread" only make sense when the score came through PDF/photo reading (OMR). */}
                  {cameViaOmr ? (
                    <>
                      Download score as read (MusicXML)
                      <span className="block font-normal text-[#7a8294]">Concert pitch: fix any misread notes, then upload again</span>
                    </>
                  ) : (
                    <>
                      Download original score (MusicXML)
                      <span className="block font-normal text-[#7a8294]">Concert pitch, as you opened it</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {OMR_URL && (
            <p className="text-[11px] text-[#6b7385] -mt-2 mb-4">
              PDF and photo reading uses the open-source engines{' '}
              <a className="underline" href="https://github.com/Audiveris/audiveris" target="_blank" rel="noopener noreferrer">Audiveris</a> and{' '}
              <a className="underline" href="https://github.com/liebharc/homr" target="_blank" rel="noopener noreferrer">homr</a>{' '}
              (AGPL-3.0, run unmodified; source code at those links).
            </p>
          )}

          {omrInfo && omrInfo.engine && (
            <div className={`text-xs rounded-lg px-3 py-2 mb-4 ${omrInfo.confidence < 0.6 || omrInfo.warnings.length ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-[#f4f6f9] text-[#4a5060]'}`}>
              Read from your {fileName.toLowerCase().endsWith('.pdf') ? 'PDF' : 'image'} automatically. Compare it with the original before printing: wrong notes are possible.
              {omrInfo.warnings.map((w, i) => <div key={i} className="mt-1 font-semibold">{w}</div>)}
            </div>
          )}

          {/* Single-part file: simple instrument picker (concert-pitch mode) */}
          {xmlContent && !isMultiPart && (
            <div className="max-w-xs">
              <label className="block text-xs font-semibold text-[#7a8294] mb-1">Instrument (we transpose from concert pitch)</label>
              <select value={instrumentId} onChange={e => setInstrumentId(e.target.value)}
                className="w-full border border-[#e5e8ed] rounded-lg px-3 py-2 text-sm text-[#1a1d23] bg-white">
                {INSTRUMENTS.filter(i => !i.hidden).map(inst => (
                  <option key={inst.id} value={inst.id}>{inst.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Multi-part score: clean part list, each row picks its own fingerings */}
          {isMultiPart && (
            <div>
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-sm font-bold text-[#1a1d23]">{parts.length} parts in your score</span>
                <span className="text-xs text-[#6b7385]">— pick the fingerings for any part to view it (shown as written, no transposition)</span>
              </div>
              <div className="flex flex-col gap-1.5 mt-3">
                {parts.map(p => {
                  const chosen = partInstrument[p.id];
                  const isActive = activePartId === p.id;
                  return (
                    <div key={p.id}
                      className={`flex items-center gap-3 rounded-lg border px-3 py-2 transition-all ${
                        isActive ? 'border-accent bg-accent-light/40' : 'border-[#e5e8ed] bg-white'
                      }`}>
                      <i className={`text-lg ${chosen ? 'text-accent' : 'text-[#c8ccd4]'}`}>
                        {chosen ? '●' : '○'}
                      </i>
                      <span className="text-sm font-semibold text-[#1a1d23] flex-1 min-w-0 truncate">{p.name}</span>
                      <select
                        value={chosen || ''}
                        onChange={e => {
                          const inst = e.target.value || undefined;
                          setPartInstrument(prev => {
                            const next = { ...prev };
                            if (inst) next[p.id] = inst; else delete next[p.id];
                            return next;
                          });
                          if (inst) setActivePartId(p.id);
                          else if (activePartId === p.id) setActivePartId(null);
                        }}
                        className="border border-[#e5e8ed] rounded-md px-2 py-1.5 text-xs text-[#1a1d23] bg-white w-44">
                        <option value="">Choose fingerings…</option>
                        {INSTRUMENTS.filter(i => !i.hidden).map(inst => (
                          <option key={inst.id} value={inst.id}>{inst.name}</option>
                        ))}
                      </select>
                      {chosen && !isActive && (
                        <button onClick={() => setActivePartId(p.id)}
                          className="text-xs font-semibold text-accent hover:underline whitespace-nowrap">
                          View
                        </button>
                      )}
                      {isActive && <span className="text-xs font-semibold text-accent whitespace-nowrap">Viewing</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {error && <div className="mt-3 text-sm text-red-600 bg-red-50 rounded-lg px-4 py-2">{error}</div>}
          {loading && <div className="mt-3 text-sm text-[#7a8294]">Loading…</div>}
          {rendered && (
            <div className="mt-3 text-xs text-[#7a8294]">
              {instMeta?.name} · {stats.matched}/{stats.total} notes matched
              {stats.total > stats.matched && <span className="text-[#6b7385]"> · {stats.total - stats.matched} out of range</span>}
              {!isMultiPart && stats.octaves !== 0 && <span className="text-[#6b7385]"> · moved {Math.abs(stats.octaves)} octave{Math.abs(stats.octaves) > 1 ? 's' : ''} {stats.octaves > 0 ? 'up' : 'down'} to fit the {instMeta?.shortName?.toLowerCase()}</span>}
              {!isMultiPart && stats.undid && <span className="text-[#6b7385]"> · file was written for a transposing instrument; converted</span>}
              <span className="text-[#6b7385]"> · {stats.pages} {stats.pages === 1 ? 'page' : 'pages'}</span>
            </div>
          )}
        </div>

        {readyToRender && (
          // Engraved US Letter pages; each page SVG prints as exactly one sheet.
          <div className="score-pages mx-auto mb-6" style={{ maxWidth: 672 }}>
            <div className="overflow-x-auto">
              <div ref={containerRef} style={{ width: 672 }} />
            </div>
          </div>
        )}

        {!xmlContent && !loading && (
          <div className="text-center py-20 text-[#7a8294]">
            <div className="text-4xl mb-4">🎼</div>
            <p className="text-lg mb-2">{OMR_URL ? 'Upload' : 'Open'} a concert-pitch score to get started</p>
            <p className="text-sm text-[#6b7385]">We handle the transposition — you get a print-ready part with fingerings under each note.</p>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
