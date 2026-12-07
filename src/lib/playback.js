// Play a sight-reading sheet in the browser: a one-bar count-in before each
// exercise, then the melody at concert pitch with a soft, wind-like tone.
//
//   const stop = playSheet({ exercises, beats, tempo, concertOf, onNote, onEnd })
//   const stop = playSheet({ ..., voice: 'woodblock', beatClick: true })   rhythm sheets
//   scheduleSheet({ exercises, beats, tempo, ... }) -> { events, cues, end }   (pure: what plays when)
//
// onNote(i) is called with the index of each note as it starts (across the sheet, in
// the order the notes are engraved; it stays current until the next note), and
// onNote(-1) during each count-in and at the end; stop() halts it.
//
// Notes without a midi (rhythm sheets: unpitched) play a short woodblock-like tap
// (900 Hz sine plus a filtered noise burst, about 60 ms), clearly unlike the
// count-in click (square wave, 1320/1760 Hz). A woodblock cannot sustain, so a
// half note and a quarter + quarter rest would sound alike: beatClick adds a soft
// tick on every beat under the exercise. It defaults on when the sheet has
// unpitched notes and off otherwise, so pitched playback is unchanged.

const freq = midi => 440 * Math.pow(2, (midi - 69) / 12);

/**
 * The playback plan, in seconds from `start`. Pure, so it can be tested.
 * -> { events: [{ at, kind: 'count' | 'tone' | 'woodblock' | 'beat', accent?, dur?, midi?, index? }],
 *      cues: [[time, note index or -1]], end }
 * voice: 'auto' (default: pitched notes as tones, unpitched as woodblock) or 'woodblock' (every note).
 * beatClick: true/false; default true only when some note has no midi.
 */
export function scheduleSheet({ exercises, beats, tempo, concertOf = m => m, voice = 'auto', beatClick, start = 0 }) {
  const eighth = 60 / tempo / 2;
  const notesOf = ex => ex.bars.flat();
  const unpitched = exercises.some(ex => notesOf(ex).some(e => !e.rest && e.midi == null));
  const clickBeats = beatClick ?? unpitched;
  const events = [];
  const cues = [];
  let t = start;
  let index = 0;
  for (const ex of exercises) {
    cues.push([t, -1]);
    for (let b = 0; b < beats; b++) events.push({ at: t + b * eighth * 2, kind: 'count', accent: b === 0 });
    t += beats * eighth * 2;
    const exStart = t;
    for (const e of notesOf(ex)) {
      const dur = e.dur * eighth;
      if (!e.rest) {
        if (voice === 'woodblock' || e.midi == null) events.push({ at: t, kind: 'woodblock', dur, index });
        else events.push({ at: t, kind: 'tone', dur, midi: concertOf(e.midi), index });
        cues.push([t, index++]);
      }
      t += dur;
    }
    if (clickBeats) {
      const n = Math.round((t - exStart) / (eighth * 2));
      for (let b = 0; b < n; b++) events.push({ at: exStart + b * eighth * 2, kind: 'beat' });
    }
  }
  return { events, cues, end: t };
}

export function playSheet({ exercises, beats, tempo, concertOf = m => m, onNote = () => {}, onEnd = () => {}, voice = 'auto', beatClick }) {
  const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!Ctx) { onEnd(); return () => {}; }
  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);

  const click = (t, accent) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = accent ? 1760 : 1320;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.06);
  };
  const tone = (t, dur, midi) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = freq(midi);
    const end = t + Math.max(0.08, dur - Math.min(0.08, dur * 0.15)); // a little air between notes
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.28, t + 0.03);
    g.gain.setValueAtTime(0.28, end - 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(g).connect(master);
    o.start(t); o.stop(end + 0.02);
  };
  // woodblock: a 900 Hz sine knock plus a short band-passed noise burst, ~60 ms
  let noise = null;
  const noiseBuffer = () => {
    if (noise) return noise;
    const len = Math.max(1, Math.round(ctx.sampleRate * 0.03));
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noise.getChannelData(0);
    let s = 12345;
    for (let i = 0; i < len; i++) { s = (s * 1103515245 + 12345) >>> 0; d[i] = (s / 2147483648 - 1) * (1 - i / len); }
    return noise;
  };
  const woodblock = (t, level = 0.3) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.07);
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), ng = ctx.createGain();
    n.buffer = noiseBuffer();
    f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 3;
    ng.gain.setValueAtTime(level * 0.6, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
    n.connect(f).connect(ng).connect(master);
    n.start(t); n.stop(t + 0.03);
  };
  // beat tick: soft and high, about a third of the woodblock's level
  const beat = t => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 2400;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.1, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.03);
  };

  const plan = scheduleSheet({ exercises, beats, tempo, concertOf, voice, beatClick, start: ctx.currentTime + 0.15 });
  for (const e of plan.events) {
    if (e.kind === 'count') click(e.at, e.accent);
    else if (e.kind === 'tone') tone(e.at, e.dur, e.midi);
    else if (e.kind === 'woodblock') woodblock(e.at);
    else if (e.kind === 'beat') beat(e.at);
  }
  const { cues } = plan;
  const endAt = plan.end;

  let raf = 0, last = null, stopped = false;
  const tick = () => {
    if (stopped) return;
    const now = ctx.currentTime;
    let current = -1;
    for (const [at, i] of cues) { if (at <= now) current = i; else break; }
    if (current !== last) { last = current; onNote(current); }
    if (now >= endAt) { stop(); return; }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    onNote(-1);
    ctx.close().catch(() => {});
    onEnd();
  }
  return stop;
}
