// The pictures on the written pages (the guide, the glossary, the examples), drawn when the
// site is built by the same code the generator uses: lyric sheets, sheet music and beat
// diagrams, each with a description for its alt text. Build time only: this reads the
// pronunciation table from disk.

import { resolveColors } from '@eurth/style';
import tokens from '@eurth/style/tokens.json';
import { readFileSync } from 'node:fs';
import { beatDiagram, type BeatRow } from '../anthem/diagram.ts';
import { DEFAULT_SETTINGS, type Anthem, type Settings } from '../anthem/generate.ts';
import { parseLexicon, type Lexicon } from '../anthem/lexicon.ts';
import { KIND_PATTERN, METRES, type MetreId } from '../anthem/metre.ts';
import { layoutScore, scoreSvg } from '../anthem/score.ts';
import { layoutSheet, sheetAlt, sheetSvg, type Palette } from '../anthem/sheet.ts';
import { lineSyllables, underNotes } from '../anthem/syllables.ts';
import { tuneSeed, writeTune } from '../anthem/tune.ts';

export interface Art {
  src: string;
  alt: string;
  width: number;
  height: number;
}

const light = resolveColors(tokens, 'light');
/** Every picture is a sheet of paper: dark ink on white, in either theme. */
const PAPER: Palette = { paper: light.surface!, ink: light.ink!, muted: light['ink-muted']!, accent: light['accent-fill']! };
const dataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

let table: Lexicon | undefined;
const lexicon = () => (table ??= parseLexicon(readFileSync('src/anthem/generated/lexicon.txt', 'utf8')));

/** The lyric sheet of an anthem: all of it, or its first stanzas only. */
export function sheetArt(anthem: Anthem, settings: Settings, { stanzas = anthem.stanzas.length, width = 720, height = 760 } = {}): Art {
  const shown = { ...anthem, stanzas: anthem.stanzas.slice(0, stanzas) };
  const options = { size: { id: 'art', label: 'Picture', width, height }, palette: PAPER };
  return { src: dataUrl(sheetSvg(shown, settings, options)), alt: sheetAlt(anthem, settings, layoutSheet(shown, settings, options)), width, height };
}

/** The sheet music of an anthem's first stanza, without its title: all four lines, or the first few. */
export function scoreArt(anthem: Anthem, settings: Settings, lines = 4): Art {
  const shown = { ...anthem, stanzas: anthem.stanzas.slice(0, 1) };
  const tune = writeTune(shown, settings.mood, tuneSeed(anthem));
  const words = shown.stanzas.map((st) => st.lines.map((line, li) => underNotes(lineSyllables(line.text, lexicon(), settings.own, KIND_PATTERN[st.kinds[li]!]).syllables, KIND_PATTERN[st.kinds[li]!].length).under));
  const whole = layoutScore(shown, settings, tune, words);
  const score = { ...whole, parts: whole.parts.map((part) => ({ ...part, systems: part.systems.slice(0, lines) })) };
  const svg = scoreSvg(score, PAPER, '', true);
  const [, width, height] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg) ?? [];
  const said = score.parts.flatMap((part) => part.systems.map((system) => system.alt)).join(' ');
  return { src: dataUrl(svg), alt: `Sheet music: the melody on a treble staff with the words under the notes. ${said}`, width: Number(width), height: Number(height) };
}

/** A verse that isn't an anthem (one of the guide's examples), as sheet music. */
export function verseScoreArt(lines: readonly string[], metre: Exclude<MetreId, 'free'>): Art {
  const kinds = METRES[metre].lines!;
  const anthem: Anthem = { title: lines[0] ?? '', titleTyped: false, stanzas: [{ type: 'verse', kinds, lines: lines.map((text, i) => ({ text, role: 'state', kind: kinds[i]!, typed: false, locked: false })) }] };
  return scoreArt(anthem, DEFAULT_SETTINGS);
}

/** Lines on their beats. */
export function beatArt(rows: readonly BeatRow[]): Art {
  const { svg, alt, width, height } = beatDiagram(rows, { ...PAPER, danger: light['danger-text']! });
  return { src: dataUrl(svg), alt, width, height };
}
