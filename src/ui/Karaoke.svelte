<script lang="ts">
  /*
   * Sing along: the anthem in large letters, a stanza at a time, each syllable lighting up as
   * its note sounds. Nothing listens: it plays and shows, and the singing is yours. A syllable
   * that has been sung is underlined as well as coloured, and nothing slides or bounces.
   */
  import { faBackwardStep, faMicrophoneLines, faPause, faPlay, faXmark } from '@fortawesome/free-solid-svg-icons';
  import Icon from '@eurth/style/components/Icon.svelte';
  import type { Anthem } from '../anthem/generate.ts';
  import type { UnderNote } from '../anthem/syllables.ts';
  import { MAX_BPM, MIN_BPM, type Performance } from '../anthem/tune.ts';
  import { playback } from './playback.svelte.ts';

  let {
    open = $bindable(false),
    anthem,
    sung,
    words,
    bpm,
    ontempo,
  }: {
    open: boolean;
    anthem: Anthem;
    sung: Performance;
    /** For each stanza and line, what is sung on each note. */
    words: UnderNote[][][];
    bpm: number;
    ontempo: (bpm: number) => void;
  } = $props();

  let dialog: HTMLDialogElement;

  $effect(() => {
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  });

  // The stanza being sung, or the first one while the bar is counted in.
  const note = $derived(playback.note);
  const stanzaIndex = $derived(note?.stanza ?? sung.passes[0]?.stanza ?? 0);
  const stanza = $derived(anthem.stanzas[stanzaIndex]);
  // Which time through the stanzas this is, to say what comes next.
  const pass = $derived.by(() => {
    if (!note) return 0;
    const found = sung.passes.findIndex((p) => note.start >= p.start - 0.001 && note.start < p.end + 0.001);
    return found === -1 ? 0 : found;
  });
  const next = $derived(sung.passes[pass + 1]);
  const name = (index: number) => {
    const st = anthem.stanzas[index];
    if (!st) return '';
    return st.type === 'chorus' ? 'Chorus' : `Verse ${anthem.stanzas.slice(0, index + 1).filter((s) => s.type === 'verse').length}`;
  };
  /** Whether a syllable has been sung, is being sung, or is still to come. */
  const state = (line: number, index: number) => {
    if (!note || note.stanza !== stanzaIndex) return 'ahead';
    if (line < note.line || (line === note.line && index < note.index)) return 'sung';
    return line === note.line && index === note.index ? 'now' : 'ahead';
  };

  function toggle() {
    if (!playback.playing) playback.start(sung);
    else if (playback.paused) playback.resume();
    else playback.pause();
  }

  function close() {
    playback.stop();
    open = false;
  }
</script>

<dialog bind:this={dialog} class="eu-dialog karaoke" onclose={close} aria-labelledby="karaoke-title">
  <div class="eu-dialog-top">
    <h2 id="karaoke-title"><Icon icon={faMicrophoneLines} /> Sing along: {anthem.title}</h2>
    <button type="button" class="eu-btn eu-btn--quiet eu-btn--icon" aria-label="Close" onclick={() => dialog.close()}><Icon icon={faXmark} /></button>
  </div>

  <div class="stage">
    <p class="eu-kicker">
      {name(stanzaIndex)}
      {#if playback.counting > 0}<span class="count"> · {playback.counting} of {sung.countIn.length}</span>{/if}
    </p>
    <!-- The words are read out by pressing Play on the sheet's own text; here they would only chatter. -->
    <div class="words" aria-hidden="true">
      {#each stanza?.lines ?? [] as _, li (li)}
        <p class="line">
          {#each words[stanzaIndex]?.[li] ?? [] as under, ni (ni)}{#if !under.held}<span class={state(li, ni)}>{under.text}</span>{under.joins ? '' : ' '}{/if}{/each}
        </p>
      {/each}
    </div>
    <p class="eu-visually-hidden">{stanza?.lines.map((l) => l.text).join(' ')}</p>
    <p class="eu-muted then">{next ? `Then: ${name(next.stanza).toLowerCase()}` : playback.playing ? 'The last time through.' : 'Press Play, wait for the bar to be counted in, and sing.'}</p>
  </div>

  <div class="controls">
    <button type="button" class="eu-btn eu-btn--primary" onclick={toggle}>
      <Icon icon={playback.playing && !playback.paused ? faPause : faPlay} />
      {playback.playing ? (playback.paused ? 'Carry on' : 'Pause') : 'Play'}
    </button>
    <button type="button" class="eu-btn" onclick={() => playback.start(sung)}><Icon icon={faBackwardStep} /> From the top</button>
    <label class="eu-field tempo" for="karaoke-tempo">
      <span class="eu-label">Tempo: <output class="eu-data" for="karaoke-tempo">{bpm}</output> beats a minute</span>
      <input id="karaoke-tempo" class="eu-range" type="range" min={MIN_BPM} max={MAX_BPM} step="2" value={bpm} style:--fill="{((bpm - MIN_BPM) / (MAX_BPM - MIN_BPM)) * 100}%" onchange={(e) => ontempo(Number(e.currentTarget.value))} />
    </label>
  </div>
  <p class="eu-help">Nothing listens to you: there is no microphone here. The tune plays, the words light up, and how it sounds is between you and the neighbours.</p>
</dialog>

<style>
  .karaoke {
    width: min(100vw - var(--space-4) * 2, 880px);
  }

  .stage {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-6) 0;
  }

  .stage p {
    margin: 0;
  }

  .words {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .line {
    font: var(--type-title-lg);
  }

  .ahead {
    color: var(--ink-muted);
  }

  .sung {
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 0.2em;
  }

  .now {
    border-radius: var(--radius-sm);
    background: var(--highlight);
    color: var(--on-highlight);
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: end;
  }

  .tempo {
    flex: 1 1 220px;
  }

  @media (max-width: 600px) {
    .line {
      font: var(--type-title);
    }
  }
</style>
