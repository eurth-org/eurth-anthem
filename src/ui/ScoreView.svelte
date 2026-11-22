<script lang="ts">
  /*
   * The sheet music, drawn from the marks src/anthem/score.ts lays out: one small SVG to a
   * system, so that a printer may break the page between systems and never through one. Drawn
   * in the page's own ink (currentColor), so it follows the theme and prints dark on white.
   * Words are set as text by Svelte, never as markup.
   */
  import { GLYPHS, UNITS_PER_SPACE } from '../anthem/glyphs.ts';
  import type { Score } from '../anthem/score.ts';

  let { score, madeWith }: { score: Score; madeWith: string } = $props();
  const unit = $derived(score.space / UNITS_PER_SPACE);
</script>

<div class="score">
  <header class="paper-only">
    <p class="title">{score.title}</p>
    <p>{score.sub}</p>
  </header>
  {#each score.parts as part, pi (pi)}
    <section class="part">
      <h3 class="eu-kicker">{part.title}</h3>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div class="eu-scroll" role="region" aria-label="{part.title}: sheet music" tabindex="0">
        {#each part.systems as system, si (si)}
          <svg viewBox="0 0 {system.width} {system.height}" role="img" aria-label={system.alt}>
            {#each system.marks as m, mi (mi)}
              {#if m.t === 'line'}
                <line x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} stroke="currentColor" stroke-width={m.w} />
              {:else if m.t === 'rect'}
                <rect x={m.x} y={m.y} width={m.w} height={m.h} fill="currentColor" />
              {:else if m.t === 'dot'}
                <circle cx={m.x} cy={m.y} r={m.r} fill="currentColor" />
              {:else if m.t === 'glyph'}
                <path d={GLYPHS[m.g].d} transform="translate({m.x} {m.y}) scale({unit} {-unit})" fill="currentColor" />
              {:else}
                <text x={m.x} y={m.y} font-size={m.size} font-weight={m.bold ? 700 : 400} text-anchor={m.anchor} class:muted={m.muted} fill="currentColor">{m.text}</text>
              {/if}
            {/each}
          </svg>
        {/each}
      </div>
    </section>
  {/each}
  <p class="paper-only made">Written with {madeWith}</p>
</div>

<style>
  .score {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .part {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .part h3 {
    margin: 0;
  }

  svg {
    display: block;
    width: 100%;
    /* On a phone the music keeps a size the words can be read at, and scrolls sideways. */
    min-width: 600px;
    height: auto;
    break-inside: avoid;
  }

  .muted {
    fill: var(--ink-muted);
  }

  .paper-only {
    display: none;
  }

  @media print {
    .paper-only {
      display: block;
      margin: 0;
    }

    .paper-only p {
      margin: 0;
    }

    .title {
      font: var(--type-title);
    }

    .made {
      font: var(--type-note);
    }

    svg {
      min-width: 0;
    }

    .muted {
      fill: currentColor;
    }
  }
</style>
