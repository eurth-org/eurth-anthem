// The tune, made audible in the browser: every note is a pair of plain oscillators with a soft
// start and end, scheduled ahead on the Web Audio clock so the timing is exact. No sound files,
// nothing fetched. Where a browser has no Web Audio, the same clock runs silently, so the words
// can still be followed.

import type { Performance } from '../anthem/tune.ts';

export interface Sounding {
  stop(): void;
  pause(): void;
  resume(): void;
  /** Where the singing has got to, in beats from the start of the count-in. */
  beat(): number;
}

let audio: AudioContext | null = null;

const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Starts the anthem sounding from a beat. The caller watches `beat()` and stops it at the end. */
export function sound(sung: Performance, from = 0): Sounding {
  const perBeat = 60 / sung.bpm;
  if (typeof AudioContext === 'undefined') return silent(perBeat, from);
  audio ??= new AudioContext();
  const ctx = audio;
  void ctx.resume();
  const t0 = ctx.currentTime + 0.1;
  const when = (beat: number) => t0 + (beat - from) * perBeat;

  const out = ctx.createGain();
  out.gain.value = 0.9;
  const soften = ctx.createBiquadFilter();
  soften.type = 'lowpass';
  soften.frequency.value = 2600;
  out.connect(soften).connect(ctx.destination);
  const voices: OscillatorNode[] = [];

  const tone = (frequency: number, at: number, length: number, level: number, type: OscillatorType, into: AudioNode) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    const end = at + Math.max(0.1, length - 0.045);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + 0.025);
    gain.gain.setTargetAtTime(level * 0.7, at + 0.03, 0.15);
    gain.gain.setTargetAtTime(0.0001, end, 0.03);
    osc.connect(gain).connect(into);
    osc.start(at);
    osc.stop(end + 0.25);
    voices.push(osc);
  };

  // The count-in: a tick on each beat of the bar before, the first a little higher.
  for (const beat of sung.countIn) {
    if (beat >= from) tone(beat === 0 ? 1320 : 990, when(beat), 0.09, 0.07, 'sine', out);
  }
  for (const note of sung.notes) {
    if (note.start < from) continue;
    const length = note.dur * perBeat;
    tone(hertz(note.pitch), when(note.start), length, 0.2, 'triangle', out);
    tone(hertz(note.pitch) * 2, when(note.start), length, 0.035, 'sine', out);
  }

  return {
    stop() {
      out.disconnect();
      for (const osc of voices) {
        try {
          osc.stop();
        } catch {
          // Already ended.
        }
      }
      void ctx.resume();
    },
    pause: () => void ctx.suspend(),
    resume: () => void ctx.resume(),
    beat: () => from + (ctx.currentTime - t0) / perBeat,
  };
}

/** The same clock with no sound: the karaoke still runs where audio can't. */
function silent(perBeat: number, from: number): Sounding {
  let began = performance.now();
  let held: number | null = null;
  return {
    stop() {},
    pause() {
      held ??= performance.now();
    },
    resume() {
      if (held !== null) began += performance.now() - held;
      held = null;
    },
    beat: () => from + ((held ?? performance.now()) - began) / 1000 / perBeat,
  };
}
