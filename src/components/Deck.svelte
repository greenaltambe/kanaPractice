<script>
  // The current row as karuta cards on top of the stack still to come
  import { getKanaForStage } from '../lib/data/index.js';
  import { getStageSegments } from '../lib/engine/progression.js';
  import Mascot from './Mascot.svelte';
  import { speakKana } from '../lib/utils/audio.js';

  let { stage, total, stats = {}, children } = $props();

  let romaji = $derived(Object.fromEntries(getKanaForStage(stage.id).map(k => [k.kana, k.romaji[0]])));
  let segments = $derived(getStageSegments(stats, stage.id));
  let learned = $derived(segments.filter(s => s.mastered).length);
</script>

<section class="deck stack-card">
  <span class="koro"><Mascot size={64} /></span>
  <p class="meta">Stage {stage.id} of {total}, {learned} of {segments.length} learned</p>
  <!-- Lines break between words only, never inside "T-Row" -->
  <h1>{#each stage.name.split(' ') as word}<span>{word}</span>{' '}{/each}</h1>

  <ul>
    {#each segments as card, i (card.kana)}
      <li style:--tilt={`${(i - (segments.length - 1) / 2) * 3}deg`} style:--delay={`${i * 60}ms`}>
        <button class:mastered={card.mastered} onclick={() => speakKana(card.kana)} aria-label={`Hear ${card.kana}, ${romaji[card.kana]}`}>
          <span class="glyph" lang="ja">{card.kana}</span>
          <span class="reading">{romaji[card.kana]}</span>
          <span class="fill" style:width={`${card.fill * 100}%`}></span>
        </button>
      </li>
    {/each}
  </ul>

  <p class="hint">Tap a card to hear it. 3 quick right answers in a row finish it.</p>
  {@render children?.()}
</section>

<style>
  .koro { position: absolute; top: -20px; right: 14px; line-height: 0; }
  @media (max-width: 560px) { .koro { right: 4px; } .koro :global(svg) { width: 48px; height: 50px; } }

  .meta, .hint { font-size: 0.85rem; color: var(--text-muted); }
  h1 { font-size: 1.6rem; text-wrap: balance; }
  h1 span { white-space: nowrap; }

  ul { list-style: none; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 18px 0 14px; }
  li { rotate: var(--tilt); animation: rise 0.35s var(--delay) backwards; }

  button { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; width: clamp(54px, 13vw, 76px); aspect-ratio: 3 / 4; overflow: hidden; border: 3px solid var(--brush); border-radius: 10px; background: var(--bg); transition: transform 0.18s; }
  button:hover { transform: translateY(-8px) scale(1.04); }
  button:active { transform: translateY(-2px) scale(0.96); }
  button.mastered { border-color: var(--primary); }
  .glyph { font-family: var(--font-brush); font-size: clamp(1.5rem, 6vw, 2.2rem); font-weight: 600; line-height: 1.2; white-space: nowrap; }
  .reading { font-size: 0.75rem; color: var(--text-muted); }
  .fill { position: absolute; left: 0; bottom: 0; height: 6px; background: var(--primary); }
  .deck :global(.start-btn) { width: min(100%, 340px); }
</style>
