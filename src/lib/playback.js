// Play a sight-reading sheet in the browser: a one-bar count-in before each
// exercise, then the melody at concert pitch with a soft, wind-like tone.
//
//   const stop = playSheet({ exercises, beats, tempo, concertOf, onNote, onEnd })
//
// onNote(i) is called with the index of each note as it starts (across the sheet, in
// the order the notes are engraved; it stays current until the next note), and
// onNote(-1) during each count-in and at the end; stop() halts it.

const freq = midi => 440 * Math.pow(2, (midi - 69) / 12);

export function playSheet({ exercises, beats, tempo, concertOf = m => m, onNote = () => {}, onEnd = () => {} }) {
  const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!Ctx) { onEnd(); return () => {}; }
  const ctx = new Ctx();
  const eighth = 60 / tempo / 2;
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

  const cues = []; // [time, note index or -1]
  let t = ctx.currentTime + 0.15;
  let index = 0;
  for (const ex of exercises) {
    cues.push([t, -1]);
    for (let b = 0; b < beats; b++) click(t + b * eighth * 2, b === 0);
    t += beats * eighth * 2;
    for (const e of ex.bars.flat()) {
      const dur = e.dur * eighth;
      if (!e.rest) {
        tone(t, dur, concertOf(e.midi));
        cues.push([t, index++]);
      }
      t += dur;
    }
  }
  const endAt = t;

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
