// Fake WebAudio for playback tests (not a test file itself): records every node,
// parameter change and start/stop, so a schedule can be compared without sound.
export function installFakeAudio() {
  const log = [];
  let n = 0;
  const param = (id, name) => ({
    value: 0,
    set value(v) { log.push([id, name, '=', v]); },
    get value() { return 0; },
    setValueAtTime: (v, t) => log.push([id, name, 'set', v, +t.toFixed(6)]),
    exponentialRampToValueAtTime: (v, t) => log.push([id, name, 'ramp', v, +t.toFixed(6)]),
  });
  const node = kind => {
    const id = `${kind}${n++}`;
    const o = {
      id,
      connect: x => { log.push([id, 'connect', x.id]); return x; },
      start: t => log.push([id, 'start', +t.toFixed(6)]),
      stop: t => log.push([id, 'stop', +t.toFixed(6)]),
    };
    let type = '';
    Object.defineProperty(o, 'type', { set(v) { type = v; log.push([id, 'type', v]); }, get() { return type; } });
    return o;
  };
  class Ctx {
    constructor() { this.currentTime = 0; this.sampleRate = 44100; this.destination = { id: 'destination' }; }
    createOscillator() { const o = node('osc'); o.frequency = param(o.id, 'frequency'); return o; }
    createGain() { const g = node('gain'); g.gain = param(g.id, 'gain'); return g; }
    createBiquadFilter() { const f = node('filter'); f.frequency = param(f.id, 'frequency'); f.Q = param(f.id, 'Q'); return f; }
    createBufferSource() { return node('noise'); }
    createBuffer(ch, len) { const d = new Float32Array(len); return { getChannelData: () => d, length: len }; }
    close() { return Promise.resolve(); }
  }
  globalThis.window = { AudioContext: Ctx };
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
  return log;
}
