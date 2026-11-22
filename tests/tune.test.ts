import { describe, expect, it } from 'vitest';
import { EXAMPLES } from '../src/anthem/examples.ts';
import { encodeState } from '@eurth/style';
import { fromLinkState, toLinkState } from '../src/anthem/link.ts';
import { FREE_SHAPES, KIND_PATTERN, METRES, type LineKind } from '../src/anthem/metre.ts';
import { midiFile } from '../src/anthem/midi.ts';
import { lineSyllables, splitWord, underNotes } from '../src/anthem/syllables.ts';
import { KEYS, SPANS, cleanTune, completeTune, feelFor, keyOf, keysFor, noteName, partFor, perform, pitchOf, rhythm, sungOrder, tempoFor, tuneSeed, writeTune, type Feel } from '../src/anthem/tune.ts';
import { lexicon } from './helpers.ts';

const lex = lexicon();
const teland = EXAMPLES[0]!;
const SHAPES: (readonly LineKind[])[] = [METRES['8787'].lines!, METRES['8686'].lines!, METRES['7777'].lines!, METRES['8888'].lines!, ...FREE_SHAPES];
const FEELS: Feel[] = ['duple', 'triple'];

describe('the rhythm of a stanza', () => {
  it('puts every strong syllable on a strong beat and every weak one off it', () => {
    for (const kinds of SHAPES) {
      for (const feel of FEELS) {
        const r = rhythm(kinds, feel);
        const foot = feel === 'duple' ? 2 : 3;
        expect(r.notes.length, kinds.join()).toBe(kinds.reduce((n, k) => n + KIND_PATTERN[k].length, 0));
        for (const note of r.notes) {
          expect(note.beat % foot === 0, `${kinds.join()} ${feel} line ${note.line} note ${note.index}`).toBe(note.strong);
          expect([1, 2, 3]).toContain(note.dur);
        }
      }
    }
  });

  it('sings one note at a time, in order, with a breath where a line ends early', () => {
    for (const kinds of SHAPES) {
      for (const feel of FEELS) {
        const r = rhythm(kinds, feel);
        const events = [...r.notes.map((n) => ({ beat: n.beat, dur: n.dur })), ...r.rests.map((x) => ({ beat: x.beat, dur: x.dur }))].sort((a, b) => a.beat - b.beat);
        for (let i = 1; i < events.length; i += 1) expect(events[i]!.beat, `${kinds.join()} ${feel}`).toBe(events[i - 1]!.beat + events[i - 1]!.dur);
        for (const rest of r.rests) expect(rest.dur).toBeGreaterThan(0);
        expect(r.length % r.beatsPerBar).toBe(0);
        expect(r.tail).toBeGreaterThanOrEqual(0);
        // No note is held across a bar line, so the score needs no ties.
        for (const note of r.notes) expect(Math.floor(note.beat / r.beatsPerBar)).toBe(Math.floor((note.beat + note.dur - 0.001) / r.beatsPerBar));
      }
    }
  });

  it('gives the three hymn metres the shape hymn books give them', () => {
    // 8.7.8.7 in four: eight bars, starting on the bar line, the short lines ending on a half note.
    const hymn = rhythm(METRES['8787'].lines!, 'duple');
    expect([hymn.lead, hymn.length, hymn.tail, hymn.rests.length]).toEqual([0, 32, 0, 0]);
    expect(hymn.notes.filter((n) => n.dur === 2).map((n) => `${n.line}:${n.index}`)).toEqual(['1:6', '3:6']);
    // Common metre: an upbeat, then eight bars less that beat, the short lines ending on three beats.
    const common = rhythm(METRES['8686'].lines!, 'duple');
    expect([common.lead, common.length, common.tail, common.rests.length]).toEqual([3, 36, 1, 0]);
    expect(common.notes.filter((n) => n.dur === 3).map((n) => `${n.line}:${n.index}`)).toEqual(['1:5', '3:5']);
    // In three, a strong syllable is twice as long as a weak one.
    const sway = rhythm(METRES['7777'].lines!, 'triple');
    expect(sway.beatsPerBar).toBe(3);
    expect(sway.notes.slice(0, 7).map((n) => n.dur)).toEqual([2, 1, 2, 1, 2, 1, 3]);
  });
});

describe('the tune', () => {
  const tunes = EXAMPLES.flatMap((e) => [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => ({ e, seed, tune: writeTune(e.anthem, e.settings.mood, seed * 7919) })));

  it('is the same for the same seed, and has a melody for every stanza', () => {
    for (const { e, seed, tune } of tunes) {
      expect(writeTune(e.anthem, e.settings.mood, seed * 7919)).toEqual(tune);
      expect(tune.feel).toBe(feelFor(e.settings.mood));
      expect(tune.bpm).toBe(tempoFor(e.settings.mood));
      for (const stanza of e.anthem.stanzas) {
        const part = partFor(tune, stanza);
        expect(part, e.id).toBeDefined();
        expect(part!.lines.map((l) => l.length)).toEqual(stanza.kinds.map((k) => KIND_PATTERN[k].length));
      }
    }
    expect(new Set(tunes.map((t) => t.tune.key)).size).toBeGreaterThan(3);
    expect(tuneSeed(teland.anthem)).toBe(tuneSeed(teland.anthem));
  });

  it('stays within a singer’s reach, moves mostly by step and comes home to the keynote', () => {
    let steps = 0;
    let moves = 0;
    for (const { e, tune } of tunes) {
      const [lo, hi] = SPANS[keyOf(tune).span];
      for (const part of tune.parts) {
        const all = part.lines.flat();
        expect(Math.min(...all), e.id).toBeGreaterThanOrEqual(lo);
        expect(Math.max(...all), e.id).toBeLessThanOrEqual(hi);
        // Not a drone: a melody covers at least a fifth.
        expect(Math.max(...all) - Math.min(...all), e.id).toBeGreaterThanOrEqual(4);
        expect(part.lines[3]![part.lines[3]!.length - 1], e.id).toBe(0);
        for (const line of part.lines) {
          for (let i = 1; i < line.length; i += 1) {
            const jump = Math.abs(line[i]! - line[i - 1]!);
            expect(jump, `${e.id}: ${line.join(' ')}`).toBeLessThanOrEqual(4);
            moves += 1;
            if (jump <= 1) steps += 1;
          }
        }
        for (const pitch of all.map((d) => pitchOf(keyOf(tune), d))) {
          expect(pitch).toBeGreaterThanOrEqual(57);
          expect(pitch).toBeLessThanOrEqual(76);
        }
      }
    }
    expect(steps / moves).toBeGreaterThan(0.6);
  });

  it('repeats itself the way hymn tunes do', () => {
    // In the fixed metres most tunes sing two lines to the same notes, or to the same opening.
    let echo = 0;
    let fixed = 0;
    for (const { e, tune } of tunes) {
      if (e.settings.metre === 'free') continue;
      for (const part of tune.parts) {
        fixed += 1;
        const opens = part.lines.map((l) => l.slice(0, 3).join());
        if (new Set(opens).size < 4) echo += 1;
      }
    }
    expect(echo / fixed).toBeGreaterThan(0.6);
  });

  it('keeps its notes when the anthem changes, and writes only what is missing', () => {
    const tune = writeTune(teland.anthem, 'solemn', 5);
    expect(tune.parts.map((p) => p.type)).toEqual(['verse', 'chorus']);
    const noChorus = { ...teland.anthem, stanzas: teland.anthem.stanzas.filter((st) => st.type === 'verse') };
    expect(completeTune(tune, noChorus, 9).parts).toEqual([tune.parts[0]]);
    const back = completeTune(completeTune(tune, noChorus, 9), teland.anthem, 5);
    expect(back.parts[0]).toBe(tune.parts[0]);
    expect(back.parts[1]).toEqual(tune.parts[1]);
    const emu = { ...teland.anthem, stanzas: teland.anthem.stanzas.map((st) => (st.type === 'chorus' ? { ...st, kinds: METRES['8888'].lines! } : st)) };
    const withEmu = completeTune(tune, emu, 5);
    expect(withEmu.parts[0]).toBe(tune.parts[0]);
    expect(withEmu.parts[1]!.lines.map((l) => l.length)).toEqual([8, 8, 8, 8]);
  });

  it('names its notes, and moves to another key only where the melody still lies well', () => {
    const key = (id: string) => KEYS.find((k) => k.id === id)!;
    expect([pitchOf(key('C'), 0), noteName(key('C'), 0)]).toEqual([60, 'C 4']);
    expect([pitchOf(key('D'), 2), noteName(key('D'), 2)]).toEqual([66, 'F sharp 4']);
    expect([pitchOf(key('Bb'), -1), noteName(key('Bb'), -1)]).toEqual([57, 'A 3']);
    expect([pitchOf(key('Eb'), -3), noteName(key('Eb'), -3)]).toEqual([58, 'B flat 3']);
    expect([pitchOf(key('G'), 5), noteName(key('G'), 5)]).toEqual([76, 'E 5']);
    expect(keysFor({ key: 'C', feel: 'duple', bpm: 80, parts: [] }).map((k) => k.id)).toEqual(['Bb', 'C', 'D']);
    expect(keysFor({ key: 'F', feel: 'duple', bpm: 80, parts: [] }).map((k) => k.id)).toEqual(['Eb', 'F', 'G']);
  });

  it('is read back from a link warily', () => {
    const tune = writeTune(teland.anthem, 'solemn', 5);
    expect(cleanTune(JSON.parse(JSON.stringify(tune)))).toEqual(tune);
    for (const junk of [null, 7, 'x', [], {}, { key: 'H', feel: 'duple', parts: [] }, { ...tune, feel: 'swing' }, { ...tune, parts: [{ type: 'verse', kinds: ['T8'], lines: [] }] }, { ...tune, parts: [{ ...tune.parts[0], lines: [[1], [2], [3], [4]] }] }, { ...tune, parts: [{ ...tune.parts[0], kinds: ['X', 'T7', 'T8', 'T7'] }] }]) {
      expect(cleanTune(junk)).toBeNull();
    }
    const wild = cleanTune({ ...tune, bpm: 1e9, parts: [{ ...tune.parts[0], lines: tune.parts[0]!.lines.map((l) => l.map(() => 99)) }] })!;
    expect(wild.bpm).toBe(160);
    expect(Math.max(...wild.parts[0]!.lines.flat())).toBe(SPANS[keyOf(tune).span][1]);
    expect(cleanTune({ ...tune, bpm: 'fast' })!.bpm).toBe(88);
  });
});

describe('the anthem as it is sung', () => {
  it('brings the chorus back after every verse', () => {
    expect(sungOrder(teland.anthem)).toEqual([0, 1, 2, 1]);
    const three = EXAMPLES.find((e) => e.id === 'skarholt')!;
    expect(sungOrder(three.anthem)).toEqual([0, 1, 2, 1, 3, 1]);
    const none = EXAMPLES.find((e) => e.id === 'hallowmere')!;
    expect(sungOrder(none.anthem)).toEqual([0, 1]);
  });

  it('is one unbroken line of notes after a bar counted in', () => {
    for (const e of EXAMPLES) {
      const tune = writeTune(e.anthem, e.settings.mood, 11);
      const sung = perform(e.anthem, tune);
      expect(sung.unsung, e.id).toEqual([]);
      expect(sung.notes.length, e.id).toBe(sungOrder(e.anthem).reduce((n, i) => n + e.anthem.stanzas[i]!.kinds.reduce((m, k) => m + KIND_PATTERN[k].length, 0), 0));
      expect(sung.countIn).toHaveLength(sung.beatsPerBar);
      for (let i = 1; i < sung.notes.length; i += 1) expect(sung.notes[i]!.start, e.id).toBeGreaterThanOrEqual(sung.notes[i - 1]!.start + sung.notes[i - 1]!.dur);
      // The first strong beat falls on the bar line after the count-in.
      const first = sung.notes[0]!;
      const upbeat = KIND_PATTERN[e.anthem.stanzas[0]!.kinds[0]!][0] === 'w';
      expect(first.start, e.id).toBe(upbeat ? sung.beatsPerBar - 1 : sung.beatsPerBar);
      expect(sung.total).toBeGreaterThan(sung.notes[sung.notes.length - 1]!.start);
      expect(sung.passes.map((p) => p.stanza)).toEqual(sungOrder(e.anthem));
    }
  });

  it('lets a stanza that starts on the upbeat take that beat from the bar before', () => {
    const common = EXAMPLES.find((e) => e.id === 'ilvenna')!;
    const sung = perform(common.anthem, writeTune(common.anthem, 'hopeful', 3));
    // Common metre in four: each stanza is eight bars, upbeat included.
    const starts = sung.passes.map((p) => p.start);
    expect(starts.map((s, i) => (i === 0 ? s : s - starts[i - 1]!))).toEqual([3, 32, 32, 32]);
  });
});

describe('the syllables of a line', () => {
  const say = (text: string, pattern: string | null, own = {}) => lineSyllables(text, lex, own, pattern).syllables.map((s) => (s.joins ? (s.text.endsWith('-') ? s.text : `${s.text}-`) : `${s.text} `)).join('').trim();

  it('cuts a line into the syllables it is sung on, punctuation and all', () => {
    expect(say('Home of patient sons and daughters,', KIND_PATTERN.T8)).toBe('Home of pa-tient sons and daugh-ters,');
    expect(say('Every road shall lead us home;', KIND_PATTERN.T7)).toBe('Ev-ery road shall lead us home;');
    expect(say('From Selunna to the waters,', KIND_PATTERN.T8, { selunna: '010' })).toBe('From Se-lun-na to the wa-ters,');
    expect(say('The lantern burns above the bay,', KIND_PATTERN.I8)).toBe('The lan-tern burns a-bove the bay,');
    expect(say('From the uplands to the tide-line,', KIND_PATTERN.T8)).toBe('From the up-lands to the tide-line,');
    expect(say('“Rise!” they cried — and rose.', null)).toBe('“Rise!” they cried— and rose.');
  });

  it('has as many syllables as the line has beats, for every line of every example', () => {
    for (const e of EXAMPLES) {
      for (const stanza of e.anthem.stanzas) {
        stanza.lines.forEach((line, li) => {
          const pattern = KIND_PATTERN[stanza.kinds[li]!];
          const { syllables, count } = lineSyllables(line.text, lex, e.settings.own, pattern);
          expect(count, line.text).toBe(pattern.length);
          expect(syllables.map((s) => s.text).join(''), line.text).toBe(line.text.replace(/\s+/g, ''));
          // Nearly every word can be cut where it should be; none comes out in more pieces.
          expect(syllables.length, line.text).toBeLessThanOrEqual(count);
          expect(syllables.length, line.text).toBeGreaterThanOrEqual(count - 1);
        });
      }
    }
  });

  it('cuts words as a singer would expect', () => {
    expect(splitWord('harbour', 2)).toEqual(['har', 'bour']);
    expect(splitWord('together', 3)).toEqual(['to', 'ge', 'ther']);
    expect(splitWord('Calderwyn', 3)).toEqual(['Cal', 'der', 'wyn']);
    expect(splitWord('heaven', 1)).toEqual(['heaven']);
    expect(splitWord('glorious', 2).join('')).toBe('glorious');
    expect(splitWord('glorious', 2)).toHaveLength(2);
    expect(splitWord('strength', 2)).toEqual(['strength']);
    expect(splitWord("o'er", 1)).toEqual(["o'er"]);
    expect(splitWord('homeward', 2)).toEqual(['home', 'ward']);
    expect(splitWord('every', 2)).toEqual(['ev', 'ery']);
    expect(splitWord('meeting', 2)).toEqual(['meet', 'ing']);
    expect(splitWord('running', 2)).toEqual(['run', 'ning']);
    expect(splitWord('singing', 2)).toEqual(['sing', 'ing']);
    expect(splitWord('reply', 2)).toEqual(['re', 'ply']);
    expect(splitWord('across', 2)).toEqual(['a', 'cross']);
    expect(splitWord('uplands', 2)).toEqual(['up', 'lands']);
    expect(splitWord('daybreak', 2)).toEqual(['day', 'break']);
    expect(splitWord('country', 2)).toEqual(['coun', 'try']);
    expect(splitWord('between', 2)).toEqual(['be', 'tween']);
    expect(splitWord('people', 2)).toEqual(['peo', 'ple']);
    expect(splitWord('daughters', 2)).toEqual(['daugh', 'ters']);
  });

  it('lays syllables under notes, and says when they don’t come out even', () => {
    const three = [{ text: 'Te', joins: true }, { text: 'land,', joins: false }, { text: 'rise', joins: false }];
    expect(underNotes(three, 3)).toEqual({ under: three.map((s) => ({ ...s, held: false })), fits: true });
    const short = underNotes(three, 5);
    expect(short.fits).toBe(false);
    expect(short.under.map((u) => u.text)).toEqual(['Te', 'land,', 'rise', '', '']);
    expect(short.under[4]!.held).toBe(true);
    const long = underNotes(three, 2);
    expect(long.under.map((u) => u.text)).toEqual(['Te', 'land, rise']);
    expect(long.fits).toBe(false);
  });
});

describe('the tune as a MIDI file', () => {
  const tune = writeTune(teland.anthem, 'solemn', 5);
  const sung = perform(teland.anthem, tune);
  const file = midiFile(teland.anthem, tune, (stanza, line, index) => `${stanza}${line}${index}`);
  const text = (from: number, to: number) => String.fromCharCode(...file.subarray(from, to));

  it('is a well-formed file of one track', () => {
    expect(text(0, 4)).toBe('MThd');
    expect([...file.subarray(4, 14)]).toEqual([0, 0, 0, 6, 0, 0, 0, 1, 1, 224]);
    expect(text(14, 18)).toBe('MTrk');
    const length = new DataView(file.buffer).getUint32(18);
    expect(file.length).toBe(22 + length);
    expect([...file.subarray(file.length - 3)]).toEqual([0xff, 0x2f, 0x00]);
  });

  it('holds every note, a syllable to each, at the tune’s tempo', () => {
    // Walk the track: delta time, then an event.
    let at = 22;
    let on = 0;
    let off = 0;
    let lyrics = 0;
    let tempo = 0;
    const pitches: number[] = [];
    while (at < file.length) {
      while (file[at]! & 0x80) at += 1;
      at += 1;
      const status = file[at]!;
      if (status === 0xff) {
        const type = file[at + 1]!;
        const size = file[at + 2]!;
        if (type === 0x05) lyrics += 1;
        if (type === 0x51) tempo = (file[at + 3]! << 16) | (file[at + 4]! << 8) | file[at + 5]!;
        at += 3 + size;
      } else if (status === 0xc0) at += 2;
      else {
        if (status === 0x90) {
          on += 1;
          pitches.push(file[at + 1]!);
        } else if (status === 0x80) off += 1;
        at += 3;
      }
    }
    expect(on).toBe(sung.notes.length);
    expect(off).toBe(on);
    expect(lyrics).toBe(on);
    expect(pitches).toEqual(sung.notes.map((n) => n.pitch));
    expect(Math.round(60_000_000 / tempo)).toBe(tune.bpm);
  });
});

describe('the tune in the link', () => {
  it('travels with the words, note for note, and costs little', () => {
    for (const e of EXAMPLES) {
      const tune = writeTune(e.anthem, e.settings.mood, 17);
      const state = toLinkState(e.settings, e.anthem, tune);
      const back = fromLinkState(JSON.parse(JSON.stringify(state)));
      expect(back?.tune, e.id).toEqual(tune);
      expect(back?.anthem, e.id).toEqual(e.anthem);
      expect(encodeState(state).length - encodeState(e.state).length, e.id).toBeLessThan(120 * tune.parts.length);
    }
  });

  it('is left out when there is none, and a link without one still opens', () => {
    expect(toLinkState(teland.settings, teland.anthem)).toEqual(teland.state);
    expect(toLinkState(teland.settings, teland.anthem, null).u).toBeUndefined();
    expect(fromLinkState(teland.state)?.tune).toBeNull();
    // No words, no tune.
    expect(toLinkState(teland.settings, null, writeTune(teland.anthem, 'solemn', 1)).u).toBeUndefined();
  });

  it('is dropped, and the words kept, when it can’t be read', () => {
    for (const u of [7, 'x', [], [1, 0, 80], [99, 0, 80, []], [1, 0, 80, [['v', '0101', 'abc']]], [1, 0, 80, [['v', '0909', 'mmmmmmmm.mmmmmmm.mmmmmmmm.mmmmmmm']]], [1, 0, 80, [['v', '0101', '<script>']]]]) {
      const back = fromLinkState({ ...teland.state, u });
      expect(back?.anthem).toEqual(teland.anthem);
      expect(back?.tune).toBeNull();
    }
  });
});

describe('the sheet music', () => {
  const wordsFor = (e: (typeof EXAMPLES)[number]) =>
    e.anthem.stanzas.map((st) => st.lines.map((line, li) => underNotes(lineSyllables(line.text, lex, e.settings.own, KIND_PATTERN[st.kinds[li]!]).syllables, KIND_PATTERN[st.kinds[li]!].length).under));

  it('prints each melody once, with the words of every stanza sung to it underneath', async () => {
    const { layoutScore } = await import('../src/anthem/score.ts');
    const score = layoutScore(teland.anthem, teland.settings, writeTune(teland.anthem, 'solemn', 5), wordsFor(teland));
    expect(score.parts.map((p) => p.title)).toEqual(['Verses 1 and 2', 'Chorus']);
    expect(score.sub).toMatch(/^National anthem of Teland · [A-G]( flat)? major · 76 beats a minute$/);
    for (const part of score.parts) expect(part.systems).toHaveLength(4);
    const first = score.parts[0]!.systems[0]!;
    const texts = first.marks.flatMap((m) => (m.t === 'text' ? [m.text] : []));
    expect(texts).toEqual(expect.arrayContaining(['1.', '2.', 'Home', 'pa', 'tient', 'daugh', 'ters,', 'Give', 'home', 'ward']));
    expect(first.alt).toMatch(/^Line 1\. Notes: .* quarter.*\. Words: Home of patient sons and daughters, \/ Give the homeward fleet a greeting,$/);
    const three = EXAMPLES.find((e) => e.id === 'skarholt')!;
    expect(layoutScore(three.anthem, three.settings, writeTune(three.anthem, 'march', 5), wordsFor(three)).parts.map((p) => p.title)).toEqual(['Verses 1 to 3', 'Chorus']);
  });

  it('draws a note for every syllable, inside its system, for every example in both sways', async () => {
    const { layoutScore, scoreSvg } = await import('../src/anthem/score.ts');
    const { LIGHT } = await import('../src/anthem/sheet.ts');
    for (const e of EXAMPLES) {
      for (const seed of [3, 4]) {
        const tune = { ...writeTune(e.anthem, e.settings.mood, seed), feel: seed === 3 ? ('duple' as const) : ('triple' as const) };
        const score = layoutScore(e.anthem, e.settings, tune, wordsFor(e));
        const heads = score.parts.flatMap((p) => p.systems.flatMap((s) => s.marks.filter((m) => m.t === 'glyph' && (m.g === 'noteheadBlack' || m.g === 'noteheadHalf'))));
        expect(heads.length, e.id).toBe(tune.parts.reduce((n, p) => n + p.lines.flat().length, 0));
        for (const part of score.parts) {
          for (const system of part.systems) {
            expect(system.marks.filter((m) => m.t === 'glyph' && m.g === 'gClef')).toHaveLength(1);
            for (const m of system.marks) {
              const xs = m.t === 'line' ? [m.x1, m.x2] : [m.x];
              const ys = m.t === 'line' ? [m.y1, m.y2] : [m.y];
              for (const x of xs) expect(x >= 0 && x <= system.width, `${e.id}: ${JSON.stringify(m)}`).toBe(true);
              for (const y of ys) expect(y >= 0 && y <= system.height, `${e.id}: ${JSON.stringify(m)}`).toBe(true);
            }
          }
        }
        const svg = scoreSvg(score, LIGHT, 'anthem.eurth.org');
        expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 872 \d+"/);
        expect(svg).not.toContain('NaN');
        expect(svg).not.toContain('undefined');
      }
    }
  });

  it('never lets a title or a typed line become markup in the picture', async () => {
    const { layoutScore, scoreSvg } = await import('../src/anthem/score.ts');
    const { LIGHT } = await import('../src/anthem/sheet.ts');
    const nasty = { ...teland.anthem, title: '<script>alert(1)</script>', stanzas: teland.anthem.stanzas.map((st, i) => (i === 0 ? { ...st, lines: st.lines.map((l, li) => (li === 0 ? { ...l, text: '<b>Home</b> & "hearth" of sons and daughters', typed: true } : l)) } : st)) };
    const words = nasty.stanzas.map((st) => st.lines.map((line, li) => underNotes(lineSyllables(line.text, lex, {}, KIND_PATTERN[st.kinds[li]!]).syllables, KIND_PATTERN[st.kinds[li]!].length).under));
    const svg = scoreSvg(layoutScore(nasty, teland.settings, writeTune(nasty, 'solemn', 5), words), LIGHT);
    expect(svg).not.toContain('<script>');
    expect(svg).not.toContain('<b>');
    expect(svg).toContain('&lt;script&gt;');
  });
});
