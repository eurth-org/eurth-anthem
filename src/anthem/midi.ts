// The tune as a Standard MIDI File, for anyone who wants it in a music program: one track with
// the tempo, the time and key signatures, every note as it is sung, and the words as lyric
// events, a syllable to a note. Written by hand: the format is a few dozen bytes of framing.

import type { Anthem } from './generate.ts';
import { keyOf, perform, type Tune } from './tune.ts';

const TICKS = 480;

/** A number in MIDI's variable-length form. */
function vlq(value: number): number[] {
  const out = [value & 0x7f];
  let rest = Math.floor(value / 128);
  while (rest > 0) {
    out.unshift((rest & 0x7f) | 0x80);
    rest = Math.floor(rest / 128);
  }
  return out;
}

const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0) & 0x7f);
const utf8 = (text: string) => [...new TextEncoder().encode(text)];

/**
 * The anthem as a MIDI file. `words` gives, for a stanza, a line and a note, the syllable sung
 * there (or nothing). The count-in bar is left out: the file starts where the singing does.
 */
export function midiFile(anthem: Anthem, tune: Tune, words: (stanza: number, line: number, index: number) => string = () => ''): Uint8Array {
  const sung = perform(anthem, tune);
  const key = keyOf(tune);
  const first = Math.min(...sung.notes.map((n) => n.start), sung.total);
  // A stanza that starts on the upbeat keeps its place in the bar.
  const origin = Math.floor(first / sung.beatsPerBar) * sung.beatsPerBar;
  const at = (beat: number) => Math.round((beat - origin) * TICKS);

  type Event = { tick: number; order: number; bytes: number[] };
  const events: Event[] = [];
  const meta = (tick: number, type: number, data: number[]) => events.push({ tick, order: 0, bytes: [0xff, type, ...vlq(data.length), ...data] });
  meta(0, 0x03, utf8(anthem.title.slice(0, 80)));
  const micros = Math.round(60_000_000 / tune.bpm);
  meta(0, 0x51, [(micros >>> 16) & 255, (micros >>> 8) & 255, micros & 255]);
  meta(0, 0x58, [sung.beatsPerBar, 2, 24, 8]);
  meta(0, 0x59, [key.sharps & 255, 0]);
  // A church organ's reed stop: plain, steady and easy to sing against.
  events.push({ tick: 0, order: 1, bytes: [0xc0, 19] });
  for (const note of sung.notes) {
    const word = words(note.stanza, note.line, note.index);
    if (word !== '') meta(at(note.start), 0x05, utf8(word));
    events.push({ tick: at(note.start), order: 3, bytes: [0x90, note.pitch, 84] });
    // A note lets go a moment early, so that a repeated note is heard twice.
    events.push({ tick: at(note.start + note.dur) - 12, order: 2, bytes: [0x80, note.pitch, 0] });
  }
  events.sort((a, b) => a.tick - b.tick || a.order - b.order);

  const track: number[] = [];
  let now = 0;
  for (const event of events) {
    track.push(...vlq(Math.max(0, event.tick - now)), ...event.bytes);
    now = Math.max(now, event.tick);
  }
  track.push(...vlq(Math.max(0, at(sung.total) - now)), 0xff, 0x2f, 0x00);

  return Uint8Array.from([...ascii('MThd'), ...u32(6), 0, 0, 0, 1, (TICKS >> 8) & 255, TICKS & 255, ...ascii('MTrk'), ...u32(track.length), ...track]);
}
