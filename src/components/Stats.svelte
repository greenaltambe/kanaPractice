<script>
  import Heatmap from './Heatmap.svelte';
  import { getAllKana } from '../lib/data/index.js';
  import Icon from '../lib/components/Icon.svelte';
  import { getWeakKana } from '../lib/engine/review.js';
  import { speakKana } from '../lib/utils/audio.js';
  import DailyProgress from './DailyProgress.svelte';

  let { stats = {}, onResetStats, onStartPractice, onStartMode } = $props();

  const allKana = getAllKana();

  let totalReviews = $derived.by(() => {
    return Object.values(stats).reduce((acc, s) => acc + (s.totalSeen || 0), 0);
  });

  let totalCorrect = $derived.by(() => {
    return Object.values(stats).reduce((acc, s) => acc + (s.totalCorrect || 0), 0);
  });

  let overallAccuracy = $derived.by(() => {
    return totalReviews > 0 ? Math.round((totalCorrect / totalReviews) * 100) : 0;
  });

  let strongCount = $derived.by(() => {
    return Object.values(stats).filter(s => (s.box || 1) >= 4 && s.totalSeen >= 3).length;
  });

  let weakestKanaList = $derived(
    getWeakKana(stats).map(item => ({ ...item, romaji: item.romaji[0] }))
  );

  let confusionList = $derived.by(() => {
    const list = [];
    for (const [kana, s] of Object.entries(stats)) {
      if (s.confusionMap) {
        for (const [wrongInput, count] of Object.entries(s.confusionMap)) {
          if (wrongInput && wrongInput !== '(empty)' && wrongInput !== '(skipped)' && count >= 1) {
            list.push({
              kana,
              typed: wrongInput,
              count,
            });
          }
        }
      }
    }
    return list.sort((a, b) => b.count - a.count).slice(0, 8);
  });
</script>

<div class="stats">
  <h1>Your progress</h1>

  <DailyProgress />

  {#if totalReviews === 0}
    <div class="empty">
      <p>No answers yet. Practice a few cards and your accuracy, weak spots and mix-ups will show up here.</p>
      <button class="btn-primary" onclick={onStartPractice}>Start practicing</button>
    </div>
  {:else}
    <dl class="totals">
      <div>
        <dt>Answers</dt>
        <dd>{totalReviews.toLocaleString()}</dd>
      </div>
      <div>
        <dt>Accuracy</dt>
        <dd>{overallAccuracy}%</dd>
      </div>
      <div>
        <dt>Fast recall</dt>
        <dd>{strongCount}<small> of {allKana.length}</small></dd>
        <dd class="note">answered quickly, several times</dd>
      </div>
    </dl>
  {/if}

  {#if weakestKanaList.length > 0 || confusionList.length > 0}
    <div class="trouble">
      {#if weakestKanaList.length > 0}
        <section class="panel">
          <div class="panel-header">
            <h2>Needs practice</h2>
            {#if weakestKanaList.length >= 2}
              <button class="btn-quiet drill-btn" onclick={() => onStartMode?.('weak')}>Practice these</button>
            {/if}
          </div>
          <ul class="weak">
            {#each weakestKanaList as item}
              <li>
                <button class="say glyph" lang="ja" onclick={() => speakKana(item.kana)} aria-label={`Hear ${item.kana}`}>{item.kana}<Icon name="volume" size={13} /></button>
                <span class="romaji">{item.romaji}</span>
                <span class="track"><span class:low={item.accuracy < 50} style:width={`${item.accuracy}%`}></span></span>
                <span class="percent">{item.accuracy}%</span>
                <span class="misses">{item.wrong} missed of {item.seen}</span>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if confusionList.length > 0}
        <section class="panel">
          <h2>Mix-ups</h2>
          <ul class="mixups">
            {#each confusionList as item}
              <li>
                <button class="say glyph" lang="ja" onclick={() => speakKana(item.kana)} aria-label={`Hear ${item.kana}`}>{item.kana}<Icon name="volume" size={13} /></button>
                <span>typed as <strong>{item.typed}</strong></span>
                <span class="times">{item.count}&times;</span>
              </li>
            {/each}
          </ul>
        </section>
      {/if}
    </div>
  {/if}

  <section class="panel">
    <h2>Kana chart</h2>
    <Heatmap {stats} />
  </section>

  {#if totalReviews > 0}
    <button class="btn-quiet reset-stats-btn" onclick={onResetStats}>
      <Icon name="rotateCcw" size={14} />
      <span>Reset progress</span>
    </button>
  {/if}
</div>

<style>
  .stats {
    display: flex;
    flex-direction: column;
    gap: 20px;
    width: 100%;
    max-width: 960px;
    margin: 0 auto;
    padding: 24px 16px 48px;
  }

  h1 {
    font-size: 1.7rem;
  }

  h2 {
    font-size: 1.15rem;
    margin-bottom: 14px;
  }

  .empty {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
    max-width: 52ch;
  }

  .totals {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    padding: 18px 8px;
    border-radius: var(--radius-lg);
    background: var(--primary);
    color: var(--on-primary);
    text-align: center;
  }

  :global([data-theme="dark"]) .totals {
    background: var(--wash);
    color: var(--text);
  }

  dt {
    font-size: 0.8rem;
    opacity: 0.85;
  }

  dd {
    font-size: clamp(1.5rem, 6vw, 2.4rem);
    font-weight: 700;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
  }

  dd.note {
    padding: 0 4px;
    font-size: 0.8rem;
    font-weight: 400;
    line-height: 1.3;
    opacity: 0.9;
  }

  dd small {
    font-size: 0.8rem;
    font-weight: 400;
  }

  .trouble {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
    align-items: start;
    gap: 20px;
  }

  .panel {
    padding: 18px;
    border-radius: var(--radius-lg);
    border: 2px solid var(--edge);
    background: var(--surface);
  }

  .panel-header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  ul {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .weak li {
    display: grid;
    grid-template-columns: 4.6em 2.6em 1fr auto;
    align-items: center;
    column-gap: 10px;
  }

  .glyph {
    font-family: var(--font-brush);
    font-size: 1.35rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .say {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-width: 3em;
    min-height: 44px;
    padding: 0 6px;
    border: 2px solid var(--edge);
    border-radius: var(--radius-sm);
    box-shadow: 0 3px 0 var(--edge);
  }

  .say :global(svg) { color: var(--primary); }
  .say:active { transform: translateY(3px); box-shadow: none; }

  .romaji,
  .misses {
    font-size: 0.8rem;
    color: var(--text-muted);
  }

  .track {
    height: 8px;
    border-radius: 999px;
    background: var(--wash);
    overflow: hidden;
  }

  .track span {
    display: block;
    height: 100%;
    background: var(--primary);
  }

  .track span.low {
    background: var(--error);
  }

  .percent {
    min-width: 3em;
    text-align: right;
    font-weight: 700;
    font-size: 0.85rem;
    font-variant-numeric: tabular-nums;
  }

  .misses {
    grid-column: 3 / -1;
    margin-top: -4px;
  }

  .mixups li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--line);
  }

  .mixups li:last-child {
    border-bottom: none;
  }

  .mixups .glyph {
    min-width: 2.2em;
  }

  .mixups strong {
    color: var(--error);
  }

  .times {
    margin-left: auto;
    color: var(--text-muted);
    font-size: 0.85rem;
  }

  .reset-stats-btn {
    align-self: center;
    color: var(--danger);
  }
</style>
