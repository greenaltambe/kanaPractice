<script>
  import Plate from './Plate.svelte';
  import StageOverview from './StageOverview.svelte';
  import KanaGrid from './KanaGrid.svelte';
  import PracticeModes from './PracticeModes.svelte';
  import { stages, getKanaByGroups } from '../lib/data/index.js';
  import { getStageSegments } from '../lib/engine/progression.js';
  import { getWeakKana, getUnlockedKana } from '../lib/engine/review.js';
  import { getReadableWords } from '../lib/engine/words.js';

  let { 
    mode = 'guided', 
    currentStageId = 1, 
    selectedGroups = [], 
    stats = {},
    onModeChange,
    onStageSelect,
    onGroupsChange,
    onStartPractice,
    onStartMode 
  } = $props();

  let stage = $derived(stages.find(s => s.id === currentStageId) || stages[0]);
  let segments = $derived(getStageSegments(stats, stage.id));
  let learned = $derived(segments.filter(s => s.mastered).length);
  let selectedCount = $derived(getKanaByGroups(selectedGroups).length);
  let started = $derived(Object.keys(stats).length > 0);
  let unlocked = $derived(getUnlockedKana(stats, stage.id));
</script>

<div class="home" class:custom={mode === 'free'}>
  <section class="today">
    <div class="segmented" role="group" aria-label="Practice mode">
      <button class="mode-tab" class:active={mode === 'guided'} aria-pressed={mode === 'guided'} onclick={() => onModeChange?.('guided')}>
        Guided
      </button>
      <button class="mode-tab" class:active={mode === 'free'} aria-pressed={mode === 'free'} onclick={() => onModeChange?.('free')}>
        Custom
      </button>
    </div>

    <div class="hero-plate">
      {#if mode === 'guided'}
        <Plate {segments}>
          <span class="count">{learned}<small>/{segments.length}</small></span>
          <span class="count-label">learned</span>
        </Plate>
      {:else}
        <Plate>
          <span class="count">{selectedCount}</span>
          <span class="count-label">kana selected</span>
        </Plate>
      {/if}
    </div>

    <div class="summary">
      {#if mode === 'guided'}
        <h1>{stage.name}</h1>
        <p>Stage {stage.id} of {stages.length}</p>
      {:else}
        <h1>Custom practice</h1>
        <p>{selectedCount ? 'Drill exactly the groups you picked.' : 'Pick at least one group to start.'}</p>
      {/if}
    </div>

    <div class="start">
      <button
        class="btn-primary start-btn"
        onclick={onStartPractice}
        disabled={mode === 'free' && selectedCount === 0}
      >
        {#if mode === 'free' && selectedCount > 0}
          Practice {selectedCount} kana
        {:else if mode === 'guided' && started}
          Continue practicing
        {:else}
          Start practicing
        {/if}
        <kbd>Space</kbd>
      </button>
    </div>

    {#if mode === 'guided'}
      <p class="explain">Each arc is a kana. 3 quick correct answers in a row fill it.</p>
    {/if}
  </section>

  <div class="choices">
    <PracticeModes
      weakCount={getWeakKana(stats).length}
      wordCount={getReadableWords(unlocked).length}
      reverseCount={unlocked.length}
      onStart={onStartMode}
    />

    {#if mode === 'guided'}
      <StageOverview 
        {currentStageId}
        onSelectStage={onStageSelect}
      />
    {:else}
      <KanaGrid 
        {selectedGroups}
        onSelectionChange={onGroupsChange}
      />
    {/if}
  </div>
</div>

<style>
  .home {
    display: grid;
    grid-template-columns: minmax(340px, 420px) minmax(0, 1fr);
    gap: 40px;
    width: 100%;
    max-width: 1180px;
    margin: 0 auto;
    padding: 24px;
  }

  .today {
    position: sticky;
    top: 92px;
    align-self: start;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: 28px 26px;
    border-radius: var(--radius-lg);
    border: 1px solid var(--line);
    background: var(--surface);
    isolation: isolate;
  }

  /* A border of shippo, the interlocking circles painted on blue-and-white porcelain.
     It stays at the edge so nothing has to be read on top of it. */
  .today::after {
    content: '';
    position: absolute;
    inset: 16px;
    z-index: -1;
    border-radius: calc(var(--radius-lg) - 10px);
    background: var(--surface);
  }

  .today::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    background: var(--pattern);
    mask:
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='black' stroke-width='1.2'%3E%3Ccircle cx='0' cy='0' r='11.31'/%3E%3Ccircle cx='16' cy='0' r='11.31'/%3E%3Ccircle cx='0' cy='16' r='11.31'/%3E%3Ccircle cx='16' cy='16' r='11.31'/%3E%3C/svg%3E") center / 16px 16px;
  }

  .hero-plate {
    /* Shrinks on short screens so the start button stays in view */
    width: min(100%, 340px, max(220px, 100dvh - 450px));
  }

  .count {
    font-family: var(--font-brush);
    font-size: 24cqw;
    font-weight: 600;
    line-height: 1;
    color: var(--cobalt);
  }

  .count small {
    font-size: 0.55em;
    font-weight: 400;
    color: var(--text-muted);
  }

  .count-label {
    font-size: 0.85rem;
    color: var(--text-muted);
  }

  .summary {
    text-align: center;
  }

  .explain {
    max-width: 32ch;
    font-size: 0.85rem;
    line-height: 1.4;
    text-align: center;
    color: var(--text-muted);
  }

  h1 {
    font-size: 1.35rem;
    text-wrap: balance;
  }

  .summary p {
    color: var(--text-muted);
    font-size: 0.9rem;
  }

  .choices {
    min-width: 0;
    padding-bottom: 32px;
  }

  @media (max-width: 860px) {
    .home {
      grid-template-columns: minmax(0, 1fr);
      gap: 28px;
      padding: 14px 14px 24px;
    }

    .today {
      position: relative;
      top: 0;
      width: 100%;
      max-width: 520px;
      justify-self: center;
    }

    .hero-plate {
      width: min(100%, 300px, max(180px, 100dvh - 500px));
    }

    /* In custom mode the groups matter most: drop the plate and dock the start button */
    .custom .today {
      padding-bottom: 24px;
    }

    .custom .hero-plate {
      display: none;
    }

    .custom .start {
      position: fixed;
      left: 0;
      right: 0;
      bottom: calc(65px + env(safe-area-inset-bottom));
      z-index: 10;
      display: flex;
      justify-content: center;
      padding: 10px 14px;
      background: var(--surface);
      border-top: 1px solid var(--line);
    }

    .custom .start-btn {
      width: min(100%, 420px);
    }

    .custom .choices {
      padding-bottom: 80px;
    }
  }
</style>
