// What is playing, shared by the tune card, the sheet and the karaoke window: one anthem sounds
// at a time, and each of them can show where the singing has got to.

import { setPrefs } from '@eurth/style';
import type { Performance } from '../anthem/tune.ts';
import { sound, type Sounding } from './sound.ts';

class Playback {
  playing = $state(false);
  paused = $state(false);
  /** The note being sung, by its place in the performance; -1 during the count-in. */
  at = $state(-1);
  /** The beat of the count-in being ticked (from 1), or 0 once the singing has begun. */
  counting = $state(0);
  sung = $state.raw<Performance | null>(null);

  #sounding: Sounding | null = null;
  #frame = 0;

  /** The note being sung, if any. */
  get note() {
    return this.at >= 0 ? (this.sung?.notes[this.at] ?? null) : null;
  }

  start(sung: Performance, from = 0) {
    this.stop();
    // Pressing Play is switching sound on: the footer's switch then says so, and turns it off.
    setPrefs({ sound: true });
    this.sung = sung;
    this.#sounding = sound(sung, from);
    this.playing = true;
    this.paused = false;
    this.#watch();
  }

  #watch() {
    const step = () => {
      const sung = this.sung;
      const sounding = this.#sounding;
      if (!sung || !sounding) return;
      const beat = sounding.beat();
      if (beat >= sung.total + 0.5) return this.stop();
      const first = sung.notes[0]?.start ?? 0;
      const counting = beat < first ? Math.min(sung.countIn.length, Math.max(1, Math.floor(beat) + 1)) : 0;
      if (counting !== this.counting) this.counting = counting;
      let at = this.at;
      if (at >= sung.notes.length || (at >= 0 && sung.notes[at]!.start > beat)) at = -1;
      while (at + 1 < sung.notes.length && sung.notes[at + 1]!.start <= beat) at += 1;
      if (at !== this.at) this.at = at;
      this.#frame = requestAnimationFrame(step);
    };
    this.#frame = requestAnimationFrame(step);
  }

  /** Where the singing has got to, in beats. */
  beat(): number {
    return this.#sounding?.beat() ?? 0;
  }

  pause() {
    if (!this.playing || this.paused) return;
    this.#sounding?.pause();
    this.paused = true;
  }

  resume() {
    if (!this.playing || !this.paused) return;
    this.#sounding?.resume();
    this.paused = false;
  }

  stop() {
    cancelAnimationFrame(this.#frame);
    this.#sounding?.stop();
    this.#sounding = null;
    this.playing = false;
    this.paused = false;
    this.at = -1;
    this.counting = 0;
  }
}

export const playback = new Playback();
