// A picture of how a line sits on its beats, for the guide and the glossary: a row of beats,
// the strong ones large, with the line's syllables under them. Where the stressed syllable of
// a longer word lands on a weak beat, the beat is crossed out: that is the line going wrong.
//
// A line is given the way the guide writes it, split into syllables with the stressed ones in
// capitals: "FROM the HIGH-lands TO the WA-ters". Colours come in from outside, as for every
// picture Anthem draws.

export interface BeatRow {
  /** The line in syllables, a hyphen inside a word, the stressed syllables in capitals. */
  marked: string;
  /** The beats it is sung to: S strong, w weak. */
  pattern: string;
}

export interface DiagramColours {
  paper: string;
  ink: string;
  muted: string;
  accent: string;
  danger: string;
}

interface Cell {
  text: string;
  stressed: boolean;
  /** A syllable of a word of more than one. */
  inWord: boolean;
  joins: boolean;
}

function cells(marked: string): Cell[] {
  const out: Cell[] = [];
  for (const word of marked.split(/\s+/).filter(Boolean)) {
    const parts = word.split('-').filter(Boolean);
    parts.forEach((text, i) => out.push({ text, stressed: text === text.toUpperCase() && /\p{L}/u.test(text), inWord: parts.length > 1, joins: i + 1 < parts.length }));
  }
  return out;
}

/** The syllables whose stress falls on a weak beat: what makes a line unsingable. */
export function clashes(row: BeatRow): string[] {
  return cells(row.marked)
    .filter((cell, i) => cell.inWord && cell.stressed && row.pattern[i] === 'w')
    .map((cell) => cell.text);
}

const xml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = 'system-ui, Arial, sans-serif';
const CELL = 78;
const SIDE = 26;
const ROW = 78;

export function beatDiagram(rows: readonly BeatRow[], colours: DiagramColours): { svg: string; alt: string; width: number; height: number } {
  const longest = Math.max(1, ...rows.map((row) => Math.max(row.pattern.length, cells(row.marked).length)));
  const width = SIDE * 2 + longest * CELL;
  const height = 22 + rows.length * ROW;
  const out: string[] = [];
  const said: string[] = [];
  rows.forEach((row, r) => {
    const top = 22 + r * ROW;
    const list = cells(row.marked);
    const wrong = new Set(clashes(row));
    list.forEach((cell, i) => {
      const x = SIDE + i * CELL + CELL / 2;
      const beat = row.pattern[i];
      const clash = wrong.has(cell.text) && beat === 'w' && cell.inWord && cell.stressed;
      if (beat === 'S') out.push(`<circle cx="${x}" cy="${top + 12}" r="10" fill="${xml(colours.accent)}"/>`);
      else if (beat === 'w') out.push(`<circle cx="${x}" cy="${top + 12}" r="5" fill="${xml(colours.muted)}"/>`);
      if (clash) {
        // Crossed out as well as coloured, so it reads without the colour.
        out.push(`<path d="M${x - 13} ${top - 1}L${x + 13} ${top + 25}M${x + 13} ${top - 1}L${x - 13} ${top + 25}" stroke="${xml(colours.danger)}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`);
      }
      out.push(`<text x="${x}" y="${top + 52}" font-family="${FONT}" font-size="21" font-weight="${cell.stressed ? 700 : 400}" text-anchor="middle" fill="${xml(clash ? colours.danger : colours.ink)}">${xml(cell.text)}${cell.joins ? '-' : ''}</text>`);
    });
    said.push(`${row.marked} (${list.length} syllables${wrong.size > 0 ? `; the stress of ${[...wrong].join(' and ')} falls on a weak beat` : ''})`);
  });
  const svg = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`, `<rect width="${width}" height="${height}" fill="${xml(colours.paper)}"/>`, ...out, '</svg>'].join('\n');
  return { svg, alt: `Beats and syllables, strong beats large and stressed syllables in capitals: ${said.join('; ')}.`, width, height };
}
