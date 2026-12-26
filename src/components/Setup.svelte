<script>
  import Plate from './Plate.svelte';
  import Deck from './Deck.svelte';
  import StageOverview from './StageOverview.svelte';
  import DailyProgress from './DailyProgress.svelte';
  import Mascot from './Mascot.svelte';
  import PracticeModes from './PracticeModes.svelte';
  import { stages, getKanaForRows } from '../lib/data/index.js';
  import { getWeakKana, getUnlockedKana } from '../lib/engine/review.js';
  import { getReadableWords } from '../lib/engine/words.js';

  let { 
    mode = 'guided', 
    currentStageId = 1, 
    selectedRows = [], 
    stats = {},
    onModeChange,
    onStageSelect,
    onRowsChange,
    onStartPractice,
    onStartMode 
  } = $props();

  let stage = $derived(stages.find(s => s.id === currentStageId) || stages[0]);
  let selectedCount = $derived(getKanaForRows(selectedRows).length);
  let started = $derived(Object.keys(stats).length > 0);
  let unlocked = $derived(getUnlockedKana(stats, stage.id));
</script>

{#snippet start()}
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
{/snippet}

<div class="home">
  <aside>
    <DailyProgress />
    <PracticeModes
      weakCount={getWeakKana(stats).length}
      wordCount={getReadableWords(unlocked).length}
      reverseCount={unlocked.length}
      onStart={onStartMode}
    />
  </aside>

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
      <Deck {stage} total={stages.length} {stats}>
        {@render start()}
      </Deck>
      <StageOverview {currentStageId} onSelectStage={onStageSelect} />
    {:else}
      <section class="custom-head stack-card">
        <Mascot size={64} />
        <h1>Custom practice</h1>
        <p>{selectedCount ? `${selectedCount} kana selected` : 'Pick at least one row to start.'}</p>
        {@render start()}
      </section>
      <StageOverview selected={selectedRows} onSelectionChange={onRowsChange} />
    {/if}
  </div>
</div>

<style>
  .home {
    display: grid;
    grid-template-columns: 340px minmax(0, 1fr);
    align-items: start;
    gap: 32px;
    width: 100%;
    max-width: 1140px;
    margin: 0 auto;
    padding: 28px 24px 64px;
  }

  aside, .main {
    display: flex;
    flex-direction: column;
    gap: 24px;
    min-width: 0;
  }

  .segmented { align-self: center; }

  .custom-head :global(.start-btn) { width: min(100%, 340px); }
  h1 { font-size: 1.6rem; }
  .custom-head p { color: var(--text-muted); }

  @media (max-width: 900px) {
    .home {
      grid-template-columns: minmax(0, 1fr);
      padding: 16px 14px 32px;
    }

    /* The row to practice comes first, the week and other modes after it */
    .main { order: -1; }
  }
</style>
