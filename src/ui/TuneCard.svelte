<script lang="ts">
  /*
   * The tune: play it, sing along to it, change its key and tempo, ask for another, and take it
   * away as sheet music or a MIDI file. The notes are written by rule for this anthem (see
   * src/anthem/tune.ts); the sound is made in the browser. Sound stays off until Play is pressed.
   */
  import { faDice, faDownload, faMicrophoneLines, faMusic, faPlay, faPrint, faStop, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
  import { download, fileSlug, onPrefs, pictureFilename, svgToPicture, toast } from '@eurth/style';
  import Icon from '@eurth/style/components/Icon.svelte';
  import { onMount, tick, untrack } from 'svelte';
  import type { Anthem, Settings } from '../anthem/generate.ts';
  import type { Lexicon } from '../anthem/lexicon.ts';
  import { midiFile } from '../anthem/midi.ts';
  import { KIND_PATTERN } from '../anthem/metre.ts';
  import { layoutScore, scoreSvg } from '../anthem/score.ts';
  import type { Measure, Palette } from '../anthem/sheet.ts';
  import { lineSyllables, underNotes, type UnderNote } from '../anthem/syllables.ts';
  import { MAX_BPM, MIN_BPM, keyOf, keysFor, perform, type Tune } from '../anthem/tune.ts';
  import Karaoke from './Karaoke.svelte';
  import ScoreView from './ScoreView.svelte';
  import { stanzaName } from './page.ts';
  import { playback } from './playback.svelte.ts';

  let {
    anthem,
    settings,
    tune,
    lex,
    counted,
    onwords,
    onchange,
    onnew,
    measure,
    palette,
    madeWith,
  }: {
    anthem: Anthem;
    /** The settings the anthem was written with. */
    settings: Settings;
    tune: Tune;
    lex: Lexicon;
    /** Whether the dictionary has arrived: until then a syllable count is a guess, and not to be complained of. */
    counted: boolean;
    /** Called when the words are about to be shown a syllable at a time, so the dictionary can be fetched. */
    onwords: () => void;
    /** The same melody with another key or tempo. */
    onchange: (tune: Tune) => void;
    /** Another melody altogether. */
    onnew: () => void;
    /** How wide a piece of text is, in the page's own fonts. */
    measure: Measure;
    /** The colours a picture to take away is drawn in. */
    palette: Palette;
    /** The line a printed or downloaded sheet ends on. */
    madeWith: string;
  } = $props();

  let karaoke = $state(false);
  let showScore = $state(false);

  const key = $derived(keyOf(tune));
  const sung = $derived(perform(anthem, tune));

  // What is sung on each note of each line, and the lines whose words and notes don't come out even.
  const laid = $derived.by(() => {
    const words: UnderNote[][][] = [];
    const uneven: string[] = [];
    anthem.stanzas.forEach((stanza, si) => {
      words.push(
        stanza.lines.map((line, li) => {
          const notes = KIND_PATTERN[stanza.kinds[li]!].length;
          const pattern = settings.metre === 'free' && line.typed ? null : KIND_PATTERN[line.kind];
          const { syllables, count } = lineSyllables(line.text, lex, settings.own, pattern);
          if (count !== notes) uneven.push(`Line ${li + 1} of ${stanzaName(anthem, si)} has ${count} ${count === 1 ? 'syllable' : 'syllables'} for ${notes} notes: ${count < notes ? 'its last syllable is held' : 'the last note carries the rest'}.`);
          return underNotes(syllables, notes).under;
        }),
      );
    });
    return { words, uneven };
  });

  const where = $derived.by(() => {
    const note = playback.note;
    if (!playback.playing) return '';
    if (!note) return 'One bar is counted in.';
    return `Singing line ${note.line + 1} of ${stanzaName(anthem, note.stanza)}.`;
  });

  function toggle() {
    if (playback.playing) playback.stop();
    else playback.start(sung);
  }

  // A new tempo or key carries on from the note it had reached; new words or a new tune stop it.
  $effect(() => {
    const now = sung;
    untrack(() => {
      const was = playback.sung;
      if (!playback.playing || !was || was === now) return;
      const same = was.notes.length === now.notes.length && was.notes.every((n, i) => n.start === now.notes[i]!.start);
      if (!same) return playback.stop();
      const paused = playback.paused;
      playback.start(now, playback.at >= 0 ? now.notes[playback.at]!.start : 0);
      if (paused) playback.pause();
    });
  });

  onMount(() => {
    // The footer's sound switch stops the tune as well.
    const off = onPrefs((prefs) => {
      if (!prefs.sound) playback.stop();
    });
    return () => {
      off();
      playback.stop();
    };
  });

  // The sheet music is laid out only while it is shown.
  const score = $derived(showScore ? layoutScore(anthem, settings, tune, laid.words, measure) : null);

  function toggleScore() {
    showScore = !showScore;
    if (showScore) onwords();
  }

  async function saveScore(kind: 'svg' | 'png') {
    onwords();
    const svg = scoreSvg(layoutScore(anthem, settings, tune, laid.words, measure), palette, madeWith);
    const name = `${fileSlug(settings.country, 'anthem')}-anthem-sheet-music`;
    if (kind === 'svg') return download(svg, `${name}.svg`, 'image/svg+xml');
    const [, width, height] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg) ?? [];
    // Twice the drawn size, so the notes stay sharp on paper.
    const picture = await svgToPicture(svg, { width: Number(width) * 2, height: Number(height) * 2 });
    const file = pictureFilename(name, picture, 'image/png');
    download(picture, file.filename);
    if (file.note) toast(file.note);
  }

  /** Prints the sheet music and nothing else: the page's print styles look for the mark set here. */
  async function printScore() {
    onwords();
    showScore = true;
    playback.stop();
    await tick();
    const root = document.documentElement;
    const done = () => delete root.dataset.print;
    root.dataset.print = 'score';
    window.addEventListener('afterprint', done, { once: true });
    window.print();
  }

  function saveMidi() {
    const file = midiFile(anthem, tune, (stanza, line, index) => {
      const under = laid.words[stanza]?.[line]?.[index];
      return under && !under.held ? `${under.text}${under.joins ? '' : ' '}` : '';
    });
    download(new Blob([file as BlobPart], { type: 'audio/midi' }), `${fileSlug(settings.country, 'anthem')}-anthem.mid`);
  }
</script>

<section class="eu-card tune" aria-labelledby="tune-title">
  <div class="panel">
  <h2 class="eu-card-title" id="tune-title"><Icon icon={faMusic} /> The tune</h2>
  <p class="eu-help">
    A melody written by rule for this anthem, one note to a syllable: {key.label}, {tune.feel === 'triple' ? 'three' : 'four'} beats to the bar. It stays as it is while you rewrite the words.
  </p>

  <div class="eu-row">
    <button type="button" class="eu-btn eu-btn--primary" onclick={toggle}><Icon icon={playback.playing ? faStop : faPlay} /> {playback.playing ? 'Stop' : 'Play the tune'}</button>
    <button type="button" class="eu-btn" data-click="pop" onclick={() => {
        onwords();
        karaoke = true;
      }}><Icon icon={faMicrophoneLines} /> Sing along</button>
    <button type="button" class="eu-btn eu-btn--risky" data-click="tumble" data-tip="Throws this tune away and writes another" onclick={onnew}><Icon icon={faDice} /> New tune</button>
  </div>
  <p class="eu-muted where" aria-live="polite">{where}</p>

  <div class="dials">
    <label class="eu-field">
      <span class="eu-label">Key</span>
      <select class="eu-select" value={tune.key} onchange={(e) => onchange({ ...tune, key: e.currentTarget.value })} aria-describedby="key-help">
        {#each keysFor(tune) as k (k.id)}<option value={k.id}>{k.label}</option>{/each}
      </select>
    </label>
    <!-- The label names the slider by its id: the output inside it would otherwise take the label for itself. -->
    <label class="eu-field" for="tune-tempo">
      <span class="eu-label">Tempo: <output class="eu-data" for="tune-tempo">{tune.bpm}</output> beats a minute</span>
      <input id="tune-tempo" class="eu-range" type="range" min={MIN_BPM} max={MAX_BPM} step="2" value={tune.bpm} style:--fill="{((tune.bpm - MIN_BPM) / (MAX_BPM - MIN_BPM)) * 100}%" onchange={(e) => onchange({ ...tune, bpm: Number(e.currentTarget.value) })} />
    </label>
  </div>
  <p class="eu-help" id="key-help">A lower key suits lower voices. Only keys in which the melody stays within reach are offered.</p>

  {#if counted && laid.uneven.length > 0}
    <ul class="uneven">
      {#each laid.uneven as note (note)}
        <li><Icon icon={faTriangleExclamation} /> <span>{note}</span></li>
      {/each}
    </ul>
  {/if}

  <div class="eu-row">
    <button type="button" class="eu-btn" aria-pressed={showScore} data-click="pop" onclick={toggleScore}><Icon icon={faMusic} /> Sheet music</button>
    <button type="button" class="eu-btn" data-click="bounce" onclick={printScore}><Icon icon={faPrint} /> Print sheet music</button>
  </div>
  <div class="eu-row">
    <span class="eu-label">Download as</span>
    <button type="button" class="eu-btn" data-click="bounce" data-tip="The tune and its words, for a music program" onclick={saveMidi}><Icon icon={faDownload} /> MIDI</button>
    <button type="button" class="eu-btn" data-click="bounce" data-tip="The sheet music as a picture that stays sharp at any size" onclick={() => saveScore('svg')}><Icon icon={faDownload} /> SVG</button>
    <button type="button" class="eu-btn" data-click="bounce" data-tip="The sheet music as a picture" onclick={() => saveScore('png')}><Icon icon={faDownload} /> PNG</button>
  </div>
  </div>

  {#if score}
    <ScoreView {score} {madeWith} />
  {/if}

  <Karaoke bind:open={karaoke} {anthem} {sung} words={laid.words} bpm={tune.bpm} ontempo={(bpm) => onchange({ ...tune, bpm })} />
</section>

<style>
  .tune,
  .panel {
    gap: var(--space-4);
  }

  .panel {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  /* On paper: the sheet music alone, dark on white. */
  @media print {
    .panel {
      display: none;
    }

    .tune {
      padding: 0;
      background: none;
      color: var(--charcoal);
    }
  }

  .where {
    min-height: 1lh;
    margin: 0;
    font: var(--type-body-sm);
  }

  .dials {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
    gap: var(--space-3);
    align-items: end;
  }

  .uneven {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
    color: var(--caution-text);
    font: var(--type-body-sm);
  }

  .uneven li {
    display: flex;
    gap: var(--space-2);
    align-items: baseline;
  }

  .uneven :global(svg) {
    flex: none;
    width: var(--space-3);
    height: var(--space-3);
  }

  @media (max-width: 600px) {
    .dials {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
