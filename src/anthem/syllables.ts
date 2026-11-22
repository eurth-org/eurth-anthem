// A line of the anthem cut into the syllables it is sung on, for the karaoke and the sheet
// music: "Home of pa-tient sons and daugh-ters,". How many syllables each word has is exact (it
// is the count the line was scanned with); where a word is cut is worked out from its spelling,
// so now and then the break lands a letter off.

import type { Lexicon } from './lexicon.ts';
import { fitLine, nuclei, scanLine, type Overrides } from './scan.ts';

export interface Syllable {
  /** The letters, with any punctuation that belongs with them. No spaces. */
  text: string;
  /** True when the next syllable carries the same word on. */
  joins: boolean;
}

/** A word's letters in the plain form the speller works on, the same length as the word. */
function plain(word: string): string {
  let out = '';
  for (const ch of word) {
    const base = ch.normalize('NFD')[0]!.toLowerCase();
    // Anything that isn't a letter stands as a consonant, so that every place stays in step.
    out += /^[a-z]$/.test(base) ? base : 'x'.repeat(ch.length);
  }
  return out;
}

/** One word in `count` pieces, or in fewer when its spelling shows no place to cut. */
export function splitWord(word: string, count: number): string[] {
  if (count <= 1 || word.length < 2) return [word];
  // A joined word is cut at its hyphens first.
  const parts = word.split(/(?<=-)(?=.)/);
  if (parts.length > 1) {
    const counts = parts.map((part) => Math.max(1, nuclei(plain(part.replace(/-$/, ''))).length));
    let total = counts.reduce((a, b) => a + b, 0);
    while (total > count) {
      const most = counts.indexOf(Math.max(...counts));
      if (counts[most]! <= 1) break;
      counts[most]! -= 1;
      total -= 1;
    }
    while (total < count) {
      counts[parts.reduce((best, part, i) => (part.length > parts[best]!.length ? i : best), 0)]! += 1;
      total += 1;
    }
    if (total === count) return parts.flatMap((part, i) => splitWord(part, counts[i]!));
  }

  const letters = plain(word);
  let spans = nuclei(letters);
  // More vowel groups than syllables ("every" is sung as two): let go of the faintest. First a
  // lone e inside the word, which then counts as one of the consonants round it; then whichever
  // group sits closest to its neighbour, which joins it.
  while (spans.length > count && spans.length > 1) {
    const faint = spans.findIndex(([from, to], i) => i > 0 && i < spans.length - 1 && to - from === 1 && letters[from] === 'e');
    if (faint !== -1) {
      // A silent e belongs to the syllable before it ("home-ward", "love-ly"); in "ev-ery" and
      // its kin the e is simply not sung, and goes with what follows.
      const [at] = spans[faint]!;
      const silent = at - spans[faint - 1]![1] === 1 && !letters.startsWith('ever');
      spans = spans.flatMap((span, i): [number, number][] => (i === faint ? [] : i === faint - 1 && silent ? [[span[0], at + 1]] : [span]));
      continue;
    }
    let join = 1;
    let closest = Infinity;
    for (let i = 1; i < spans.length; i += 1) {
      const gap = spans[i]![0] - spans[i - 1]![1];
      if (gap <= closest) {
        closest = gap;
        join = i;
      }
    }
    spans = spans.flatMap((span, i): [number, number][] => (i === join ? [] : i === join - 1 ? [[span[0], spans[join]![1]]] : [span]));
  }
  if (spans.length < 2) return [word];
  const pieces: string[] = [];
  let at = 0;
  for (let i = 0; i + 1 < spans.length; i += 1) {
    const cut = cutBetween(letters, spans[i]![1], spans[i + 1]![0], i + 2 === spans.length);
    pieces.push(word.slice(at, cut));
    at = cut;
  }
  pieces.push(word.slice(at));
  return pieces.filter((piece) => piece !== '');
}

/** Letters that are written as two and said as one. */
const PAIRS = ['tch', 'ch', 'sh', 'th', 'ph', 'wh', 'gh', 'ck', 'ng', 'qu'];
/** Of those, the ones that close a syllable when they stand alone between two vowels. */
const STAY = new Set(['gh', 'ck', 'ng', 'tch']);

/** Where to cut between two vowel groups, given the letters from `from` up to `to` between them. */
function cutBetween(letters: string, from: number, to: number, last: boolean): number {
  if (to - from <= 0) return from;
  // "peo-ple", "ta-ble": a consonant and "le" at the end of a word go together.
  if (last && to - from >= 2 && letters[to - 1] === 'l' && letters.slice(to) === 'e') return to - 2;
  const units: string[] = [];
  for (let i = from; i < to; ) {
    const pair = PAIRS.find((p) => letters.startsWith(p, i) && i + p.length <= to);
    units.push(pair ?? letters[i]!);
    i += (pair ?? ' ').length;
  }
  // Before a final "ing" the word's own consonants stay with it ("meet-ing", "turn-ing"),
  // unless one is doubled ("run-ning").
  if (last && /^ings?$/.test(letters.slice(to))) {
    const doubled = to - from === 2 && letters[from] === letters[from + 1] && 'bdgmnprt'.includes(letters[from]!);
    return doubled ? from + 1 : to;
  }
  // One sound goes with the vowel after it, unless it is one that closes a syllable.
  if (units.length === 1) return STAY.has(units[0]!) ? to : from;
  // A consonant and r go on together ("day-break", "se-cret"). After a short opening such as
  // "a", "be" or "re", so does a consonant and l, or tw ("re-ply", "be-tween"). Otherwise the
  // first sound stays behind and the rest go on ("up-lands", "har-bour", "coun-try").
  if (units.length === 2) {
    const [first, second] = units as [string, string];
    if (second === 'r' && 'bcdfgpt'.includes(first)) return from;
    const opening = /^(a|be|de|re|pre|pro|se)$/.test(letters.slice(0, from));
    if (opening && ((second === 'l' && 'bcfgp'.includes(first)) || (first === 't' && second === 'w'))) return from;
  }
  return from + units[0]!.length;
}

/**
 * The syllables of a line as it is sung to a pattern of beats (null for free verse), in order.
 * Punctuation stays with the syllable it touches. A word that can't be cut into as many pieces
 * as it has syllables comes out in fewer.
 */
export function lineSyllables(text: string, lex: Lexicon, own: Overrides, pattern: string | null): { syllables: Syllable[]; count: number } {
  const words = scanLine(text, lex, own);
  const fit = fitLine(words, pattern);
  const out: Syllable[] = [];
  let count = 0;
  let at = 0;
  const starts = words.map((word) => {
    const found = text.indexOf(word.text, at);
    const start = found === -1 ? at : found;
    at = start + word.text.length;
    return start;
  });
  words.forEach((word, i) => {
    const want = (fit.choice[i] ?? word.prons[0]!).stress.length;
    count += want;
    const start = starts[i]!;
    const before = i === 0 ? text.slice(0, start) : '';
    const after = text.slice(start + word.text.length, starts[i + 1] ?? text.length);
    const pieces = splitWord(word.text, want);
    pieces[0] = before.replace(/\s+/g, '') + pieces[0]!;
    pieces[pieces.length - 1] += after.replace(/\s+/g, '');
    pieces.forEach((piece, p) => out.push({ text: piece, joins: p + 1 < pieces.length }));
  });
  return { syllables: out, count };
}

export interface UnderNote {
  /** What is sung on this note; empty when the syllable before it is held on. */
  text: string;
  joins: boolean;
  /** Held over from the note before. */
  held: boolean;
}

/**
 * The syllables laid under a line's notes, one place per note. With too few syllables the last
 * is held; with too many, the last note carries the rest. `fits` says whether it came out even.
 */
export function underNotes(syllables: readonly Syllable[], notes: number): { under: UnderNote[]; fits: boolean } {
  const under: UnderNote[] = syllables.slice(0, notes).map((s) => ({ text: s.text, joins: s.joins, held: false }));
  if (syllables.length > notes && notes > 0) {
    const last = under[notes - 1]!;
    const rest = syllables.slice(notes - 1);
    last.text = rest.map((s, i) => (i > 0 && !rest[i - 1]!.joins ? ` ${s.text}` : s.text)).join('');
    last.joins = false;
  }
  while (under.length < notes) under.push({ text: '', joins: false, held: true });
  return { under, fits: syllables.length === notes };
}
