'use client';
import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { NOTATION_PROGRAMS } from '@/data/structuredData';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import { setupEngraving, engraveFingerings } from '@/lib/engraveFingerings';
import { INSTRUMENTS, getInstrument } from '@/data/instruments';
import { getInstrumentData } from '@/data/loader';
import { prepareForInstrument, parseNoteName, withTransposeDeclaration, noteCounts, scoreProblem, cleanScoreText } from '@/lib/instrumentPart';
import { BTN_PRIMARY, BTN_SECONDARY, LABEL, HELP } from '@/components/buttons';
import { downloadMusicXml, musicXmlFileName } from '@/lib/download';

// Score-reading (OMR) service: turns PDFs and photos into MusicXML. See /omr in the repo.
const OMR_URL = (process.env.NEXT_PUBLIC_OMR_URL || '').replace(/\/$/, '');
const OMR_EXTS = ['pdf', 'png', 'jpg', 'jpeg', 'mxl'];

// Whole-band pack: rows in band score order (the library lists recorder first).
const BAND_ORDER = ['flute', 'bb-trumpet', 'french-horn', 'trombone', 'euphonium', 'bb-tuba', 'recorder'];
const bandRank = id => (BAND_ORDER.includes(id) ? BAND_ORDER.indexOf(id) : BAND_ORDER.length);
// The instruments in a default band pack (no recorder): their names set the pack's title length.
const DL_BTN = 'w-full rounded-lg border border-accent bg-white px-4 py-2 min-h-11 text-left text-sm font-semibold text-accent hover:bg-accent-light transition-colors';
const PACK_NAMES = INSTRUMENTS.filter(i => !i.hidden && i.id !== 'recorder').map(i => i.name);

function saveBlob(data, fileName, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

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
  const [error, setError] = useState(null); // the file itself: unreadable, empty, cut short...
  const [renderError, setRenderError] = useState(null); // the view being engraved; cleared when the view changes
  const [loading, setLoading] = useState(false);
  // What is engraved on screen right now, or null: { key, name, shortName, total, matched, octaves, undid,
  // pages, downloadXml(), downloadName }. The toolbar, stats line and "Download part" read only this,
  // and only while its key is the view being asked for, so they can never describe or save anything else.
  const [shown, setShown] = useState(null);
  const [fileGen, setFileGen] = useState(0); // bumps for every file opened
  const [hasMeasures, setHasMeasures] = useState(false);
  const [parts, setParts] = useState([]); // [{id, name}]
  const [activePartId, setActivePartId] = useState(null);
  const [partInstrument, setPartInstrument] = useState({}); // { partId: instrumentId }
  // Whole-band pack. The library (and its ZIP writer) loads only once a score is open.
  const [bandLib, setBandLib] = useState(null);
  const [BandPartsCard, setBandPartsCard] = useState(null); // the card's component, loaded with the library
  const [pack, setPack] = useState(null);
  const [packBusy, setPackBusy] = useState(false);
  const [packFrom, setPackFrom] = useState(null); // part id the pack is made from (multi-part scores)
  const [packRecorder, setPackRecorder] = useState(false);
  const [packView, setPackView] = useState(null); // id of the pack part shown in the preview
  const [packSaved, setPackSaved] = useState(null); // "Saved {file}." for a few seconds
  const [packError, setPackError] = useState(false); // the pack (or its code) could not be made / loaded
  const [libFailed, setLibFailed] = useState(false);
  const [libAttempt, setLibAttempt] = useState(0);

  const containerRef = useRef(null);
  const osmdRef = useRef(null);
  const entryButtonRef = useRef(null);
  const packTitleRef = useRef(null);
  const viewTitleRef = useRef(null);
  const viewButtonRefs = useRef({});
  const focusViewTitle = useRef(false);
  const focusPackTitle = useRef(false);
  const openWhenLoaded = useRef(false);
  const packGen = useRef(0);
  const xmlRef = useRef(null);
  const savedTimer = useRef(null);

  const closePack = useCallback(() => { setPack(null); setPackView(null); setPackFrom(null); setPackRecorder(false); setPackSaved(null); setPackError(false); }, []);

  useEffect(() => {
    import('opensheetmusicdisplay').then(mod => {
      osmdRef.current = mod.OpenSheetMusicDisplay;
      setOsmdReady(true);
    }).catch(() => setError('Failed to load notation engine'));
  }, []);

  // A MusicXML text is ready: read its title and parts.
  const loadXmlText = useCallback((raw) => {
    // Stray bytes after </score-partwise> (NUL padding, a DOS end-of-file byte) are trimmed first; the cleaned
    // text is what is checked, rendered and transposed.
    const text = cleanScoreText(raw);
    closePack(); // a new file closes the band parts
    // ...and never builds a pack the teacher did not ask for on this file
    openWhenLoaded.current = false;
    setPackBusy(false);
    // A damaged, empty or cut-short file is never rendered and gets no band pack: say what is wrong instead.
    const problem = scoreProblem(text);
    if (problem) {
      setXmlContent(null); setParts([]); setHasMeasures(false); setScoreTitle('');
      setError(problem.message);
      setLoading(false);
      return;
    }
    setError(null);
    setXmlContent(text);
    setFileGen(g => g + 1);
    let title = '', detected = [], measures = false;
    try {
      const doc = new DOMParser().parseFromString(text, 'application/xml');
      title = (doc.querySelector('work > work-title')?.textContent || doc.querySelector('movement-title')?.textContent || '').trim();
      detected = Array.from(doc.querySelectorAll('part-list > score-part')).map(sp => ({
        id: sp.getAttribute('id'),
        name: (sp.querySelector('part-name')?.textContent || sp.getAttribute('id') || 'Part').trim(),
      }));
      measures = Boolean(doc.querySelector('score-partwise > part > measure'));
    } catch (e) { /* unreadable XML: rendering reports the error */ }
    setHasMeasures(measures);
    setScoreTitle(title);
    setParts(detected);      // one part: rendered via the instrument dropdown
    setActivePartId(null);
    setLoading(false);
  }, [closePack]);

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
  // A file with no pitched notes at all (a rhythm sheet, or only rests) has no fingerings to add and nothing to
  // make parts from: it is shown as it is, with no instrument, no transposed part and no band pack.
  const fileCounts = useMemo(() => { try { return xmlContent ? noteCounts(xmlContent) : null; } catch { return null; } }, [xmlContent]);
  const filePitchless = Boolean(fileCounts) && fileCounts.pitched === 0;
  // A band-pack part being viewed: its XML is already transposed, octave-fitted and labelled.
  const packPart = (packView && pack?.parts.find(p => p.id === packView && p.ok && p.total > 0)) || null;
  // Which instrument's fingerings to show, and which part to render.
  // Single-part: instrument dropdown + whole file. Multi-part: active part + its chosen instrument.
  const effectiveInstrument = packPart ? packPart.id : (isMultiPart ? (partInstrument[activePartId] || null) : (filePitchless ? null : instrumentId));
  const effectivePartId = isMultiPart ? activePartId : null;
  const readyToRender = packPart ? Boolean(xmlContent) : (isMultiPart ? Boolean(activePartId && partInstrument[activePartId]) : Boolean(xmlContent));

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
    setError(null); setRenderError(null); setLoading(true); setShown(null); setFileName(file.name);
    openWhenLoaded.current = false; setPackBusy(false);
    setXmlContent(null); setParts([]); setActivePartId(null); setPartInstrument({}); setHasMeasures(false);
    setOmrInfo(null);
    closePack();
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!OMR_EXTS.includes(ext)) {
      file.text().then(loadXmlText, () => { setError('Failed to read file'); setLoading(false); });
      return;
    }
    // PDF / photo / compressed MusicXML: the score-reading service turns it into MusicXML.
    if (!OMR_URL) {
      setError(ext === 'mxl'
        ? 'This is a compressed MusicXML file (.mxl). Export it as uncompressed MusicXML (.musicxml or .xml) and open that.'
        : 'Reading PDFs and photos is not switched on here yet. Upload a MusicXML file instead.');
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
  }, [loadXmlText, closePack]);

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

  // The view being asked for: a new file, a rebuilt pack, another part or instrument all change it.
  const viewKey = [fileGen, packPart ? `pack${pack?.gen}:${packPart.id}` : `inst:${effectiveInstrument}:${effectivePartId}`, displayTitle].join('|');
  // Only what is engraved for this exact view counts as shown.
  const rendered = Boolean(readyToRender && shown && shown.key === viewKey);

  useEffect(() => {
    setShown(null); // whatever was shown before is gone (or about to be replaced)
    setRenderError(null); // a new view: an error about the last one no longer applies
    if (!xmlContent || !osmdReady || !containerRef.current || !readyToRender) return;
    let cancelled = false;
    const container = containerRef.current;
    container.innerHTML = '';
    const fail = err => {
      console.error('OSMD error:', err);
      if (!cancelled) setRenderError('Could not render this file. Make sure it is valid, uncompressed MusicXML (.xml or .musicxml).');
    };

    // Everything that can throw on a damaged file (OSMD's constructor, the part preparation, load() itself,
    // which can throw synchronously) runs inside the promise chain, so every failure reaches the one catch
    // and the error state instead of escaping the effect ("Application error").
    const prepare = () => {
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
      if (packPart) {
        xmlToLoad = packPart.xml;
        partReport = { octaves: packPart.octaveShift };
      } else if (!isMultiPart && instData) {
        try {
          const prepared = prepareForInstrument(xmlToLoad, instData.instrument, instData.fingerings);
          xmlToLoad = prepared.xml;
          partReport = prepared.report;
        } catch (e) { console.warn('Instrument preparation failed:', e); }
      }
      // Title and instrument name engraved on the page, like a real part
      if (!packPart) xmlToLoad = labelPart(xmlToLoad, displayTitle, instMeta?.name);
      const engravedXml = xmlToLoad;
      // No pitched notes (e.g. a rhythm sheet saved from /rhythm-reading): OSMD gives unpitched notes a
      // display pitch, so without this every note would get that pitch's fingering.
      const counts = noteCounts(engravedXml);
      const noPitched = Boolean(counts) && counts.pitched === 0;
      // The file "Download part" saves: the part as engraved here. A pack part is already declared as a
      // transposing part; a part picked from a full score keeps the transposition its file declares.
      const downloadXml = packPart
        ? () => packPart.downloadXml
        : () => (isMultiPart ? engravedXml : withTransposeDeclaration(engravedXml, instData?.instrument));
      const downloadName = packPart ? packPart.filename : musicXmlFileName(displayTitle, instMeta?.name);
      const key = viewKey;
      return { osmd, xmlToLoad, partReport, noPitched, downloadXml, downloadName, key };
    };

    Promise.resolve().then(() => {
      const v = prepare();
      return v.osmd.load(v.xmlToLoad).then(() => v);
    }).then(({ osmd, partReport, noPitched, downloadXml, downloadName, key }) => {
      if (cancelled) return;

      if (noPitched) setupEngraving(osmd, effectiveInstrument, instData?.fingerings || [], { marks: false });
      else setupEngraving(osmd, effectiveInstrument, instData?.fingerings);
      if (process.env.NODE_ENV !== 'production') window.__arpelioOsmd = osmd; // dev-only QA hook (engraving lint)
      const engraveOpts = {
        instrumentId: effectiveInstrument,
        fingeringFor: note => fingeringByMidi.get(parseNoteName(note)) || null,
        title: displayTitle,
        fingerings: instData?.fingerings,
        instrumentName: instMeta?.name,
      };
      if (noPitched) { engraveOpts.fingeringFor = () => null; engraveOpts.display = { marks: false }; }
      const { total, matched, pages } = engraveFingerings(osmd, engraveOpts);

      if (cancelled) return;
      setShown({
        key, name: instMeta?.name, shortName: instMeta?.shortName,
        total: noPitched ? 0 : total, matched: noPitched ? 0 : matched, noPitched,
        octaves: partReport?.octaves || 0, undid: partReport?.undidFileTransposition || false, pages,
        downloadXml, downloadName,
      });
    }).catch(fail);

    return () => { cancelled = true; };
  }, [xmlContent, osmdReady, effectiveInstrument, effectivePartId, isMultiPart, readyToRender, filterToPart, fingeringByMidi, instData, instMeta, displayTitle, packPart, viewKey]);

  // Print CSS (globals.css) hides the page chrome and prints one engraved page per sheet,
  // so the button and the browser's own Print command give the same result.
  const handleExport = () => window.print();
  // The score exactly as uploaded / read from the PDF or photo (concert pitch)...
  const cameViaOmr = OMR_EXTS.includes((fileName.split('.').pop() || '').toLowerCase());
  const downloadOriginal = () => downloadMusicXml(xmlContent, musicXmlFileName(displayTitle, cameViaOmr ? 'as read' : 'original'));
  // ...and the part as engraved here (transposed, octave-fitted, in the instrument's clef, declared as a
  // transposing part). Only ever the file of what is on screen: see `shown`.
  // Outside the band pack the name is made the pack's way (packFileName: ASCII, the instrument never cut off
  // by a long title, and the same name the pack gives this part); the pack's own parts already carry theirs.
  const downloadPart = () => {
    if (!rendered || shown.noPitched) return;
    const name = !packPart && bandLib && shown.name
      ? bandLib.packFileName(displayTitle, shown.name, new Set(), { instrumentNames: [...PACK_NAMES, shown.name] })
      : shown.downloadName;
    downloadMusicXml(shown.downloadXml(), name);
  };

  // ---- whole-band pack
  xmlRef.current = xmlContent;
  useEffect(() => {
    if (!xmlContent || bandLib) return;
    let gone = false;
    Promise.all([import('@/lib/bandPack'), import('./BandPartsCard')]).then(([lib, card]) => {
      if (gone) return;
      setBandLib(lib);
      setBandPartsCard(() => card.default);
      setLibFailed(false);
    }).catch(err => {
      console.error('Band parts could not load:', err);
      if (gone) return;
      setLibFailed(true);
      // Say so only if the teacher has asked for parts; otherwise the entry button stays and a click retries.
      if (openWhenLoaded.current) setPackError(true);
      openWhenLoaded.current = false;
      setPackBusy(false);
    });
    return () => { gone = true; };
  }, [xmlContent, bandLib, libAttempt]);
  const scoreInfo = useMemo(() => (bandLib && xmlContent ? bandLib.inspectScore(xmlContent) : null), [bandLib, xmlContent]);
  const packMultiPart = (scoreInfo?.parts.length || 0) > 1;
  // The entry block: a readable score with at least one measure and some pitched notes (spec 1f).
  // If the band-parts code failed to load it still shows, with the error, so the teacher can try again.
  const showPackEntry = Boolean(xmlContent) && hasMeasures && !filePitchless && (libFailed ? parts.length > 0 : Boolean(scoreInfo?.valid && BandPartsCard));

  const buildPack = useCallback((opts, focusTitle) => {
    if (!bandLib || !xmlContent) return;
    setPackBusy(true);
    setPackError(false);
    const xml = xmlContent;
    // let "Making parts…" paint before the (synchronous) build
    setTimeout(() => {
      try {
        if (xmlRef.current !== xml) return; // another file was opened meanwhile
        const instruments = INSTRUMENTS.filter(i => !i.hidden).map(i => ({ ...i, ...getInstrumentData(i.id) }));
        const next = bandLib.prepareBandPack(xml, instruments, undefined, { title: displayTitle, includeNonBand: opts.recorder, partId: opts.from || undefined });
        next.parts.sort((a, b) => bandRank(a.id) - bandRank(b.id));
        packGen.current += 1;
        setPack({ ...next, gen: packGen.current });
        setPackView(null);
        setPackSaved(null);
        if (focusTitle) focusPackTitle.current = true; // focused once the card has mounted (effect below)
      } catch (err) {
        console.error('Band parts could not be made:', err);
        setPack(null);
        setPackView(null);
        setPackSaved(null);
        setPackError(true);
        requestAnimationFrame(() => entryButtonRef.current?.focus());
      } finally {
        setPackBusy(false);
      }
    }, 0);
  }, [bandLib, xmlContent, displayTitle]);

  // Opening the pack moves focus to its heading, once the card for this build is on the page (spec 1h).
  useEffect(() => {
    if (pack && BandPartsCard && focusPackTitle.current && packTitleRef.current) {
      focusPackTitle.current = false;
      packTitleRef.current.focus();
    }
  }, [pack, BandPartsCard]);

  const openPack = () => {
    if (packBusy) return; // aria-disabled while it builds; the button keeps focus
    if (pack) { packTitleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); packTitleRef.current?.focus({ preventScroll: true }); return; }
    if (!bandLib || !BandPartsCard) {
      // the band-parts code did not load: try again, then build
      openWhenLoaded.current = true;
      setPackError(false);
      setPackBusy(true);
      setLibAttempt(n => n + 1);
      return;
    }
    const from = packFrom || scoreInfo?.parts[0]?.id || null;
    setPackFrom(from);
    buildPack({ from, recorder: packRecorder }, true);
  };
  useEffect(() => {
    if (!openWhenLoaded.current || !bandLib || !BandPartsCard || !scoreInfo) return;
    openWhenLoaded.current = false;
    if (!scoreInfo.valid) { setPackBusy(false); return; }
    const from = scoreInfo.parts[0]?.id || null;
    setPackFrom(from);
    buildPack({ from, recorder: false }, true);
  }, [bandLib, BandPartsCard, scoreInfo, buildPack]);
  const closeBandParts = () => { closePack(); requestAnimationFrame(() => entryButtonRef.current?.focus()); };
  const changePackFrom = id => { setPackFrom(id); buildPack({ from: id, recorder: packRecorder }); };
  const changePackRecorder = on => { setPackRecorder(on); buildPack({ from: packFrom, recorder: on }); };

  const showSaved = name => {
    setPackSaved(`Saved ${name}.`);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setPackSaved(null), 4000);
  };
  useEffect(() => () => clearTimeout(savedTimer.current), []);
  const downloadZip = () => {
    const name = bandLib.packZipFileName(displayTitle);
    saveBlob(bandLib.bandPackZip(pack), name, 'application/zip');
    showSaved(name);
  };
  const downloadPackPart = p => { downloadMusicXml(p.downloadXml, p.filename); showSaved(p.filename); };

  const scrollToPreview = () => document.getElementById('band-part-view')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const viewPackPart = p => {
    if (packView === p.id) { scrollToPreview(); return; }
    setPackView(p.id);
    if (!isMultiPart) setInstrumentId(p.id); // the dropdown agrees with the part on show
    focusViewTitle.current = true;
    requestAnimationFrame(scrollToPreview);
  };
  // once the viewed part is engraved, move focus to the viewing bar
  useEffect(() => {
    if (rendered && packView && focusViewTitle.current) {
      focusViewTitle.current = false;
      viewTitleRef.current?.focus({ preventScroll: true });
    }
  }, [rendered, packView]);
  const backToPack = () => {
    const btn = viewButtonRefs.current[packView];
    btn?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    btn?.focus({ preventScroll: true });
  };

  const packSummary = pack && bandLib ? bandLib.bandPackSummary(pack) : null;
  const viewMeta = packPart ? getInstrument(packPart.id) : null;

  return (
    <>
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 py-8 max-w-[1160px] mx-auto print:p-0 print:max-w-none">
        {/* Page chrome: hidden when printing, so the handout is just the music */}
        <div className="no-print mb-6">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight mb-2">
            Score Import: Add Fingerings to Your Sheet Music
          </h1>
          <p className="text-sm text-body max-w-prose">
            {OMR_URL ? 'Upload' : 'Open'} a concert-pitch score. We transpose it for your instrument and print fingering diagrams under every note — ready to hand to students.
          </p>
          <p className="text-sm text-body mt-2 max-w-prose">
            {OMR_URL ? (
              <>Upload MusicXML, a PDF, or a clear, straight-on photo of a single-line part. Photos and PDFs are read automatically and can contain wrong notes. Clarinet and saxophone charts are not available yet. Multi-part scores are shown as written, so pick the fingerings that match the part. Always check a page before handing it out.</>
            ) : (
              <>Export your music as an <strong className="font-semibold">uncompressed</strong> .xml or .musicxml file from {NOTATION_PROGRAMS} (in MuseScore, choose &ldquo;Uncompressed MusicXML&rdquo;). It works for every instrument with a fingering chart on this site. Clarinet and saxophone charts are not available yet. Multi-part scores are shown as written, so pick the fingerings that match the part. Check each page before handing it out.</>
            )}
          </p>
        </div>

        <div className="no-print bg-white border border-line rounded-2xl p-4 sm:p-6 mb-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start mb-4">
            <label className="relative flex-1 border-2 border-dashed border-[#d0d4dc] rounded-xl p-6 text-center cursor-pointer hover:border-accent hover:bg-accent-light/30 transition-all focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2">
              {/* Visually hidden but in the tab order (sr-only, not display:none); the label shows the focus ring */}
              <input type="file" accept={OMR_URL ? '.xml,.musicxml,.mxl,.pdf,.png,.jpg,.jpeg' : '.xml,.musicxml'} onChange={handleFileUpload} className="sr-only" />
              <div className="text-sm font-semibold text-body">
                {omrBusy ? 'Reading the music… this can take up to a minute per page' : (fileName || (OMR_URL ? 'Click to upload a score' : 'Click to choose a MusicXML file'))}
              </div>
              <div className="text-sm text-muted mt-1">
                {OMR_URL
                  ? 'MusicXML (.xml, .musicxml, .mxl), a PDF, or a clear photo of a single-line part'
                  : `Uncompressed .musicxml or .xml from ${NOTATION_PROGRAMS}`}
              </div>
            </label>
            {rendered && (
              <div className="flex flex-col gap-2 sm:w-72">
                <button type="button" onClick={handleExport} className={BTN_PRIMARY}>
                  Print / Export PDF
                </button>
                {/* No pitched notes: there is no transposed part to save, only the original */}
                {!shown.noPitched && (
                  <button type="button" onClick={downloadPart} data-download="part" className={DL_BTN}>
                    Download {shown.shortName || 'the'} part (MusicXML)
                    <span className="block font-normal text-body">Transposed, ready for {NOTATION_PROGRAMS}</span>
                  </button>
                )}
                <button type="button" onClick={downloadOriginal} data-download="original" className={DL_BTN}>
                  {/* "As read" and "misread" only make sense when the score came through PDF/photo reading (OMR). */}
                  {cameViaOmr ? (
                    <>
                      Download score as read (MusicXML)
                      <span className="block font-normal text-body">Concert pitch: fix any misread notes, then upload again</span>
                    </>
                  ) : (
                    <>
                      Download original score (MusicXML)
                      <span className="block font-normal text-body">Concert pitch, as you opened it</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {OMR_URL && (
            <p className="text-sm text-muted -mt-2 mb-4">
              PDF and photo reading uses the open-source engines{' '}
              <a className="underline" href="https://github.com/Audiveris/audiveris" target="_blank" rel="noopener noreferrer">Audiveris</a> and{' '}
              <a className="underline" href="https://github.com/liebharc/homr" target="_blank" rel="noopener noreferrer">homr</a>{' '}
              (AGPL-3.0, run unmodified; source code at those links).
            </p>
          )}

          {omrInfo && omrInfo.engine && (
            <div className={`text-sm rounded-lg px-3 py-2 mb-4 ${omrInfo.confidence < 0.6 || omrInfo.warnings.length ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-[#f4f6f9] text-body'}`}>
              Read from your {fileName.toLowerCase().endsWith('.pdf') ? 'PDF' : 'image'} automatically. Compare it with the original before printing: wrong notes are possible.
              {omrInfo.warnings.map((w, i) => <div key={i} className="mt-1 font-semibold">{w}</div>)}
            </div>
          )}

          {/* Single-part file: simple instrument picker (concert-pitch mode) */}
          {xmlContent && !isMultiPart && (
            <div className="max-w-sm">
              <label htmlFor="import-instrument" className={LABEL}>Instrument (we transpose from concert pitch)</label>
              <select id="import-instrument" value={filePitchless ? '' : instrumentId} disabled={filePitchless}
                aria-describedby={filePitchless ? 'import-instrument-help' : undefined}
                onChange={e => { setPackView(null); setInstrumentId(e.target.value); }}
                className="min-h-11 w-full rounded-lg border border-control bg-white px-3 text-base text-ink disabled:bg-[#f3f4f7] disabled:text-muted">
                {filePitchless && <option value="">No instrument needed</option>}
                {INSTRUMENTS.filter(i => !i.hidden).map(inst => (
                  <option key={inst.id} value={inst.id}>{inst.name}</option>
                ))}
              </select>
              {filePitchless && <p id="import-instrument-help" className={HELP}>This file has no pitched notes, so there is no instrument to choose.</p>}
            </div>
          )}

          {/* Multi-part score: clean part list, each row picks its own fingerings */}
          {isMultiPart && (
            <div>
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-sm font-bold text-ink">{parts.length} parts in your score</span>
                <span className="text-sm text-muted">— pick the fingerings for any part to view it (shown as written, no transposition)</span>
              </div>
              <div className="flex flex-col gap-1.5 mt-3">
                {parts.map(p => {
                  const chosen = partInstrument[p.id];
                  const isActive = !packView && activePartId === p.id;
                  return (
                    <div key={p.id}
                      className={`flex items-center gap-3 rounded-lg border px-3 py-2 transition-all ${
                        isActive ? 'border-accent bg-accent-light/40' : 'border-line bg-white'
                      }`}>
                      <i className={`text-xl ${chosen ? 'text-accent' : 'text-[#c8ccd4]'}`}>
                        {chosen ? '●' : '○'}
                      </i>
                      <span className="text-sm font-semibold text-ink flex-1 min-w-0 truncate">{p.name}</span>
                      <select
                        value={chosen || ''}
                        onChange={e => {
                          const inst = e.target.value || undefined;
                          setPackView(null);
                          setPartInstrument(prev => {
                            const next = { ...prev };
                            if (inst) next[p.id] = inst; else delete next[p.id];
                            return next;
                          });
                          if (inst) setActivePartId(p.id);
                          else if (activePartId === p.id) setActivePartId(null);
                        }}
                        aria-label={`Fingerings for ${p.name}`}
                        className="min-h-11 rounded-lg border border-control bg-white px-2 text-base sm:text-sm text-ink w-44 max-w-[50%]">
                        <option value="">Choose fingerings…</option>
                        {INSTRUMENTS.filter(i => !i.hidden).map(inst => (
                          <option key={inst.id} value={inst.id}>{inst.name}</option>
                        ))}
                      </select>
                      {chosen && !isActive && (
                        <button type="button" onClick={() => { setPackView(null); setActivePartId(p.id); }}
                          aria-label={`View ${p.name}`}
                          className="inline-flex items-center min-h-11 text-sm font-semibold text-accent hover:underline whitespace-nowrap">
                          View
                        </button>
                      )}
                      {isActive && <span className="text-sm font-semibold text-accent whitespace-nowrap">Viewing</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {(error || renderError) && <div role="alert" data-import-error className="mt-3 text-sm text-error bg-error-light rounded-lg px-4 py-2">{error || renderError}</div>}
          {loading && <div className="mt-3 text-sm text-muted">Loading…</div>}
          {rendered && !shown.noPitched && (
            <div className="mt-3 text-xs text-muted" data-import-stats>
              {shown.name} · {shown.matched}/{shown.total} notes matched
              {shown.total > shown.matched && <span className="text-muted"> · {shown.total - shown.matched} out of range</span>}
              {!isMultiPart && shown.octaves !== 0 && <span className="text-muted"> · moved {Math.abs(shown.octaves)} octave{Math.abs(shown.octaves) > 1 ? 's' : ''} {shown.octaves > 0 ? 'up' : 'down'} to fit the {shown.shortName?.toLowerCase()}</span>}
              {!isMultiPart && shown.undid && <span className="text-muted"> · file was written for a transposing instrument; converted</span>}
              <span className="text-muted"> · {shown.pages} {shown.pages === 1 ? 'page' : 'pages'}</span>
            </div>
          )}
          {rendered && shown.noPitched && (
            <p className="mt-3 text-sm text-body" data-no-pitched>
              This file has no pitched notes, so there are no fingerings to add.
              <span className="text-muted"> · {shown.pages} {shown.pages === 1 ? 'page' : 'pages'}</span>
            </p>
          )}

          {showPackEntry && (
            <div className="mt-5 pt-5 border-t border-[#eef0f4] flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-ink">Parts for the whole band</p>
                <p className="text-sm text-body mt-0.5 max-w-prose">
                  Flute, trumpet, horn, trombone, euphonium and tuba parts from this melody in one step. Everyone plays the same tune in unison or octaves, each part written in its own key, clef and octave. Clarinet and saxophone are not included yet.
                </p>
              </div>
              {/* aria-disabled, not disabled, while it builds: a disabled button drops keyboard focus to <body> */}
              <button type="button" ref={entryButtonRef} onClick={openPack} aria-disabled={packBusy ? 'true' : undefined} aria-busy={packBusy ? 'true' : undefined} data-action="band-pack"
                className={`${BTN_SECONDARY} self-start sm:self-auto ${packBusy ? 'opacity-60 cursor-wait' : ''}`}>
                {packBusy && !pack ? 'Making parts…' : pack ? 'Go to band parts ↓' : 'Make parts for the whole band'}
              </button>
            </div>
          )}
        </div>

        {packError && !pack && showPackEntry && (
          <div role="alert" data-pack-error className="no-print rounded-lg border border-warm bg-warm-light px-4 py-3 text-sm text-ink mb-6">
            Could not make the parts for this score.
          </div>
        )}

        {pack && packSummary && BandPartsCard && (
          <BandPartsCard
            pack={pack} summary={packSummary} busy={packBusy} title={displayTitle} multiPart={packMultiPart} scoreParts={scoreInfo?.parts || []}
            from={packFrom} onFrom={changePackFrom} recorder={packRecorder} onRecorder={changePackRecorder}
            viewing={packView} onView={viewPackPart} onDownloadPart={downloadPackPart} onZip={downloadZip} onClose={closeBandParts}
            saved={packSaved} titleRef={packTitleRef} viewButtonRefs={viewButtonRefs} />
        )}

        {packPart && (
          <div id="band-part-view" className="no-print mx-auto mb-4 max-w-[672px] flex flex-wrap items-center gap-3 rounded-xl border border-accent-border bg-accent-light px-4 py-3">
            <div className="flex-1 min-w-[180px]">
              <h2 ref={viewTitleRef} tabIndex={-1} className="text-base font-extrabold text-ink focus:outline-none">{packPart.name} part</h2>
              <p role="status" aria-live="polite" className="text-xs text-body">
                {rendered
                  ? `${shown.pages} ${shown.pages === 1 ? 'page' : 'pages'} · from the band parts`
                  : `Engraving the ${viewMeta?.shortName || packPart.shortName} part…`}
              </p>
            </div>
            <button type="button" onClick={() => window.print()} disabled={!rendered} data-action="print-pack-part" className={BTN_PRIMARY}>
              Print the {packPart.shortName} part
            </button>
            <button type="button" onClick={backToPack} className="inline-flex items-center min-h-11 text-sm font-semibold text-accent hover:underline">Back to band parts</button>
          </div>
        )}

        {readyToRender && (
          // Engraved US Letter pages; each page SVG prints as exactly one sheet.
          <div className="score-pages mx-auto mb-6" style={{ maxWidth: 672 }}>
            <div className="overflow-x-auto">
              <div ref={containerRef} style={{ width: 672 }} />
            </div>
          </div>
        )}

        {!xmlContent && !loading && (
          <div className="text-center py-20 text-muted">
            <div className="text-4xl mb-4">🎼</div>
            <p className="text-base font-semibold mb-2">{OMR_URL ? 'Upload' : 'Open'} a concert-pitch score to get started</p>
            <p className="text-sm text-muted">We handle the transposition — you get a print-ready part with fingerings under each note.</p>
            <p className="text-sm text-muted mt-2 max-w-[560px] mx-auto">Teaching the whole band? After you open a score you can make a flute, trumpet, horn, trombone, euphonium and tuba part from it in one step.</p>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
