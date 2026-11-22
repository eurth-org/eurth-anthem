// The sheet music: the tune as a lead sheet, one line of melody on a treble staff with the
// words under the notes. A system holds one line of verse; the verses that share a melody are
// printed once, their words stacked beneath it, as a hymn book does; the chorus follows.
//
// This module only decides where everything goes: it gives back lines, glyphs, dots and text in
// plain numbers. The page draws them as SVG in the reader's own colours, and `scoreSvg` writes
// the same marks as one picture to take away. The staff, stems, bar lines and spacing are drawn
// here; the clef, note heads, accidentals, rests and time signatures are outlines from the
// Bravura font (see glyphs.ts).

import { cleanSettings, type Anthem, type Settings } from './generate.ts';
import { GLYPHS, UNITS_PER_SPACE, type GlyphName } from './glyphs.ts';
import { estimateWidth, type Measure, type Palette } from './sheet.ts';
import type { UnderNote } from './syllables.ts';
import { keyOf, noteName, partFor, rhythm, staffStep, type Key, type Tune, type TunePart } from './tune.ts';

export type Mark =
  | { t: 'line'; x1: number; y1: number; x2: number; y2: number; w: number }
  | { t: 'glyph'; g: GlyphName; x: number; y: number }
  | { t: 'rect'; x: number; y: number; w: number; h: number }
  | { t: 'dot'; x: number; y: number; r: number }
  | { t: 'text'; x: number; y: number; text: string; size: number; anchor: 'start' | 'middle' | 'end'; bold: boolean; muted: boolean };

export interface ScoreSystem {
  width: number;
  height: number;
  marks: Mark[];
  /** The system in words: its notes by name and length, for readers who can't see them. */
  alt: string;
}

export interface ScorePart {
  /** "Verses 1 and 2", "Chorus". */
  title: string;
  systems: ScoreSystem[];
}

export interface Score {
  title: string;
  /** "National anthem of Teland · C major · 76 beats a minute" */
  sub: string;
  parts: ScorePart[];
  /** The width every system is drawn to. */
  width: number;
  /** One space of the staff, in the same units. */
  space: number;
}

/** One space of the staff, and the width of a system: about seven inches at this size. */
const SP = 10;
const WIDTH = 760;
const LYRIC = 15;
const ROW = 19;

const SHARP_STEPS = [10, 7, 11, 8, 5, 9, 6];
const FLAT_STEPS = [6, 9, 5, 8, 4, 7, 3];

const LENGTHS: Record<number, string> = { 1: 'quarter', 2: 'half', 3: 'dotted half' };

function listNumbers(numbers: number[]): string {
  if (numbers.length === 1) return `Verse ${numbers[0]}`;
  const run = numbers.every((n, i) => i === 0 || n === numbers[i - 1]! + 1);
  if (run && numbers.length > 2) return `Verses ${numbers[0]} to ${numbers[numbers.length - 1]}`;
  return `Verses ${numbers.slice(0, -1).join(', ')} and ${numbers[numbers.length - 1]}`;
}

interface Row {
  label: string;
  /** What is sung on each note of each line. */
  lines: UnderNote[][];
}

function layoutPart(part: TunePart, tune: Tune, key: Key, rows: Row[], measure: Measure, lyricSize: number): ScoreSystem[] {
  const r = rhythm(part.kinds, tune.feel);
  const bar = r.beatsPerBar;
  const pickup = r.lead > 0 ? bar - (r.lead % bar) : 0;
  const top = 1.9 * SP;
  const yOf = (step: number) => top + 4 * SP - (step - 2) * (SP / 2);
  // The words sit as close under the staff as the part's lowest note, or longest downward
  // stem, lets them: the same distance on every system of the part.
  const lowest = Math.max(
    top + 4 * SP + 1.2 * SP,
    ...part.lines.flat().map((degree) => {
      const step = staffStep(key, degree);
      return step < 6 ? yOf(step) + 0.6 * SP : yOf(step) + 3.5 * SP;
    }),
  );
  const lyricTop = lowest + 0.6 * SP + lyricSize * 0.78;
  const height = lyricTop + (rows.length - 1) * ROW + 0.7 * SP;
  const unit = SP / UNITS_PER_SPACE;
  const labelled = rows.length > 1;

  return part.kinds.map((_, line) => {
    const marks: Mark[] = [];
    const glyph = (g: GlyphName, x: number, y: number) => marks.push({ t: 'glyph', g, x, y });
    for (let k = 0; k < 5; k += 1) marks.push({ t: 'line', x1: 0, y1: top + k * SP, x2: WIDTH, y2: top + k * SP, w: 0.9 });
    marks.push({ t: 'line', x1: 0.45, y1: top, x2: 0.45, y2: top + 4 * SP, w: 0.9 });

    // What every system opens with: the clef and the key; the first of a part adds the time.
    let x = 0.7 * SP;
    glyph('gClef', x, top + 3 * SP);
    x += 3.1 * SP;
    const signs = key.sharps > 0 ? SHARP_STEPS.slice(0, key.sharps) : FLAT_STEPS.slice(0, -key.sharps);
    for (const step of signs) {
      glyph(key.sharps > 0 ? 'accidentalSharp' : 'accidentalFlat', x, yOf(step));
      x += (key.sharps > 0 ? 1.05 : 0.95) * SP;
    }
    if (signs.length > 0) x += 0.5 * SP;
    if (line === 0) {
      glyph(bar === 3 ? 'timeSig3' : 'timeSig4', x, top + SP);
      glyph('timeSig4', x, top + 3 * SP);
      x += 2.5 * SP;
    }
    const from = x + (labelled ? 1.6 * SP : 0.8 * SP);

    // The line's notes and the rests after them, in order of time.
    type Event = { beat: number; dur: number; note: number | null };
    const events: Event[] = r.notes.filter((n) => n.line === line).map((n) => ({ beat: n.beat, dur: n.dur, note: n.index }));
    const rests = r.rests.filter((rest) => rest.line === line).map((rest) => ({ beat: rest.beat, dur: rest.dur }));
    // The last bar is filled out, unless what it lacks is the upbeat the part began with.
    if (line === part.kinds.length - 1 && r.tail > 0 && r.tail !== pickup) rests.push({ beat: r.length - r.tail, dur: r.tail });
    for (const rest of rests) {
      // A rest is written a bar at a time, in halves where a half sits on a strong beat.
      let at = rest.beat;
      const end = rest.beat + rest.dur;
      while (at < end) {
        const room = Math.min(end, (Math.floor(at / bar) + 1) * bar) - at;
        const dur = bar === 4 && room >= 2 && at % 2 === 0 ? 2 : 1;
        events.push({ beat: at, dur, note: null });
        at += dur;
      }
    }
    events.sort((a, b) => a.beat - b.beat);
    const endBeat = events.length > 0 ? events[events.length - 1]!.beat + events[events.length - 1]!.dur : 0;
    const lastSystem = line === part.kinds.length - 1;

    // Room for each event: by its length, and by the widest syllable sung on it.
    const natural = events.map((event) => {
      const byLength = (3.3 + (event.dur - 1) * 1.3) * SP;
      if (event.note === null) return byLength;
      const widest = Math.max(0, ...rows.map((row) => measure(row.lines[line]?.[event.note!]?.text ?? '', lyricSize, false)));
      return Math.max(byLength, widest + 0.9 * SP);
    });
    const barsInside = events.filter((event, i) => i > 0 && event.beat % bar === 0).length;
    const room = WIDTH - from - 1.4 * SP - barsInside * 0.9 * SP;
    const stretch = room / natural.reduce((a, b) => a + b, 0);

    const xs: number[] = [];
    let cursor = from;
    events.forEach((event, i) => {
      if (i > 0 && event.beat % bar === 0) {
        const at = cursor + 0.1 * SP;
        marks.push({ t: 'line', x1: at, y1: top, x2: at, y2: top + 4 * SP, w: 0.9 });
        cursor += 0.9 * SP;
      }
      const width = natural[i]! * stretch;
      // A note stands in the middle of its room, a long one a little to the left of it, and
      // its syllable is centred under it.
      xs.push(cursor + width * (event.dur > 1 ? 0.4 : 0.5));
      cursor += width;
    });
    // The bar line at the end: always where the part ends, elsewhere only if the bar is whole.
    if (lastSystem) {
      marks.push({ t: 'line', x1: WIDTH - 0.75 * SP, y1: top, x2: WIDTH - 0.75 * SP, y2: top + 4 * SP, w: 0.9 });
      marks.push({ t: 'rect', x: WIDTH - 0.4 * SP, y: top, w: 0.4 * SP, h: 4 * SP });
    } else if (endBeat % bar === 0) marks.push({ t: 'line', x1: WIDTH - 0.45, y1: top, x2: WIDTH - 0.45, y2: top + 4 * SP, w: 0.9 });

    const said: string[] = [];
    events.forEach((event, i) => {
      const at = xs[i]!;
      if (event.note === null) {
        if (event.dur === 2) marks.push({ t: 'rect', x: at - 0.6 * SP, y: top + 1.5 * SP, w: 1.2 * SP, h: 0.5 * SP });
        else glyph('restQuarter', at - (GLYPHS.restQuarter.box[2] * unit) / 2, top + 2 * SP);
        said.push(`${LENGTHS[event.dur]} rest`);
        return;
      }
      const degree = part.lines[line]![event.note]!;
      const step = staffStep(key, degree);
      const y = yOf(step);
      const head = GLYPHS.noteheadBlack.box[2] * unit;
      const left = at - head / 2;
      for (let s = 0; s >= step; s -= 2) marks.push({ t: 'line', x1: left - 0.35 * SP, y1: yOf(s), x2: left + head + 0.35 * SP, y2: yOf(s), w: 0.9 });
      for (let s = 12; s <= step; s += 2) marks.push({ t: 'line', x1: left - 0.35 * SP, y1: yOf(s), x2: left + head + 0.35 * SP, y2: yOf(s), w: 0.9 });
      glyph(event.dur === 1 ? 'noteheadBlack' : 'noteheadHalf', left, y);
      // Stems go up from notes below the middle line and down from the rest.
      if (step < 6) marks.push({ t: 'line', x1: left + head - 0.06 * SP, y1: y - 0.17 * SP, x2: left + head - 0.06 * SP, y2: y - 3.5 * SP, w: 1.2 });
      else marks.push({ t: 'line', x1: left + 0.06 * SP, y1: y + 0.17 * SP, x2: left + 0.06 * SP, y2: y + 3.5 * SP, w: 1.2 });
      // The dot sits in a space: beside a note on a line, it moves up into the one above.
      if (event.dur === 3) marks.push({ t: 'dot', x: left + head + 0.55 * SP, y: step % 2 === 0 ? y - SP / 2 : y, r: 0.2 * SP });
      said.push(`${noteName(key, degree)} ${LENGTHS[event.dur]}`);
    });

    // The words, a row for each stanza sung to this melody.
    rows.forEach((row, ri) => {
      const baseline = lyricTop + ri * ROW;
      const under = row.lines[line] ?? [];
      const places = events.map((event, i) => ({ event, x: xs[i]! })).filter((p) => p.event.note !== null);
      // The verse's number stands just before its first syllable.
      const firstWidth = places[0] ? measure(under[places[0].event.note!]?.text ?? '', lyricSize, false) : 0;
      if (labelled && places[0]) marks.push({ t: 'text', x: places[0].x - firstWidth / 2 - 0.5 * SP, y: baseline, text: row.label, size: lyricSize * 0.85, anchor: 'end', bold: true, muted: true });
      places.forEach((place, pi) => {
        const syllable = under[place.event.note!];
        if (!syllable || syllable.text === '') return;
        marks.push({ t: 'text', x: place.x, y: baseline, text: syllable.text, size: lyricSize, anchor: 'middle', bold: false, muted: false });
        // A hyphen between the syllables of a word, where there is room for one.
        const nextPlace = places[pi + 1];
        const next = nextPlace ? under[nextPlace.event.note!] : undefined;
        if (syllable.joins && !syllable.text.endsWith('-') && nextPlace && next && next.text !== '') {
          const gap = nextPlace.x - place.x - (measure(syllable.text, lyricSize, false) + measure(next.text, lyricSize, false)) / 2;
          if (gap > lyricSize * 0.55) marks.push({ t: 'text', x: place.x + measure(syllable.text, lyricSize, false) / 2 + gap / 2, y: baseline, text: '-', size: lyricSize, anchor: 'middle', bold: false, muted: false });
        }
      });
    });

    const words = rows.map((row) => (row.lines[line] ?? []).map((u) => (u.held ? '' : u.joins ? u.text : `${u.text} `)).join('').trim());
    return { width: WIDTH, height, marks, alt: `Line ${line + 1}. Notes: ${said.join(', ')}. Words: ${words.join(' / ')}` };
  });
}

/**
 * The whole anthem as sheet music. `words` gives, for each stanza and line, what is sung on each
 * note (see syllables.ts). Stanzas the tune has no melody for are left out.
 */
export function layoutScore(anthem: Anthem, rawSettings: Settings, tune: Tune, words: readonly UnderNote[][][], measure: Measure = estimateWidth): Score {
  const settings = cleanSettings(rawSettings);
  const key = keyOf(tune);
  const verseNumber = anthem.stanzas.map((_, i) => anthem.stanzas.slice(0, i + 1).filter((st) => st.type === 'verse').length);

  // The stanzas sung to each melody, in the order the melodies are first needed.
  const groups: { part: TunePart; stanzas: number[] }[] = [];
  anthem.stanzas.forEach((stanza, i) => {
    const part = partFor(tune, stanza);
    if (!part) return;
    const group = groups.find((g) => g.part === part);
    if (group) group.stanzas.push(i);
    else groups.push({ part, stanzas: [i] });
  });

  // One size of lettering for the whole score: smaller only if a line of words is too long for
  // its system at the usual size.
  let lyricSize = LYRIC;
  for (const group of groups) {
    group.part.kinds.forEach((_, line) => {
      for (const i of group.stanzas) {
        const natural = (words[i]?.[line] ?? []).reduce((sum, u) => sum + measure(u.text, LYRIC, false) + 0.9 * SP, 0);
        const room = WIDTH - 14 * SP;
        if (natural > room) lyricSize = Math.min(lyricSize, Math.max(10, (LYRIC * room) / natural));
      }
    });
  }

  const parts = groups.map((group) => {
    const numbers = group.stanzas.map((i) => verseNumber[i]!);
    const rows: Row[] = group.stanzas.map((i, n) => ({ label: group.part.type === 'chorus' ? '' : `${numbers[n]}.`, lines: words[i] ?? [] }));
    return { title: group.part.type === 'chorus' ? 'Chorus' : listNumbers(numbers), systems: layoutPart(group.part, tune, key, rows, measure, lyricSize) };
  });

  const whose = settings.country === '' ? 'A national anthem' : `National anthem of ${settings.country}`;
  return { title: anthem.title, sub: `${whose} · ${key.label} · ${tune.bpm} beats a minute`, parts, width: WIDTH, space: SP };
}

const xml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = 'system-ui, Arial, sans-serif';
const n = (value: number) => Math.round(value * 100) / 100;

/** The marks of one system as SVG, in one colour. */
function marksSvg(marks: readonly Mark[], ink: string, muted: string, dx: number, dy: number): string[] {
  const unit = SP / UNITS_PER_SPACE;
  return marks.map((m) => {
    if (m.t === 'line') return `<line x1="${n(m.x1 + dx)}" y1="${n(m.y1 + dy)}" x2="${n(m.x2 + dx)}" y2="${n(m.y2 + dy)}" stroke="${ink}" stroke-width="${m.w}"/>`;
    if (m.t === 'rect') return `<rect x="${n(m.x + dx)}" y="${n(m.y + dy)}" width="${n(m.w)}" height="${n(m.h)}" fill="${ink}"/>`;
    if (m.t === 'dot') return `<circle cx="${n(m.x + dx)}" cy="${n(m.y + dy)}" r="${n(m.r)}" fill="${ink}"/>`;
    if (m.t === 'glyph') return `<path d="${GLYPHS[m.g].d}" transform="translate(${n(m.x + dx)} ${n(m.y + dy)}) scale(${unit} ${-unit})" fill="${ink}"/>`;
    return `<text x="${n(m.x + dx)}" y="${n(m.y + dy)}" font-family="${FONT}" font-size="${n(m.size)}" font-weight="${m.bold ? 700 : 400}" text-anchor="${m.anchor}" fill="${m.muted ? muted : ink}">${xml(m.text)}</text>`;
  });
}

/** The sheet music as one picture: a title, then every part, then a line saying where it was made. */
export function scoreSvg(score: Score, palette: Palette, footer = '', bare = false): string {
  const margin = bare ? 24 : 56;
  const width = score.width + margin * 2;
  const out: string[] = [];
  // Bare, for a picture in a guide: the systems alone, without a title or the parts' names.
  if (bare) {
    let at = margin;
    for (const part of score.parts) {
      for (const system of part.systems) {
        out.push(...marksSvg(system.marks, xml(palette.ink), xml(palette.muted), margin, at));
        at += system.height;
      }
    }
    const tall = Math.ceil(at + margin);
    return [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${tall}" width="${width}" height="${tall}">`, `<rect width="${width}" height="${tall}" fill="${xml(palette.paper)}"/>`, ...out, '</svg>'].join('\n') + '\n';
  }
  let y = margin + 30;
  out.push(`<text x="${margin}" y="${y}" font-family="${FONT}" font-size="30" font-weight="700" fill="${xml(palette.ink)}">${xml(score.title)}</text>`);
  y += 26;
  out.push(`<text x="${margin}" y="${y}" font-family="${FONT}" font-size="15" fill="${xml(palette.muted)}">${xml(score.sub)}</text>`);
  y += 14;
  for (const part of score.parts) {
    y += 30;
    out.push(`<text x="${margin}" y="${y}" font-family="${FONT}" font-size="13" font-weight="700" letter-spacing="1" fill="${xml(palette.muted)}">${xml(part.title.toUpperCase())}</text>`);
    y += 6;
    for (const system of part.systems) {
      out.push(...marksSvg(system.marks, xml(palette.ink), xml(palette.muted), margin, y));
      y += system.height;
    }
  }
  if (footer !== '') {
    y += 34;
    out.push(`<text x="${margin}" y="${y}" font-family="${FONT}" font-size="13" font-weight="700" fill="${xml(palette.accent)}">${xml(footer)}</text>`);
  }
  const height = Math.ceil(y + margin);
  const alt = `Sheet music of “${score.title}”: the melody on a treble staff with the words under the notes.`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="score-title score-desc">`,
    `<title id="score-title">${xml(score.title)}</title>`,
    `<desc id="score-desc">${xml(alt)}</desc>`,
    `<rect width="${width}" height="${height}" fill="${xml(palette.paper)}"/>`,
    ...out,
    '</svg>',
  ].join('\n') + '\n';
}
