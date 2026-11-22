// The tune: one note for every syllable, written by rule from a seed, the way the words are.
//
// A line of verse already says where its strong and weak beats fall, so the rhythm comes
// straight from the metre: strong syllables on the strong beats of the bar, a line that starts
// weak beginning on an upbeat, the last note of a line held while the singers breathe. The
// pitches are a walk along a major scale that moves mostly by step, leans on the notes of the
// home chord on strong beats, and closes each line on a planned note: the last line on the
// keynote, the second on a note that asks for more. Lines of the same shape share their melody,
// as hymn tunes do, so the tune has something to remember.
//
// Nothing here is taken from a real tune. The same seed gives the same tune.

import type { MoodId } from './bank/types.ts';
import { MOOD_IDS } from './bank/types.ts';
import { makeRandom, type Anthem, type Stanza } from './generate.ts';
import { KIND_PATTERN, LINE_KINDS, type LineKind } from './metre.ts';

/** Two beats to a foot (4/4), or three (3/4): a strong syllable twice as long as a weak one. */
export type Feel = 'duple' | 'triple';

export interface Key {
  id: string;
  label: string;
  /** The keynote, as a MIDI note number. */
  tonic: number;
  /** The keynote's place on the staff: steps of the scale above middle C. */
  step: number;
  /** Sharps in the key signature; flats are negative. */
  sharps: number;
  /** Where the melody lies: above its keynote, or around it. Both stay within a singer's reach. */
  span: 'above' | 'around';
}

export const KEYS: readonly Key[] = [
  { id: 'Bb', label: 'B flat major', tonic: 58, step: -1, sharps: -2, span: 'above' },
  { id: 'C', label: 'C major', tonic: 60, step: 0, sharps: 0, span: 'above' },
  { id: 'D', label: 'D major', tonic: 62, step: 1, sharps: 2, span: 'above' },
  { id: 'Eb', label: 'E flat major', tonic: 63, step: 2, sharps: -3, span: 'around' },
  { id: 'F', label: 'F major', tonic: 65, step: 3, sharps: -1, span: 'around' },
  { id: 'G', label: 'G major', tonic: 67, step: 4, sharps: 1, span: 'around' },
];

/** The lowest and highest note of a melody, in steps of the scale from the keynote (0). */
export const SPANS: Readonly<Record<Key['span'], readonly [number, number]>> = {
  above: [-1, 8],
  around: [-3, 5],
};

export const MIN_BPM = 50;
export const MAX_BPM = 160;

export interface TunePart {
  type: 'verse' | 'chorus';
  kinds: readonly LineKind[];
  /** For each line, one note per syllable of its metre: steps of the scale from the keynote. */
  lines: number[][];
}

export interface Tune {
  key: string;
  feel: Feel;
  /** Quarter notes a minute. */
  bpm: number;
  /** One for the verses of each shape, one for the chorus. */
  parts: TunePart[];
}

export function keyOf(tune: Tune): Key {
  return KEYS.find((k) => k.id === tune.key) ?? KEYS[1]!;
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const mod = (n: number, m: number) => ((n % m) + m) % m;

/** The MIDI note of a step of the scale. */
export function pitchOf(key: Key, degree: number): number {
  return key.tonic + 12 * Math.floor(degree / 7) + MAJOR[mod(degree, 7)]!;
}

/** Where a step of the scale sits on the staff: steps above middle C (the bottom line is 2). */
export function staffStep(key: Key, degree: number): number {
  return key.step + degree;
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SHARPENED = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLATTENED = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

/** "F sharp 4": a note's name, for the words that stand in for the score. */
export function noteName(key: Key, degree: number): string {
  const step = staffStep(key, degree);
  const letter = LETTERS[mod(step, 7)]!;
  const sharp = key.sharps > 0 && SHARPENED.slice(0, key.sharps).includes(letter);
  const flat = key.sharps < 0 && FLATTENED.slice(0, -key.sharps).includes(letter);
  return `${letter}${sharp ? ' sharp' : flat ? ' flat' : ''} ${4 + Math.floor(step / 7)}`;
}

/** A hymn is slow, a march brisk; a pastoral anthem sways in three. */
export function feelFor(mood: MoodId): Feel {
  return mood === 'pastoral' ? 'triple' : 'duple';
}

export function tempoFor(mood: MoodId): number {
  return { solemn: 76, march: 108, hopeful: 96, pastoral: 104 }[mood] ?? 88;
}

// ----------------------------------------------------------------------------------------- rhythm

export interface RhythmNote {
  line: number;
  /** Which syllable of the line. */
  index: number;
  /** Beats (quarter notes) from the start of the stanza's first bar. */
  beat: number;
  dur: number;
  strong: boolean;
}

export interface RhythmRest {
  /** The line it follows. */
  line: number;
  beat: number;
  dur: number;
}

export interface Rhythm {
  beatsPerBar: number;
  notes: RhythmNote[];
  rests: RhythmRest[];
  /** Whole bars, in beats. */
  length: number;
  /** Silent beats before the first note: a line that starts weak begins on the upbeat. */
  lead: number;
  /** Free beats after the last note. */
  tail: number;
}

/**
 * When each syllable of a stanza is sung. Time is counted in slots, a strong one and a weak one
 * to each foot, so a strong syllable always lands on a strong beat; a line is eight slots long,
 * and its last note is held until the next line begins (three beats at most, then a rest).
 */
export function rhythm(kinds: readonly LineKind[], feel: Feel): Rhythm {
  const beatsPerBar = feel === 'duple' ? 4 : 3;
  const barSlots = feel === 'duple' ? 4 : 2;
  const beatOf = (slot: number) => (feel === 'duple' ? slot : Math.floor(slot / 2) * 3 + (slot % 2 ? 2 : 0));
  const patterns = kinds.map((kind) => KIND_PATTERN[kind]);
  const base = patterns[0]?.[0] === 'w' ? barSlots : 0;
  let origin = base;
  let prevEnd = -1;
  const starts: number[] = [];
  for (const pattern of patterns) {
    let start = origin + (pattern[0] === 'w' ? -1 : 0);
    while (start <= prevEnd) {
      start += 2;
      origin += 2;
    }
    starts.push(start);
    prevEnd = start + pattern.length - 1;
    origin = base + Math.ceil((prevEnd + 1 - base) / 4) * 4;
  }

  const notes: RhythmNote[] = [];
  const rests: RhythmRest[] = [];
  patterns.forEach((pattern, line) => {
    const start = starts[line]!;
    for (let index = 0; index < pattern.length; index += 1) {
      const beat = beatOf(start + index);
      const strong = pattern[index] === 'S';
      let dur: number;
      if (index + 1 < pattern.length) dur = beatOf(start + index + 1) - beat;
      else {
        const next = starts[line + 1];
        const gap = next === undefined ? Infinity : beatOf(next) - beat;
        const cap = strong ? Math.min(3, beatsPerBar - (beat % beatsPerBar)) : 1;
        dur = Math.min(gap, cap);
        if (gap !== Infinity && gap > dur) rests.push({ line, beat: beat + dur, dur: gap - dur });
      }
      notes.push({ line, index, beat, dur, strong });
    }
  });
  const last = notes[notes.length - 1];
  const end = last ? last.beat + last.dur : 0;
  const length = Math.ceil(end / beatsPerBar) * beatsPerBar;
  return { beatsPerBar, notes, rests, length, lead: notes[0]?.beat ?? 0, tail: length - end };
}

// ---------------------------------------------------------------------------------------- melody

function pick<T>(rand: () => number, options: readonly (readonly [T, number] | null)[]): T {
  const list = options.filter((o): o is readonly [T, number] => o !== null && o[1] > 0);
  let at = rand() * list.reduce((sum, [, w]) => sum + w, 0);
  for (const [value, weight] of list) {
    at -= weight;
    if (at < 0) return value;
  }
  return list[list.length - 1]![0];
}

type Shape = 'arch' | 'rise' | 'fall';

/** How welcome each size of step is: mostly the next note of the scale, now and then a leap. */
const BY_JUMP = [1.2, 6, 2.2, 0.8, 0.35];

/**
 * One line of melody: a walk from a starting note to a planned last note. `prefix` keeps the
 * opening of an earlier line, so that only its ending is written afresh.
 */
function walk(rand: () => number, pattern: string, start: number, end: number, lo: number, hi: number, shape: Shape, prefix: readonly number[] = []): number[] {
  const n = pattern.length;
  const clamp = (d: number) => Math.min(hi, Math.max(lo, d));
  const out = prefix.length > 0 ? [...prefix] : [clamp(start)];
  for (let i = out.length; i < n; i += 1) {
    const prev = out[i - 1]!;
    const before = out[i - 2];
    const remaining = n - 1 - i;
    if (remaining === 0) {
      out.push(end);
      break;
    }
    const options: [number, number][] = [];
    for (let d = lo; d <= hi; d += 1) {
      const jump = Math.abs(d - prev);
      if (jump > 4 || Math.abs(d - end) > remaining * 2) continue;
      let w = BY_JUMP[jump]!;
      const lastJump = before === undefined ? 0 : prev - before;
      // After a leap, a step back the other way.
      if (Math.abs(lastJump) >= 3) w *= jump <= 1 && Math.sign(d - prev) === -Math.sign(lastJump) ? 3 : 0.25;
      if (jump === 0 && before === prev) w *= 0.05;
      const tone = mod(d, 7);
      if (pattern[i] === 'S') {
        if (tone === 0 || tone === 2 || tone === 4) w *= 2.2;
        else if (tone === 3 || tone === 6) w *= 0.5;
      }
      if (remaining === 1) w *= Math.abs(d - end) === 1 ? 6 : Math.abs(d - end) === 2 ? 1 : 0.3;
      else if (remaining <= 3) w /= 1 + Math.abs(d - end) * 0.35;
      const up = d > prev;
      const down = d < prev;
      const rising = shape === 'rise' || (shape === 'arch' && i < n / 2);
      if (rising) w *= up ? 1.45 : down ? 0.72 : 1;
      else w *= down ? 1.4 : up ? 0.75 : 1;
      options.push([d, w]);
    }
    // Boxed in (an ending far from where the line had got to): go towards it.
    out.push(options.length > 0 ? pick(rand, options) : clamp(prev + Math.sign(end - prev) * Math.min(2, Math.abs(end - prev))));
  }
  return out;
}

/** The melody of one stanza shape: four lines, some of them sharing their notes. */
function writePart(rand: () => number, type: TunePart['type'], kinds: readonly LineKind[], lo: number, hi: number): number[][] {
  const patterns = kinds.map((kind) => KIND_PATTERN[kind]);
  const same = (a: number, b: number) => kinds[a] === kinds[b];
  const clamp = (d: number) => Math.min(hi, Math.max(lo, d));
  const form = pick(rand, [same(0, 2) && same(1, 3) ? (['ABAB', 4] as const) : null, same(1, 3) ? (['ABCB', 2] as const) : null, kinds.every((k) => k === kinds[0]) ? (['AABA', 3] as const) : null, ['ABCD', 1] as const]);

  // Where a line may come to rest: the last on the keynote, the others on notes that lead on.
  const open = () => pick(rand, [[4, 3], [2, 3], [1, 2]]);
  const half = () => pick(rand, [[1, 3], [4, 3], lo <= -1 ? [-1, 1.5] : null]);
  const lifted = () => pick(rand, [[4, 3], [5, 2], [1, 2], [2, 1.5]]);
  const upbeat = patterns[0]![0] === 'w';
  const first =
    type === 'chorus'
      ? pick(rand, [[4, 3], hi >= 7 ? [7, 2.5] : null, [2, 2], [0, 1]])
      : upbeat
        ? pick(rand, [lo <= -3 ? [-3, 4] : null, [0, 2], [2, 1.5], [4, 1.5]])
        : pick(rand, [[0, 3], [2, 2.5], [4, 2]]);
  /** A note to begin the next line on, close to where the last one ended. */
  const near = (from: number, lift = 0) => {
    const options: [number, number][] = [];
    for (let d = from - 2 + lift; d <= from + 2 + lift; d += 1) {
      if (d < lo || d > hi) continue;
      const tone = mod(d, 7);
      options.push([d, (tone === 0 || tone === 2 || tone === 4 ? 2 : 1) * (d === from ? 1.2 : 1)]);
    }
    return options.length > 0 ? pick(rand, options) : clamp(from);
  };
  const line = (i: number, start: number, end: number, shape: Shape) => walk(rand, patterns[i]!, start, end, lo, hi, shape);
  /** An earlier line again, with a new ending. */
  const closing = (i: number, from: readonly number[], end: number) => walk(rand, patterns[i]!, from[0]!, end, lo, hi, 'fall', from.slice(0, Math.max(1, from.length - 3)));

  if (form === 'ABAB') {
    const a = line(0, first, open(), 'arch');
    const b = line(1, near(a[a.length - 1]!), half(), 'arch');
    return [a, b, [...a], closing(3, b, 0)];
  }
  if (form === 'AABA') {
    const a = line(0, first, pick(rand, [[1, 3], [4, 2]]), 'arch');
    const home = closing(1, a, 0);
    const b = line(2, near(home[home.length - 1]!, 3), pick(rand, [[4, 3], [1, 2]]), 'arch');
    return [a, home, b, [...home]];
  }
  const a = line(0, first, open(), 'arch');
  const b = line(1, near(a[a.length - 1]!), half(), 'arch');
  const c = line(2, near(b[b.length - 1]!, 2), lifted(), 'arch');
  if (form === 'ABCB') return [a, b, c, closing(3, b, 0)];
  return [a, b, c, line(3, near(c[c.length - 1]!), 0, 'fall')];
}

// ------------------------------------------------------------------------------------- the tune

const partKey = (type: string, kinds: readonly LineKind[]) => `${type}:${kinds.join('')}`;

/** A small number from a text, for seeds. */
function hash(text: string, seed: number): number {
  let h = (seed ^ 0x811c9dc5) >>> 0;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/** The part a stanza is sung to, if the tune has one for its shape. */
export function partFor(tune: Tune, stanza: Stanza): TunePart | undefined {
  const key = partKey(stanza.type, stanza.kinds);
  return tune.parts.find((part) => partKey(part.type, part.kinds) === key);
}

/** The shapes an anthem needs a melody for, in the order they are first sung. */
function shapesOf(anthem: Anthem): { type: TunePart['type']; kinds: readonly LineKind[] }[] {
  const seen = new Set<string>();
  const out: { type: TunePart['type']; kinds: readonly LineKind[] }[] = [];
  for (const stanza of anthem.stanzas) {
    if (stanza.kinds.length !== 4 || stanza.kinds.some((k) => !LINE_KINDS.includes(k))) continue;
    const key = partKey(stanza.type, stanza.kinds);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ type: stanza.type, kinds: stanza.kinds });
  }
  return out;
}

/**
 * The tune an anthem needs: the parts it already has for the anthem's stanza shapes, kept note
 * for note, and new ones for the shapes it lacks. Parts no stanza uses any more are dropped.
 */
export function completeTune(tune: Tune, anthem: Anthem, seed: number): Tune {
  const [lo, hi] = SPANS[keyOf(tune).span];
  const parts = shapesOf(anthem).map((shape) => {
    const have = tune.parts.find((part) => partKey(part.type, part.kinds) === partKey(shape.type, shape.kinds));
    if (have) return have;
    const rand = makeRandom(hash(partKey(shape.type, shape.kinds), seed));
    return { type: shape.type, kinds: shape.kinds, lines: writePart(rand, shape.type, shape.kinds, lo, hi) };
  });
  return { ...tune, parts };
}

/** A new tune for an anthem: a key, the mood's tempo and sway, and a melody for each stanza shape. */
export function writeTune(anthem: Anthem, mood: MoodId, seed: number): Tune {
  const rand = makeRandom(seed);
  const key = KEYS[Math.floor(rand() * KEYS.length)]!;
  return completeTune({ key: key.id, feel: feelFor(mood), bpm: tempoFor(mood), parts: [] }, anthem, seed);
}

/** The seed of the tune an anthem gets when nobody has asked for one in particular. */
export function tuneSeed(anthem: Anthem): number {
  return hash(anthem.title, anthem.stanzas.length);
}

/** The same melody in another key. Only keys where it lies as well are offered. */
export function keysFor(tune: Tune): Key[] {
  const span = keyOf(tune).span;
  return KEYS.filter((k) => k.span === span);
}

/**
 * A tune from anything: a link is someone else's input. Every value is checked and clamped;
 * what isn't a tune gives null.
 */
export function cleanTune(value: unknown): Tune | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const key = KEYS.find((k) => k.id === v.key);
  if (!key || (v.feel !== 'duple' && v.feel !== 'triple') || !Array.isArray(v.parts)) return null;
  const [lo, hi] = SPANS[key.span];
  const bpm = typeof v.bpm === 'number' && Number.isFinite(v.bpm) ? Math.round(Math.min(MAX_BPM, Math.max(MIN_BPM, v.bpm))) : 88;
  const parts: TunePart[] = [];
  for (const raw of v.parts.slice(0, 6) as unknown[]) {
    if (typeof raw !== 'object' || raw === null) return null;
    const p = raw as Record<string, unknown>;
    if ((p.type !== 'verse' && p.type !== 'chorus') || !Array.isArray(p.kinds) || p.kinds.length !== 4 || !Array.isArray(p.lines) || p.lines.length !== 4) return null;
    const kinds = p.kinds as unknown[];
    if (kinds.some((k) => !LINE_KINDS.includes(k as LineKind))) return null;
    const lines: number[][] = [];
    for (let i = 0; i < 4; i += 1) {
      const line: unknown = p.lines[i];
      if (!Array.isArray(line) || line.length !== KIND_PATTERN[kinds[i] as LineKind].length) return null;
      if (line.some((d) => typeof d !== 'number' || !Number.isInteger(d))) return null;
      lines.push((line as number[]).map((d) => Math.min(hi, Math.max(lo, d))));
    }
    parts.push({ type: p.type, kinds: kinds as LineKind[], lines });
  }
  return { key: key.id, feel: v.feel, bpm, parts };
}

/** Whether a mood is one of ours: for callers that read it from somewhere. */
export const isMood = (value: unknown): value is MoodId => (MOOD_IDS as readonly unknown[]).includes(value);

// ------------------------------------------------------------------------------------ as it is sung

export interface SungNote {
  /** The stanza on the sheet, and the line and syllable in it. */
  stanza: number;
  line: number;
  index: number;
  /** MIDI note number. */
  pitch: number;
  /** Beats from the start of the count-in. */
  start: number;
  dur: number;
}

export interface Performance {
  bpm: number;
  beatsPerBar: number;
  /** The beats of the bar that is counted in before the singing starts. */
  countIn: number[];
  notes: SungNote[];
  /** For each time a stanza is sung: which stanza, and the beats it begins and ends on. */
  passes: { stanza: number; start: number; end: number }[];
  /** Beats, count-in included. */
  total: number;
  /** Stanzas the tune has no melody for (their shape is none it knows). */
  unsung: number[];
}

/** The order an anthem is sung in: the chorus comes back after every verse. */
export function sungOrder(anthem: Anthem): number[] {
  const chorus = anthem.stanzas.findIndex((st) => st.type === 'chorus');
  const out: number[] = [];
  anthem.stanzas.forEach((stanza, i) => {
    if (stanza.type !== 'verse') return;
    out.push(i);
    if (chorus !== -1) out.push(chorus);
  });
  return out;
}

/**
 * The whole anthem as it is sung: every note with its pitch and its moment. A stanza that
 * begins on an upbeat takes that beat from the end of the bar before it, as singers do.
 */
export function perform(anthem: Anthem, tune: Tune): Performance {
  const key = keyOf(tune);
  const beatsPerBar = tune.feel === 'duple' ? 4 : 3;
  const notes: SungNote[] = [];
  const passes: Performance['passes'] = [];
  const unsung = new Set<number>();
  // The count-in is one bar; a stanza that starts on the upbeat begins inside it.
  let cursor = beatsPerBar;
  let freeBefore = beatsPerBar;
  for (const index of sungOrder(anthem)) {
    const stanza = anthem.stanzas[index]!;
    const part = partFor(tune, stanza);
    if (!part) {
      unsung.add(index);
      continue;
    }
    const r = rhythm(part.kinds, tune.feel);
    const pickup = r.lead > 0 ? beatsPerBar - r.lead : 0;
    const start = r.lead > 0 && freeBefore >= pickup ? cursor - beatsPerBar : cursor;
    for (const note of r.notes) {
      notes.push({ stanza: index, line: note.line, index: note.index, pitch: pitchOf(key, part.lines[note.line]![note.index]!), start: start + note.beat, dur: note.dur });
    }
    passes.push({ stanza: index, start: start + r.lead, end: start + r.length - r.tail });
    cursor = start + r.length;
    freeBefore = r.tail;
  }
  return { bpm: tune.bpm, beatsPerBar, countIn: Array.from({ length: beatsPerBar }, (_, i) => i), notes, passes, total: cursor, unsung: [...unsung] };
}
