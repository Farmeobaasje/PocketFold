// Plays the emulator's audio ring (stereo s16 at the 3DS DSP rate, in shared wasm memory) and
// resamples it linearly to the AudioContext rate.
// PocketFold 10.14: playback keeps the ring at a steady fill level (64 ms). The picture follows the
// display's refresh, which runs a hair faster or slower than the 3DS clock, so the resampling step
// is adjusted by at most 1% to hold that level (dynamic rate control, as RetroArch does). An underrun
// fades out and starts again from a full cushion instead of clicking; after a stall or fast forward
// the excess is skipped in one step.
const OFF_WRITE = 348;
const OFF_READ = 352;
const TARGET_S = 0.064;
const MAX_S = 0.2;
const MAX_ADJUST = 0.01; // at most 1% faster or slower (17 cents), only ever reached briefly
const KP = 0.02; // per unit of relative level error: settles in about 3 s
const KI = 0.002; // per second and unit of error: learns the steady clock difference in about 10 s
const LEVEL_S = 0.5; // smoothing of the fill level, longer than the 17 ms between emulator frames
const FADE = 1 / 96;

class Gaemboy3DSAudio extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ready = false;
    this.muted = false;
    this.pos = 0;
    this.underruns = 0;
    this.playing = false;
    this.gain = 0;
    this.lastL = 0;
    this.lastR = 0;
    this.level = 0;
    this.integral = 0;
    this.port.onmessage = ({ data }) => {
      if (data.type === 'init') {
        this.i32 = new Int32Array(data.buffer);
        this.i16 = new Int16Array(data.buffer);
        this.base = data.state;
        this.ringPtr = data.ringPtr;
        this.ringFrames = data.ringFrames;
        this.step = data.srcRate / sampleRate;
        this.target = Math.round(TARGET_S * data.srcRate);
        this.maxLag = Math.min(Math.round(MAX_S * data.srcRate), data.ringFrames - 1024);
        this.level = this.target;
        this.ready = true;
      } else if (data.type === 'mute') {
        this.muted = data.muted;
      } else if (data.type === 'stats') {
        this.port.postMessage({ type: 'stats', underruns: this.underruns, levelMs: Math.round(this.level / this.step / sampleRate * 1000),
          adjust: Math.round(this.integral * 100000) / 1000 });
      }
    };
  }

  process(_inputs, outputs) {
    const out = outputs[0];
    const left = out[0];
    const right = out[1] || out[0];
    if (!this.ready) return true;
    const writeIdx = (this.base + OFF_WRITE) >> 2;
    const readIdx = (this.base + OFF_READ) >> 2;
    const write = Atomics.load(this.i32, writeIdx) >>> 0;
    let read = Atomics.load(this.i32, readIdx) >>> 0;
    let avail = (write - read) >>> 0;
    if (avail > this.maxLag) {
      read = (read + (avail - this.target)) >>> 0;
      avail = this.target;
      this.pos = 0;
      this.level = avail;
      this.integral = 0;
    }
    // Smoothed fill level against the target: a proportional part reacts, a slow integral part
    // learns the steady difference between the display and the 3DS clock.
    const q = left.length / sampleRate;
    this.level += (avail - this.level) * Math.min(1, q / LEVEL_S);
    const err = Math.max(-1, Math.min(1, (this.level - this.target) / this.target));
    if (this.playing) this.integral = Math.max(-0.008, Math.min(0.008, this.integral + err * KI * q));
    const step = this.step * (1 + Math.max(-MAX_ADJUST, Math.min(MAX_ADJUST, err * KP + this.integral)));
    if (!this.playing && avail >= this.target) this.playing = true;
    const ring = this.ringPtr >> 1;
    const frames = this.ringFrames;
    for (let i = 0; i < left.length; i++) {
      const idx = Math.floor(this.pos);
      if (this.playing && idx + 1 >= avail) {
        this.playing = false;
        this.underruns++;
      }
      if (this.playing) {
        const frac = this.pos - idx;
        const a = ring + (((read + idx) % frames) * 2);
        const b = ring + (((read + idx + 1) % frames) * 2);
        this.lastL = (this.i16[a] + (this.i16[b] - this.i16[a]) * frac) / 32768;
        this.lastR = (this.i16[a + 1] + (this.i16[b + 1] - this.i16[a + 1]) * frac) / 32768;
        this.pos += step;
        if (this.gain < 1) this.gain = Math.min(1, this.gain + FADE);
      } else if (this.gain > 0) {
        this.gain = Math.max(0, this.gain - FADE);
      }
      const g = this.muted ? 0 : this.gain;
      left[i] = this.lastL * g;
      right[i] = this.lastR * g;
    }
    const consumed = Math.min(Math.floor(this.pos), avail);
    this.pos -= consumed;
    Atomics.store(this.i32, readIdx, (read + consumed) | 0);
    return true;
  }
}

registerProcessor('gaemboy3ds-audio', Gaemboy3DSAudio);
