'use client';
// The Sight-Reading Builder, shared by two routes:
//   /sight-reading   mode="notes"   pitched exercises from the notes a class knows, with fingerings
//   /rhythm-reading  mode="rhythm"  rhythm-only exercises on a one-line staff, with counts and an answer key
// Each route's page.js (a server component) renders the heading, intro and explainer around this.
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { setupEngraving, engraveFingerings, prettyNoteName } from '@/lib/engraveFingerings';
import { INSTRUMENTS, getInstrument } from '@/data/instruments';
import { getInstrumentData } from '@/data/loader';
import { parseNoteName, withTransposeDeclaration } from '@/lib/instrumentPart';
import { generateSheet, presetsFor, newSeedCode, noteName, notesLabel, phraseOf, rhythmSheetTitle, RHYTHM_LEVELS, MELODY_MOTION, TIME_SIGNATURES } from '@/lib/sightReading';
import { playSheet } from '@/lib/playback';
import { downloadMusicXml, musicXmlFileName } from '@/lib/download';
import { BTN_PRIMARY, BTN_SECONDARY, LABEL, CHECKBOX, HELP } from '@/components/buttons';

const NS = 'http://www.w3.org/2000/svg';
const BAR_CHOICES = [4, 8, 12, 16];
const EXERCISE_CHOICES = [1, 2, 3, 4, 5, 6, 8];
const HINTS = [
  { id: 'all', label: 'Every note' },
  { id: 'first', label: 'First time only' },
  { id: 'none', label: 'None' },
];
// Rhythm mode: counts under the notes. 'key' (the answer key) is never written to the URL.
// Labels say who the copy is for; the ids (and the URL values) stay none / shown / key.
const COUNTS = [
  { id: 'none', label: 'Student' },
  { id: 'shown', label: 'Practice' },
  { id: 'key', label: 'Answer key' },
];
const PRINT_LABEL = { none: 'Print student copy', shown: 'Print practice copy', key: 'Print answer key' };
const COUNT_FOOTNOTE = 'Numbers in parentheses are counted silently. Say “and” for +.';
const NOTES_KEY = 'arpelio-sr-notes'; // sessionStorage: the last pitched sheet's link, for the mode switch
const NO_SPLIT = []; // one shared empty list: a new [] each render would redraw forever
const VALID_CODE = /^[A-Z0-9]{3,12}$/;
// Rhythm sheets with counts: the count line makes each system taller, so 4 exercises x 8 bars would need a
// second page. A little less note spacing (so every line keeps its 4 bars) and less room between systems and
// above the title fit it on one page. Staff, notes and counts keep their size. Rhythm path only.
const COUNTS_SPACING = { VoiceSpacingAddendVexflow: 1, MinSkyBottomDistBetweenSystems: 1.5, TitleTopDistance: 3 };
const DEFAULTS = { time: '4/4', bars: 8, exercises: 4, rhythm: 1, leap: 2, hints: 'all', names: false, tempo: 80 };

// Everything a sheet needs, from the chart data of one instrument.
function chartFor(id) {
  const data = getInstrumentData(id);
  if (!data) return null;
  const notes = [];
  const seen = new Set();
  for (const f of data.fingerings) {
    const midi = parseNoteName(f.note.written);
    if (midi == null || seen.has(midi)) continue;
    seen.add(midi);
    notes.push({ midi, concert: parseNoteName(f.note.concert) ?? midi, beginner: Boolean(f.pedagogy?.beginner_note), fingering: f });
  }
  notes.sort((a, b) => a.midi - b.midi);
  const r = data.instrument.range || {};
  const range = { low: parseNoteName(r.beginner_low?.written || ''), high: parseNoteName(r.beginner_high?.written || '') };
  return { data, notes, range, presets: presetsFor(id, notes, range) };
}

const defaultNotesFor = chart => (chart.presets.find(p => ['bag', 'first5'].includes(p.id)) || chart.presets[0])?.notes || [];

// Settings <-> URL, so a sheet can be shared and opened again exactly.
function readUrl() {
  const q = new URLSearchParams(window.location.search);
  const num = (k, d) => (q.has(k) && !Number.isNaN(Number(q.get(k))) ? Number(q.get(k)) : d);
  return {
    inst: q.get('inst'),
    notes: q.get('notes') ? q.get('notes').split(/[ ,]+/).map(parseNoteName).filter(m => m != null) : null,
    home: q.get('end') ? parseNoteName(q.get('end')) : null,
    time: TIME_SIGNATURES.includes(q.get('time')) ? q.get('time') : DEFAULTS.time,
    bars: BAR_CHOICES.includes(num('bars')) ? num('bars') : DEFAULTS.bars,
    exercises: EXERCISE_CHOICES.includes(num('ex')) ? num('ex') : DEFAULTS.exercises,
    rhythm: [1, 2, 3, 4].includes(num('rhythm')) ? num('rhythm') : DEFAULTS.rhythm,
    leap: [1, 2, 4].includes(num('leap')) ? num('leap') : DEFAULTS.leap,
    hints: HINTS.some(h => h.id === q.get('hints')) ? q.get('hints') : DEFAULTS.hints,
    names: q.get('names') === '1',
    tempo: Math.min(160, Math.max(40, num('tempo', DEFAULTS.tempo))),
    seed: /^[A-Z0-9]{3,12}$/i.test(q.get('code') || '') ? q.get('code').toUpperCase() : null,
    // an incoming counts=key is read as none: a link never opens the answer key
    counts: q.get('counts') === 'shown' ? 'shown' : 'none',
  };
}

const Select = ({ label, value, onChange, children, name, textCls = 'text-base sm:text-sm' }) => (
  <label className="block">
    <span className={LABEL}>{label}</span>
    <select name={name} value={value} onChange={e => onChange(e.target.value)}
      className={`min-h-11 w-full rounded-lg border border-control bg-white px-3 ${textCls} text-ink`}>
      {children}
    </select>
  </label>
);

// A segmented radiogroup (Fingering diagrams, Counts under the notes). Left/Right arrows move the choice.
function Segmented({ label, options, value, onChange, dataKey }) {
  const onKeyDown = e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = options.findIndex(o => o.id === value);
    const next = options[(i + step + options.length) % options.length];
    onChange(next.id);
    e.currentTarget.querySelector(`[data-${dataKey}="${next.id}"]`)?.focus();
  };
  return (
    <div className={SEG_GROUP} role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {options.map(o => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} tabIndex={value === o.id ? 0 : -1}
          {...{ [`data-${dataKey}`]: o.id }} onClick={() => onChange(o.id)} className={segItem(value === o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

// One segmented-control style (DESIGN-PRINCIPLES 18): Sheet type, Counts under the notes, Fingering diagrams.
// The selected item has a ring as well as colour.
const SEG_GROUP = 'inline-flex flex-wrap rounded-lg border border-control bg-[#f3f4f7] p-0.5';
const segItem = on => `inline-flex items-center justify-center min-h-10 px-4 text-sm font-semibold rounded-md whitespace-nowrap transition-colors ${on ? 'bg-white text-accent ring-1 ring-accent shadow-sm' : 'text-body hover:text-accent'}`;
const switchCls = segItem;
const ROW_LINK = 'inline-flex items-center min-h-11 text-sm font-semibold text-accent hover:underline disabled:opacity-50';

export default function SightReadingBuilder({ mode = 'notes' }) {
  const rhythmMode = mode === 'rhythm';
  const [ready, setReady] = useState(false); // settings read from the URL
  const [instrumentId, setInstrumentId] = useState('recorder');
  const [notes, setNotes] = useState([]);
  const [home, setHome] = useState(null);
  const [opts, setOpts] = useState(DEFAULTS);
  const [counts, setCounts] = useState('none'); // rhythm mode only
  const [notesBack, setNotesBack] = useState(null); // rhythm mode: the last pitched sheet's link in this tab
  const [seed, setSeed] = useState('');
  const [codeInput, setCodeInput] = useState(''); // what is typed in the Sheet code box; seed only takes valid codes
  const [showAll, setShowAll] = useState(false);
  const [osmdReady, setOsmdReady] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState(false);

  const containerRef = useRef(null);
  const osmdClassRef = useRef(null);
  const notePositions = useRef([]);
  const stopRef = useRef(null);

  const set = (k, v) => setOpts(o => ({ ...o, [k]: v }));
  useEffect(() => { setCodeInput(seed); }, [seed]); // a new code from New exercises or the link
  const typeCode = v => {
    const code = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    setCodeInput(code);
    if (VALID_CODE.test(code)) setSeed(code); // an empty or short code is never applied: the sheet and link keep the last good one
  };
  const chart = useMemo(() => chartFor(instrumentId), [instrumentId]);
  const meta = getInstrument(instrumentId);
  const answerKey = rhythmMode && counts === 'key';

  // load settings from the link (or defaults)
  useEffect(() => {
    const u = readUrl();
    const id = u.inst && getInstrumentData(u.inst) && !getInstrument(u.inst)?.hidden ? u.inst : 'recorder';
    const c = chartFor(id);
    const playable = new Set(c.notes.map(n => n.midi));
    const fromUrl = (u.notes || []).filter(m => playable.has(m));
    setInstrumentId(id);
    setNotes(fromUrl.length ? fromUrl : defaultNotesFor(c));
    setHome(u.home != null && fromUrl.includes(u.home) ? u.home : null);
    setOpts({ time: u.time, bars: u.bars, exercises: u.exercises, rhythm: u.rhythm, leap: u.leap, hints: u.hints, names: u.names, tempo: u.tempo });
    setCounts(u.counts);
    if (rhythmMode) { try { setNotesBack(window.sessionStorage.getItem(NOTES_KEY)); } catch { /* storage blocked */ } }
    setSeed(u.seed || newSeedCode());
    setReady(true);
  }, [rhythmMode]);

  useEffect(() => {
    import('opensheetmusicdisplay').then(mod => { osmdClassRef.current = mod.OpenSheetMusicDisplay; setOsmdReady(true); })
      .catch(() => setError('Failed to load the notation engine'));
  }, []);

  const changeInstrument = id => {
    const c = chartFor(id);
    setInstrumentId(id);
    setNotes(defaultNotesFor(c));
    setHome(null);
  };
  const toggleNote = midi => {
    setNotes(ns => (ns.includes(midi) ? ns.filter(m => m !== midi) : [...ns, midi]));
    if (home === midi) setHome(null);
  };

  const sorted = useMemo(() => [...notes].sort((a, b) => a - b), [notes]);
  // Phrases that did not fit on one line, set as 2 + 2 bars on the next drawing.
  // Tied to the settings they were measured for, so any change starts afresh.
  const layoutKey = rhythmMode ? JSON.stringify(['rhythm', seed, opts, counts]) : JSON.stringify([instrumentId, sorted, home, seed, opts]);
  const [split, setSplit] = useState({ key: '', list: [] });
  const splitList = split.key === layoutKey ? split.list : NO_SPLIT;
  const sheet = useMemo(() => {
    if (rhythmMode) {
      if (!ready) return null;
      try {
        return generateSheet({
          rhythmOnly: true, seed,
          time: opts.time, bars: opts.bars, exercises: opts.exercises, rhythm: opts.rhythm, tempo: opts.tempo,
          showCounts: counts !== 'none',
          title: rhythmSheetTitle({ rhythm: opts.rhythm, time: opts.time, answerKey }),
          composer: `Rhythm sheet ${seed} · arpelio.com/rhythm-reading`,
          split: splitList,
        });
      } catch (e) {
        return null;
      }
    }
    if (!ready || !sorted.length || !chart) return null;
    const label = notesLabel(sorted, prettyNoteName);
    try {
      return generateSheet({
        notes: sorted, home: home ?? undefined, seed,
        time: opts.time, bars: opts.bars, exercises: opts.exercises, rhythm: opts.rhythm, leap: opts.leap,
        tempo: opts.tempo, clef: chart.data.instrument.clef === 'bass' ? 'bass' : 'treble',
        title: `Sight-Reading: ${label}`,
        composer: `Sheet ${seed} · arpelio.com`,
        instrumentName: meta?.name || '',
        split: splitList,
      });
    } catch (e) {
      return null;
    }
  }, [rhythmMode, counts, answerKey, ready, sorted, home, seed, opts.time, opts.bars, opts.exercises, opts.rhythm, opts.leap, opts.tempo, chart, meta, splitList]);

  // keep the address bar in step with the sheet, so the link reproduces it
  const shareUrl = useMemo(() => {
    if (!sheet) return '';
    if (rhythmMode) {
      const q = new URLSearchParams({ time: opts.time, rhythm: opts.rhythm, bars: opts.bars, ex: opts.exercises, tempo: opts.tempo, code: seed });
      if (counts === 'shown') q.set('counts', 'shown'); // never 'key': a copied link is never the answer key
      return `/rhythm-reading?${q.toString()}`;
    }
    const q = new URLSearchParams({
      inst: instrumentId, notes: sorted.map(m => noteName(m)).join(','), time: opts.time, bars: opts.bars, ex: opts.exercises,
      rhythm: opts.rhythm, leap: opts.leap, hints: opts.hints, names: opts.names ? '1' : '0', tempo: opts.tempo, code: seed,
    });
    if (home != null) q.set('end', noteName(home));
    return `/sight-reading?${q.toString()}`;
  }, [sheet, rhythmMode, counts, instrumentId, sorted, opts, seed, home]);
  useEffect(() => {
    if (!shareUrl) return;
    window.history.replaceState(null, '', shareUrl);
    if (!rhythmMode) { try { window.sessionStorage.setItem(NOTES_KEY, shareUrl); } catch { /* storage blocked */ } }
  }, [shareUrl, rhythmMode]);

  // The "Sheet type" switch carries the shared settings (not the code: each mode reads codes differently).
  // Back to "Notes and rhythm" restores the instrument and notes used earlier in this tab.
  const switchHrefs = useMemo(() => {
    if (!ready) return { notes: '/sight-reading', rhythm: '/rhythm-reading' };
    const shared = { time: opts.time, rhythm: String(opts.rhythm), bars: String(opts.bars), ex: String(opts.exercises), tempo: String(opts.tempo) };
    const notesQ = new URLSearchParams(rhythmMode && notesBack ? notesBack.split('?')[1] || '' : '');
    notesQ.delete('code');
    for (const [k, v] of Object.entries(shared)) notesQ.set(k, v);
    return {
      notes: rhythmMode ? `/sight-reading?${notesQ.toString()}` : (shareUrl || '/sight-reading'),
      rhythm: rhythmMode ? (shareUrl || '/rhythm-reading') : `/rhythm-reading?${new URLSearchParams(shared).toString()}`,
    };
  }, [ready, rhythmMode, notesBack, opts, shareUrl]);

  const fingeringByMidi = useMemo(() => new Map((chart?.notes || []).map(n => [n.midi, n.fingering])), [chart]);
  const concertOf = useMemo(() => {
    const map = new Map((chart?.notes || []).map(n => [n.midi, n.concert]));
    return m => map.get(m) ?? m;
  }, [chart]);

  const stopPlayback = useCallback(() => { stopRef.current?.(); stopRef.current = null; }, []);

  // engrave
  useEffect(() => {
    if (!sheet || !osmdReady || !containerRef.current || !chart) return;
    let cancelled = false;
    stopPlayback();
    setRendering(true);
    setError(null);
    const container = containerRef.current;
    container.innerHTML = '';
    const OSMD = osmdClassRef.current;
    const osmd = new OSMD(container, {
      autoResize: false, backend: 'svg', pageFormat: 'Letter_P', pageBackgroundColor: '#FFFFFF',
      drawTitle: true, drawSubtitle: false, drawComposer: true, drawLyricist: false, drawCredits: false,
      drawPartNames: !rhythmMode, drawMeasureNumbers: opts.exercises === 1, newSystemFromXML: true,
      drawingParameters: 'default',
    });
    const display = rhythmMode ? { marks: false } : { hints: opts.hints, names: opts.names };
    osmd.load(sheet.xml).then(() => {
      if (cancelled) return;
      let result;
      if (rhythmMode) {
        // no per-note marks (no note names, no fingerings, no red "n/a"); counts are lyrics in the XML
        setupEngraving(osmd, null, [], display);
        if (counts !== 'none') Object.assign(osmd.EngravingRules, COUNTS_SPACING);
        result = engraveFingerings(osmd, {
          instrumentId: null,
          title: `Rhythm Reading — Level ${opts.rhythm}, ${opts.time}${answerKey ? ' (Answer Key)' : ''}`,
          // The title already says (Answer Key): the running header on pages 2+ is title — instrumentName, so
          // the answer key is named there once (DESIGN-PRINCIPLES 21).
          instrumentName: `Sheet ${seed}`,
          display,
          footnote: counts === 'none' ? '' : COUNT_FOOTNOTE,
        });
      } else {
        setupEngraving(osmd, instrumentId, chart.data.fingerings, display);
        result = engraveFingerings(osmd, {
          instrumentId,
          fingeringFor: n => fingeringByMidi.get(parseNoteName(n)) || null,
          title: `Sight-Reading — ${meta?.name || ''}`,
          instrumentName: `Sheet ${seed}`,
          fingerings: chart.data.fingerings,
          display,
        });
      }
      if (cancelled) return;
      // a line holding a single bar of a longer phrase (3 + 1): redraw that phrase as 2 + 2
      const lone = [];
      for (const page of osmd.GraphicSheet.MusicPages) for (const sys of page.MusicSystems) {
        const nums = sys.GraphicalMeasures.map(col => col[0]?.MeasureNumber ?? col[0]?.parentSourceMeasure?.MeasureNumber).filter(n => n != null);
        if (nums.length === 1 && opts.bars > 1) {
          const key = phraseOf(nums[0], opts.bars);
          if (!splitList.includes(key)) lone.push(key);
        }
      }
      if (lone.length) { setSplit({ key: layoutKey, list: [...splitList, ...lone] }); return; }
      notePositions.current = result.notes;
      setStats({ pages: result.pages, notes: result.total, matched: result.matched });
      setRendering(false);
    }).catch(err => {
      console.error(err);
      if (!cancelled) { setError('Could not draw this sheet. Try different settings.'); setRendering(false); }
    });
    return () => { cancelled = true; };
  }, [sheet, osmdReady, chart, instrumentId, rhythmMode, counts, answerKey, opts.hints, opts.names, opts.exercises, opts.bars, opts.rhythm, opts.time, fingeringByMidi, meta, seed, stopPlayback, splitList, layoutKey]);

  useEffect(() => stopPlayback, [stopPlayback]);

  // On a phone, shrink the Letter-size preview to the screen instead of scrolling
  // sideways. The engraving is laid out at 672 px either way; printing ignores this.
  useEffect(() => {
    const fit = () => {
      const el = containerRef.current;
      const room = el?.parentElement?.parentElement?.clientWidth;
      if (el && room) el.style.zoom = room < 672 ? String(room / 672) : '';
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [sheet]);

  // a soft highlight behind the note being played
  const highlight = useCallback(i => {
    document.querySelectorAll('.arpelio-playhead').forEach(el => el.remove());
    const p = notePositions.current[i];
    if (!p) return;
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('class', 'arpelio-playhead');
    r.setAttribute('x', (p.x - 16).toFixed(1));
    r.setAttribute('y', p.top.toFixed(1));
    r.setAttribute('width', '32');
    r.setAttribute('height', (p.bottom - p.top).toFixed(1));
    r.setAttribute('rx', '6');
    r.setAttribute('fill', 'rgba(79, 109, 245, 0.14)'); // accent
    p.svg.insertBefore(r, p.svg.firstChild?.nextSibling || null);
    r.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, []);

  const togglePlay = () => {
    if (playing) { stopPlayback(); return; }
    if (!sheet) return;
    setPlaying(true);
    // rhythm sheets: unpitched notes play as a woodblock, with a soft click on every beat (library default)
    stopRef.current = playSheet({
      exercises: sheet.exercises, beats: Number(opts.time.split('/')[0]), tempo: opts.tempo, concertOf,
      onNote: highlight, onEnd: () => { setPlaying(false); stopRef.current = null; },
    });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard blocked: the address bar has the link */ }
  };

  const download = () => sheet && (rhythmMode
    ? downloadMusicXml(sheet.xml, musicXmlFileName(`Rhythm Reading ${seed}`, { key: 'Answer Key', shown: 'With Counts' }[counts] || ''))
    : downloadMusicXml(
      withTransposeDeclaration(sheet.xml, chart.data.instrument),
      musicXmlFileName(`Sight-Reading ${seed}`, meta?.name)));

  const visibleNotes = (chart?.notes || []).filter(n => showAll || notes.includes(n.midi)
    || ((chart.range.low == null || n.midi >= chart.range.low) && (chart.range.high == null || n.midi <= chart.range.high)));
  const activePreset = chart?.presets.find(p => p.notes.length === sorted.length && p.notes.every(m => sorted.includes(m)));
  const instruments = INSTRUMENTS.filter(i => !i.hidden || i.id === instrumentId);
  const level = RHYTHM_LEVELS.find(r => r.level === opts.rhythm);

  const statsLine = sheet && stats && !rendering && (
    rhythmMode ? (
      <div className="mt-3 text-xs text-muted" data-stats>
        Rhythm only · {opts.exercises} {opts.exercises === 1 ? 'exercise' : 'exercises'} · {stats.notes} notes · {stats.pages} {stats.pages === 1 ? 'page' : 'pages'}
        {counts === 'shown' && ' · counts shown'}
        {counts === 'key' && ' · answer key'}
      </div>
    ) : (
      <div className="mt-3 text-xs text-muted" data-stats>
        {meta?.name} · {opts.exercises} {opts.exercises === 1 ? 'exercise' : 'exercises'} · {stats.notes} notes · {stats.pages} {stats.pages === 1 ? 'page' : 'pages'}
        {sheet?.fifths !== 0 && <> · key signature with {Math.abs(sheet.fifths)} {sheet.fifths > 0 ? 'sharp' : 'flat'}{Math.abs(sheet.fifths) > 1 ? 's' : ''}</>}
      </div>
    )
  );

  return (
    <>
      {/* Full width on phones (no side border or padding of its own) so the longest Rhythms label fits at 16px from 360px up. */}
      <div className="no-print bg-white border-y sm:border border-line sm:rounded-2xl -mx-4 px-4 py-5 sm:mx-0 sm:p-5 md:p-6 mb-6">
        <nav aria-label="Sheet type" className="mb-5">
          <span className={LABEL} aria-hidden="true">Sheet type</span>
          <div className={SEG_GROUP}>
            <Link href={switchHrefs.notes} aria-current={!rhythmMode ? 'page' : undefined} className={switchCls(!rhythmMode)}>Notes and rhythm</Link>
            <Link href={switchHrefs.rhythm} aria-current={rhythmMode ? 'page' : undefined} className={switchCls(rhythmMode)}>Rhythm only</Link>
          </div>
        </nav>

        {!rhythmMode && (
          <>
            <div className="grid gap-5 md:grid-cols-[220px_1fr]">
              <Select label="Instrument" value={instrumentId} onChange={changeInstrument} name="instrument">
                {instruments.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
              </Select>
              <div>
                <span className={LABEL}>Quick start</span>
                <div className="flex flex-wrap gap-2">
                  {chart?.presets.map(p => (
                    <button key={p.id} data-preset={p.id}
                      onClick={() => { setNotes(p.notes); setHome(null); }}
                      // min width on phones: the row then wraps the same way before and after the web font loads (no layout shift)
                      type="button" className={`min-w-[132px] sm:min-w-0 min-h-11 text-sm font-semibold px-3 py-1.5 rounded-lg border transition-colors ${activePreset?.id === p.id ? 'border-accent bg-accent-light text-accent' : 'border-line bg-white text-body hover:border-accent'}`}>
                      {p.label}
                      {!/^[A-G♭♯ ]+$/.test(p.label) && (
                        <span className="block font-normal text-xs text-body">
                          {p.notes.length > 6 ? `${p.notes.length} notes` : p.notes.map(m => prettyNoteName(noteName(m))).join(' ')}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-baseline justify-between gap-3 mb-2 flex-wrap">
                <span className="text-sm font-semibold text-ink">Notes your students know <span className="font-normal text-muted">(tap to add or remove)</span></span>
                <button type="button" onClick={() => setShowAll(s => !s)} className="inline-flex items-center min-h-10 text-sm font-semibold text-accent hover:underline">
                  {showAll ? 'Beginner range only' : 'Show full range'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Notes">
                {visibleNotes.map(n => {
                  const on = notes.includes(n.midi);
                  const name = noteName(n.midi);
                  return (
                    <button key={n.midi} data-note={name} aria-pressed={on} onClick={() => toggleNote(n.midi)}
                      type="button" className={`min-w-11 min-h-10 px-2 rounded-lg border text-sm font-bold transition-colors ${on ? 'bg-accent border-accent text-white' : 'bg-white border-line text-body hover:border-accent'}`}>
                      {prettyNoteName(name)}<sub className={`ml-0.5 text-xs font-semibold ${on ? 'text-white' : 'text-muted'}`}>{name.match(/-?\d+$/)[0]}</sub>
                    </button>
                  );
                })}
              </div>
              {ready && !notes.length && <p className="mt-2 text-sm text-amber-700">Pick at least one note.</p>}
            </div>
          </>
        )}

        {/* One column on phones, so no select cuts its option text ("Steps and skips") */}
        <div className={`${rhythmMode ? '' : 'mt-5 '}grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-6`}>
          <div className="sm:col-span-2 md:col-span-3">
            {/* On phones the field spans the full-bleed card and pads less, so the longest label fits at 16px from 360px up */}
            <Select label="Rhythms" value={opts.rhythm} onChange={v => set('rhythm', Number(v))} name="rhythm" textCls="text-base sm:text-sm max-sm:px-2">
              {RHYTHM_LEVELS.map(r => <option key={r.level} value={r.level}>{rhythmMode ? r.rhythmLabel : r.label}</option>)}
            </Select>
            {rhythmMode && level && <p className={HELP} data-rhythm-description>Level {level.level} of 4. Each level adds to the one before.</p>}
          </div>
          <Select label="Time signature" value={opts.time} onChange={v => set('time', v)} name="time">
            {TIME_SIGNATURES.map(t => <option key={t} value={t}>{t}</option>)}
          </Select>
          {!rhythmMode && (
            <Select label="Melody moves" value={opts.leap} onChange={v => set('leap', Number(v))} name="leap">
              {MELODY_MOTION.map(m => <option key={m.leap} value={m.leap}>{m.label}</option>)}
            </Select>
          )}
          <Select label="Bars each" value={opts.bars} onChange={v => set('bars', Number(v))} name="bars">
            {BAR_CHOICES.map(b => <option key={b} value={b}>{b} bars</option>)}
          </Select>
          <Select label="Exercises" value={opts.exercises} onChange={v => set('exercises', Number(v))} name="exercises">
            {EXERCISE_CHOICES.map(x => <option key={x} value={x}>{x}</option>)}
          </Select>
        </div>

        {rhythmMode ? (
          <div className="mt-4">
            <span className={LABEL} aria-hidden="true">Counts under the notes</span>
            <Segmented label="Counts under the notes" options={COUNTS} value={counts} onChange={setCounts} dataKey="counts" />
            <p className={`${HELP} max-w-prose`}>
              Student: no counts. Practice: counts under every note. Answer key: the same counts, marked Answer Key, for you. The sheet code keeps the rhythms the same.
            </p>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-4">
            <div>
              <span className={LABEL} aria-hidden="true">Fingering diagrams</span>
              <Segmented label="Fingering diagrams" options={HINTS} value={opts.hints} onChange={v => set('hints', v)} dataKey="hints" />
            </div>
            <label className="inline-flex items-center gap-3 min-h-11 text-sm text-ink cursor-pointer">
              <input type="checkbox" checked={opts.names} onChange={e => set('names', e.target.checked)} className={CHECKBOX} />
              Note names
            </label>
            <div className="w-full sm:w-48">
              <Select label="End on" value={home ?? ''} onChange={v => setHome(v === '' ? null : Number(v))} name="end">
                <option value="">Lowest note (auto)</option>
                {sorted.map(m => <option key={m} value={m}>{prettyNoteName(noteName(m))}{noteName(m).match(/-?\d+$/)[0]}</option>)}
              </Select>
            </div>
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-[#eef0f4] flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setSeed(newSeedCode())} disabled={!sheet} data-action="new" className={BTN_PRIMARY}>
            New exercises
          </button>
          <button type="button" onClick={() => window.print()} disabled={!stats} data-action="print" className={BTN_SECONDARY}>
            {rhythmMode ? PRINT_LABEL[counts] : 'Print / Export PDF'}
          </button>
          {rhythmMode ? (
            <button type="button" onClick={togglePlay} disabled={!stats} data-action="play" aria-pressed={playing} aria-label={playing ? 'Stop' : 'Play the rhythm'} className={BTN_SECONDARY}>
              <span aria-hidden="true">{playing ? '■' : '▶'}</span> {playing ? 'Stop' : 'Play'}
            </button>
          ) : (
            <button type="button" onClick={togglePlay} disabled={!stats} data-action="play" aria-pressed={playing} className={BTN_SECONDARY}>
              {playing ? '■ Stop' : '▶ Play'}
            </button>
          )}
          <label className="flex items-center gap-2 min-h-11 text-sm text-muted">
            Tempo
            <input type="range" min="40" max="160" step="4" value={opts.tempo} onChange={e => set('tempo', Number(e.target.value))} className="w-24 h-11 accent-[#3d5be3]" aria-label="Tempo" />
            <span className="font-semibold text-body w-12">♩ = {opts.tempo}</span>
          </label>
          <div className="flex items-center gap-3 ml-auto flex-wrap">
            <button type="button" onClick={download} disabled={!sheet} data-download="sheet" className={ROW_LINK}>Download MusicXML</button>
            <button type="button" onClick={copyLink} disabled={!sheet} data-action="copy" className={ROW_LINK}>{copied ? 'Link copied' : 'Copy link'}</button>
            <label className="flex items-center gap-2 min-h-11 text-sm text-muted">
              Sheet code
              <input value={codeInput} onChange={e => typeCode(e.target.value)} onBlur={() => setCodeInput(seed)}
                aria-label="Sheet code" className="w-28 min-h-11 rounded-lg border border-control bg-white px-2 font-mono text-base text-ink tracking-wider" />
            </label>
          </div>
        </div>
        {error && <div className="mt-3 text-sm text-error bg-error-light rounded-lg px-4 py-2">{error}</div>}
        {/* the stats line's height is kept while a sheet engraves, so the score below does not jump */}
        <div role={rhythmMode ? 'status' : undefined} className="min-h-[28px]">{statsLine}</div>
      </div>

      {/* The score area is on the page from the first paint and keeps at least one Letter page's height
          (at the current fit), so the engraving does not push the explainer and footer down (no layout shift). */}
      {(sheet || !ready) && (
        <div className={`score-pages mx-auto mb-6 ${error ? '' : 'aspect-[672/893.6] print:aspect-auto'}`} style={{ maxWidth: 672 }}>
          <div className="overflow-x-auto">
            <div ref={containerRef} style={{ width: 672 }} />
          </div>
        </div>
      )}
    </>
  );
}
