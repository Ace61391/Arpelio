'use client';
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import { setupEngraving, engraveFingerings, prettyNoteName } from '@/lib/engraveFingerings';
import { INSTRUMENTS, getInstrument } from '@/data/instruments';
import { getInstrumentData } from '@/data/loader';
import { parseNoteName, withTransposeDeclaration } from '@/lib/instrumentPart';
import { generateSheet, presetsFor, newSeedCode, noteName, notesLabel, phraseOf, RHYTHM_LEVELS, MELODY_MOTION, TIME_SIGNATURES } from '@/lib/sightReading';
import { playSheet } from '@/lib/playback';
import { downloadMusicXml, musicXmlFileName } from '@/lib/download';

const NS = 'http://www.w3.org/2000/svg';
const BAR_CHOICES = [4, 8, 12, 16];
const EXERCISE_CHOICES = [1, 2, 3, 4, 5, 6, 8];
const HINTS = [
  { id: 'all', label: 'Every note' },
  { id: 'first', label: 'First time only' },
  { id: 'none', label: 'None' },
];
const NO_SPLIT = []; // one shared empty list: a new [] each render would redraw forever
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
  };
}

const Select = ({ label, value, onChange, children, name }) => (
  <label className="block">
    <span className="block text-xs font-semibold text-[#7a8294] mb-1">{label}</span>
    <select name={name} value={value} onChange={e => onChange(e.target.value)}
      className="w-full border border-[#e5e8ed] rounded-lg px-3 py-2 text-sm text-[#1a1d23] bg-white">
      {children}
    </select>
  </label>
);

export default function SightReadingPage() {
  const [ready, setReady] = useState(false); // settings read from the URL
  const [instrumentId, setInstrumentId] = useState('recorder');
  const [notes, setNotes] = useState([]);
  const [home, setHome] = useState(null);
  const [opts, setOpts] = useState(DEFAULTS);
  const [seed, setSeed] = useState('');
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
  const chart = useMemo(() => chartFor(instrumentId), [instrumentId]);
  const meta = getInstrument(instrumentId);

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
    setSeed(u.seed || newSeedCode());
    setReady(true);
  }, []);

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
  const layoutKey = JSON.stringify([instrumentId, sorted, home, seed, opts]);
  const [split, setSplit] = useState({ key: '', list: [] });
  const splitList = split.key === layoutKey ? split.list : NO_SPLIT;
  const sheet = useMemo(() => {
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
  }, [ready, sorted, home, seed, opts.time, opts.bars, opts.exercises, opts.rhythm, opts.leap, opts.tempo, chart, meta, splitList]);

  // keep the address bar in step with the sheet, so the link reproduces it
  const shareUrl = useMemo(() => {
    if (!sheet) return '';
    const q = new URLSearchParams({
      inst: instrumentId, notes: sorted.map(m => noteName(m)).join(','), time: opts.time, bars: opts.bars, ex: opts.exercises,
      rhythm: opts.rhythm, leap: opts.leap, hints: opts.hints, names: opts.names ? '1' : '0', tempo: opts.tempo, code: seed,
    });
    if (home != null) q.set('end', noteName(home));
    return `/sight-reading?${q.toString()}`;
  }, [sheet, instrumentId, sorted, opts, seed, home]);
  useEffect(() => { if (shareUrl) window.history.replaceState(null, '', shareUrl); }, [shareUrl]);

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
      drawPartNames: true, drawMeasureNumbers: opts.exercises === 1, newSystemFromXML: true,
      drawingParameters: 'default',
    });
    const display = { hints: opts.hints, names: opts.names };
    osmd.load(sheet.xml).then(() => {
      if (cancelled) return;
      setupEngraving(osmd, instrumentId, chart.data.fingerings, display);
      const result = engraveFingerings(osmd, {
        instrumentId,
        fingeringFor: n => fingeringByMidi.get(parseNoteName(n)) || null,
        title: `Sight-Reading — ${meta?.name || ''}`,
        instrumentName: `Sheet ${seed}`,
        fingerings: chart.data.fingerings,
        display,
      });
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
  }, [sheet, osmdReady, chart, instrumentId, opts.hints, opts.names, opts.exercises, opts.bars, fingeringByMidi, meta, seed, stopPlayback, splitList, layoutKey]);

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

  const download = () => sheet && downloadMusicXml(
    withTransposeDeclaration(sheet.xml, chart.data.instrument),
    musicXmlFileName(`Sight-Reading ${seed}`, meta?.name));

  const visibleNotes = (chart?.notes || []).filter(n => showAll || notes.includes(n.midi)
    || ((chart.range.low == null || n.midi >= chart.range.low) && (chart.range.high == null || n.midi <= chart.range.high)));
  const activePreset = chart?.presets.find(p => p.notes.length === sorted.length && p.notes.every(m => sorted.includes(m)));
  const instruments = INSTRUMENTS.filter(i => !i.hidden || i.id === instrumentId);

  return (
    <>
      <Nav />
      <main className="px-6 md:px-8 py-8 max-w-[1160px] mx-auto print:p-0 print:max-w-none">
        <div className="no-print mb-6">
          <h1 className="text-3xl font-extrabold text-[#1a1d23] tracking-tight mb-2 flex items-center gap-3 flex-wrap">
            Sight-Reading Builder
            <span className="text-[11px] font-bold uppercase tracking-wide text-accent bg-accent-light rounded px-2 py-1">Beta</span>
          </h1>
          <p className="text-sm text-[#4a5060] max-w-[720px]">
            Tick the notes your students know. You get fresh reading exercises that use only those notes, with fingering
            diagrams you can fade out as they learn. Print a new sheet every lesson, or share the link so the whole class
            gets the same one.
          </p>
        </div>

        <div className="no-print bg-white border border-[#e5e8ed] rounded-2xl p-5 md:p-6 mb-6">
          <div className="grid gap-5 md:grid-cols-[220px_1fr]">
            <Select label="Instrument" value={instrumentId} onChange={changeInstrument} name="instrument">
              {instruments.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
            </Select>
            <div>
              <span className="block text-xs font-semibold text-[#7a8294] mb-1">Quick start</span>
              <div className="flex flex-wrap gap-2">
                {chart?.presets.map(p => (
                  <button key={p.id} data-preset={p.id}
                    onClick={() => { setNotes(p.notes); setHome(null); }}
                    className={`text-xs font-semibold px-3 py-2 rounded-lg border transition-colors ${activePreset?.id === p.id ? 'border-accent bg-accent-light text-accent' : 'border-[#e5e8ed] text-[#4a5060] hover:border-accent'}`}>
                    {p.label}
                    {!/^[A-G♭♯ ]+$/.test(p.label) && (
                      <span className="block font-normal text-[10px] text-[#7a8294]">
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
              <span className="text-xs font-semibold text-[#7a8294]">Notes your students know <span className="font-normal">(tap to add or remove)</span></span>
              <button onClick={() => setShowAll(s => !s)} className="text-xs font-semibold text-accent hover:underline">
                {showAll ? 'Beginner range only' : 'Show full range'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Notes">
              {visibleNotes.map(n => {
                const on = notes.includes(n.midi);
                const name = noteName(n.midi);
                return (
                  <button key={n.midi} data-note={name} aria-pressed={on} onClick={() => toggleNote(n.midi)}
                    className={`min-w-[44px] px-2 py-1.5 rounded-lg border text-sm font-bold transition-colors ${on ? 'bg-accent border-accent text-white' : 'bg-white border-[#e5e8ed] text-[#4a5060] hover:border-accent'}`}>
                    {prettyNoteName(name)}<sub className={`ml-0.5 text-[10px] font-semibold ${on ? 'text-white/80' : 'text-[#9aa1b1]'}`}>{name.match(/-?\d+$/)[0]}</sub>
                  </button>
                );
              })}
            </div>
            {!notes.length && <p className="mt-2 text-sm text-amber-700">Pick at least one note.</p>}
          </div>

          <div className="mt-5 grid gap-4 grid-cols-2 md:grid-cols-6">
            <div className="col-span-2">
              <Select label="Rhythms" value={opts.rhythm} onChange={v => set('rhythm', Number(v))} name="rhythm">
                {RHYTHM_LEVELS.map(r => <option key={r.level} value={r.level}>{r.label}</option>)}
              </Select>
            </div>
            <Select label="Time signature" value={opts.time} onChange={v => set('time', v)} name="time">
              {TIME_SIGNATURES.map(t => <option key={t} value={t}>{t}</option>)}
            </Select>
            <Select label="Melody moves" value={opts.leap} onChange={v => set('leap', Number(v))} name="leap">
              {MELODY_MOTION.map(m => <option key={m.leap} value={m.leap}>{m.label}</option>)}
            </Select>
            <Select label="Bars each" value={opts.bars} onChange={v => set('bars', Number(v))} name="bars">
              {BAR_CHOICES.map(b => <option key={b} value={b}>{b} bars</option>)}
            </Select>
            <Select label="Exercises" value={opts.exercises} onChange={v => set('exercises', Number(v))} name="exercises">
              {EXERCISE_CHOICES.map(x => <option key={x} value={x}>{x}</option>)}
            </Select>
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-4">
            <div>
              <span className="block text-xs font-semibold text-[#7a8294] mb-1">Fingering diagrams</span>
              <div className="inline-flex rounded-lg border border-[#e5e8ed] p-0.5 bg-[#f8f9fb]" role="radiogroup" aria-label="Fingering diagrams">
                {HINTS.map(h => (
                  <button key={h.id} role="radio" aria-checked={opts.hints === h.id} data-hints={h.id} onClick={() => set('hints', h.id)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-md transition-colors ${opts.hints === h.id ? 'bg-white text-accent shadow-sm' : 'text-[#4a5060] hover:text-accent'}`}>
                    {h.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-[#4a5060] pb-1.5">
              <input type="checkbox" checked={opts.names} onChange={e => set('names', e.target.checked)} className="accent-[#4f6df5] w-4 h-4" />
              Note names
            </label>
            <div className="w-40">
              <Select label="End on" value={home ?? ''} onChange={v => setHome(v === '' ? null : Number(v))} name="end">
                <option value="">Lowest note (auto)</option>
                {sorted.map(m => <option key={m} value={m}>{prettyNoteName(noteName(m))}{noteName(m).match(/-?\d+$/)[0]}</option>)}
              </Select>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#eef0f4] flex flex-wrap items-center gap-3">
            <button onClick={() => setSeed(newSeedCode())} disabled={!sheet} data-action="new"
              className="bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-sm font-bold px-5 py-2.5 rounded-lg transition-colors">
              New exercises
            </button>
            <button onClick={() => window.print()} disabled={!stats} data-action="print"
              className="border border-[#d0d4dc] hover:border-accent disabled:opacity-50 text-[#1a1d23] text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors">
              Print / Export PDF
            </button>
            <button onClick={togglePlay} disabled={!stats} data-action="play" aria-pressed={playing}
              className="border border-[#d0d4dc] hover:border-accent disabled:opacity-50 text-[#1a1d23] text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors">
              {playing ? '■ Stop' : '▶ Play'}
            </button>
            <label className="flex items-center gap-2 text-xs text-[#7a8294]">
              Tempo
              <input type="range" min="40" max="160" step="4" value={opts.tempo} onChange={e => set('tempo', Number(e.target.value))} className="w-24" aria-label="Tempo" />
              <span className="font-semibold text-[#4a5060] w-12">♩ = {opts.tempo}</span>
            </label>
            <div className="flex items-center gap-3 ml-auto flex-wrap">
              <button onClick={download} disabled={!sheet} data-download="sheet" className="text-xs font-semibold text-accent hover:underline disabled:opacity-50">Download MusicXML</button>
              <button onClick={copyLink} disabled={!sheet} data-action="copy" className="text-xs font-semibold text-accent hover:underline disabled:opacity-50">{copied ? 'Link copied' : 'Copy link'}</button>
              <label className="flex items-center gap-1.5 text-xs text-[#7a8294]">
                Sheet code
                <input value={seed} onChange={e => setSeed(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12))}
                  aria-label="Sheet code" className="w-20 border border-[#e5e8ed] rounded-md px-2 py-1 font-mono text-xs text-[#1a1d23] tracking-wider" />
              </label>
            </div>
          </div>
          {error && <div className="mt-3 text-sm text-red-600 bg-red-50 rounded-lg px-4 py-2">{error}</div>}
          {sheet && stats && !rendering && (
            <div className="mt-3 text-xs text-[#7a8294]" data-stats>
              {meta?.name} · {opts.exercises} {opts.exercises === 1 ? 'exercise' : 'exercises'} · {stats.notes} notes · {stats.pages} {stats.pages === 1 ? 'page' : 'pages'}
              {sheet?.fifths !== 0 && <> · key signature with {Math.abs(sheet.fifths)} {sheet.fifths > 0 ? 'sharp' : 'flat'}{Math.abs(sheet.fifths) > 1 ? 's' : ''}</>}
            </div>
          )}
        </div>

        {sheet && (
          <div className="score-pages mx-auto mb-6" style={{ maxWidth: 672 }}>
            <div className="overflow-x-auto">
              <div ref={containerRef} style={{ width: 672 }} />
            </div>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
