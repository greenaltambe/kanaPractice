<script>
  import Plate from './Plate.svelte';
  import LessonPath from './LessonPath.svelte';
  import DailyProgress from './DailyProgress.svelte';
  import KanaGrid from './KanaGrid.svelte';
  import PracticeModes from './PracticeModes.svelte';
  import { stages, getKanaByGroups } from '../lib/data/index.js';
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
  let selectedCount = $derived(getKanaByGroups(selectedGroups).length);
  let started = $derived(Object.keys(stats).length > 0);
  let unlocked = $derived(getUnlockedKana(stats, stage.id));
</script>

<div class="home" class:custom={mode === 'free'}>
  <div class="main">
    <div class="segmented" role="group" aria-label="Practice mode">
      <button class="mode-tab" class:active={mode === 'guided'} aria-pressed={mode === 'guided'} onclick={() => onModeChange?.('guided')}>
        Guided
      </button>
      <button class="mode-tab" class:active={mode === 'free'} aria-pressed={mode === 'free'} onclick={() => onModeChange?.('free')}>
        Custom
      </button>
    </div>

    {#if mode === 'guided'}
      <LessonPath {currentStageId} {stats} onSelectStage={onStageSelect} onStart={onStartPractice} />
    {:else}
      <KanaGrid {selectedGroups} onSelectionChange={onGroupsChange} />
    {/if}
  </div>

  <aside>
    <DailyProgress />

    <section class="today">
      {#if mode === 'guided'}
        <h1>{stage.name}</h1>
        <p>Stage {stage.id} of {stages.length}. 3 quick right answers in a row finish a kana.</p>
      {:else}
        <div class="hero-plate">
          <Plate>
            <span class="count">{selectedCount}</span>
            <span class="count-label">kana selected</span>
          </Plate>
        </div>
        <h1>Custom practice</h1>
        <p>{selectedCount ? 'Drill exactly the groups you picked.' : 'Pick at least one group to start.'}</p>
      {/if}

      <div class="start">
        <button
          class="btn-primary start-btn"
          onclick={onStartPractice}
          disabled={mode === 'free' && selectedCount === 0}
        >
          {#if mode === 'free' && selectedCount > 0}
            Practice {selectedCount} kana
          {:else if mode === 'guided' && started}
            Continue
          {:else}
            Start
          {/if}
          <kbd>Space</kbd>
        </button>
      </div>
    </section>

    <PracticeModes
      weakCount={getWeakKana(stats).length}
      wordCount={getReadableWords(unlocked).length}
      reverseCount={unlocked.length}
      onStart={onStartMode}
    />
  </aside>
</div>

<style>
  .home {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 360px;
    align-items: start;
    gap: 40px;
    width: 100%;
    max-width: 1020px;
    margin: 0 auto;
    padding: 24px 24px 64px;
  }

  .main {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 22px;
    min-width: 0;
  }

  .segmented { align-self: center; }

  aside {
    position: sticky;
    top: 24px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    max-height: calc(100dvh - 48px);
    overflow-y: auto;
  }

  .today {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 18px 16px;
    border: 2px solid var(--edge);
    border-radius: var(--radius-lg);
    background: var(--surface);
    text-align: center;
  }

  h1 { font-size: 1.15rem; text-wrap: balance; }
  .today p { font-size: 0.85rem; color: var(--text-muted); max-width: 34ch; }
  .start, .start-btn { width: 100%; }
  .hero-plate { width: 180px; }
  .count { font-family: var(--font-brush); font-size: 24cqw; font-weight: 600; line-height: 1; color: var(--primary); }
  .count-label { font-size: 0.75rem; color: var(--text-muted); }

  @media (max-width: 960px) {
    .home {
      grid-template-columns: minmax(0, 1fr);
      gap: 24px;
      padding: 14px 14px 104px;
    }

    aside { display: contents; }
    aside :global(.daily) { order: -1; }
    .hero-plate { display: none; }
    .main { max-width: 560px; width: 100%; justify-self: center; }

    /* The start button stays within thumb reach */
    .start {
      position: fixed;
      left: 0;
      right: 0;
      bottom: calc(65px + env(safe-area-inset-bottom));
      z-index: 10;
      display: flex;
      justify-content: center;
      padding: 10px 14px;
      background: var(--surface);
      border-top: 2px solid var(--edge);
    }

    .start-btn { max-width: 420px; }
  }
</style>
