<script>
  import { onMount } from 'svelte';
  import Plate from './Plate.svelte';
  import KanaDisplay from './KanaDisplay.svelte';
  import InputField from './InputField.svelte';
  import SessionBar from './SessionBar.svelte';
  import Icon from '../lib/components/Icon.svelte';
  import { stages, getKanaForStage } from '../lib/data/index.js';
  import { getStageSegments } from '../lib/engine/progression.js';

  let { session, fontVariation = true, paused = false, onCheckInput, onSkip, onStop, onOpenSettings } = $props();

  let input = $state(null);

  // The visible area, which shrinks when a phone keyboard opens
  let viewport = $state({ height: 0, top: 0 });

  onMount(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const measure = () => viewport = { height: vv.height, top: vv.offsetTop };
    measure();
    vv.addEventListener('resize', measure);
    vv.addEventListener('scroll', measure);
    return () => {
      vv.removeEventListener('resize', measure);
      vv.removeEventListener('scroll', measure);
    };
  });

  let guided = $derived(session.mode === 'guided');
  let stage = $derived(stages.find(s => s.id === session.currentStageId) || stages[0]);
  let segments = $derived(
    guided
      ? getStageSegments(Object.fromEntries(session.cards.map(c => [c.kana, c])), stage.id)
      : []
  );
  let learned = $derived(segments.filter(s => s.mastered).length);
  // A card from an earlier row, so not one of those around the rim
  let isReview = $derived(guided && !segments.some(s => s.kana === session.currentCard?.kana));
  // Explain the rim until the learner has filled an arc for the first time
  let showHint = $derived(guided && !session.cards.some(c => c.mastered));
  // The ring already shows the row's kana, so the title can drop them
  let title = $derived(stage.name.replace(' Combinations', '').replace(/ \(.*\)$/, ''));

  // Announce a newly unlocked row for a few seconds
  let unlockedStageId = $derived(session.stageJustUnlocked ? session.currentStageId : 0);
  let announcement = $state('');
  let announcementTimer;

  $effect(() => {
    if (!unlockedStageId) return; // the flag drops on the next answer, but the message stays
    announcement = getKanaForStage(unlockedStageId).map(k => k.kana).join(' ');
    clearTimeout(announcementTimer);
    announcementTimer = setTimeout(() => announcement = '', 3500);
  });

  onMount(() => () => clearTimeout(announcementTimer));
</script>

<div
  class="practice"
  class:compact={viewport.height > 0 && viewport.height < 560}
  style:height={viewport.height ? `${viewport.height}px` : null}
  style:top={`${viewport.top}px`}
>
  <header class="bar">
    <button class="icon-btn stop-btn" onclick={onStop} title="Stop practicing (Esc)" aria-label="Stop practicing">
      <Icon name="x" size={20} />
    </button>
    <div class="title">
      {#if guided}
        <h1>{title}</h1>
        <p><span class="stage-tag">Stage {stage.id} of {stages.length}</span>, {learned} of {segments.length} learned</p>
      {:else}
        <h1>Custom practice</h1>
        <p>{session.cards.length} kana</p>
      {/if}
    </div>
    <button class="icon-btn settings-btn" onclick={onOpenSettings} title="Settings" aria-label="Settings">
      <Icon name="settings" size={19} />
    </button>
  </header>

  {#if announcement}
    <div class="unlock" role="status">
      New kana unlocked <strong lang="ja">{announcement}</strong>
    </div>
  {/if}

  <div class="play" class:has-hint={showHint}>
    {#if showHint}
      <p class="hint">Each arc is a kana in this row. 3 quick correct answers in a row fill it.</p>
    {/if}

    <!-- Tapping the plate brings the keyboard back on touch screens -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="plate-size" onclick={() => input?.focus()}>
      {#if session.currentCard}
        <Plate
          {segments}
          activeKana={session.currentCard.kana}
          error={session.currentCorrection !== null}
          pulse={session.sessionStats?.totalCorrect ?? 0}
        >
          <KanaDisplay kana={session.currentCard.kana} {fontVariation} />
          {#if isReview}
            <span class="review">Review</span>
          {/if}
        </Plate>
      {/if}
    </div>

    <div class="answer-area">
      <InputField
        bind:this={input}
        cardKey={session.cardKey}
        correction={session.currentCorrection}
        disabled={paused}
        {onCheckInput}
        {onSkip}
      />
    </div>
  </div>

  <div class="session">
    <SessionBar stats={session.sessionStats} />
  </div>
</div>

<style>
  .practice {
    position: fixed;
    left: 0;
    right: 0;
    height: 100dvh;
    z-index: 30;
    display: flex;
    flex-direction: column;
    align-items: center;
    background: var(--bg);
    overflow: hidden;
  }

  .bar {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    max-width: 760px;
    padding: calc(8px + env(safe-area-inset-top)) 12px 4px;
  }

  .title {
    flex: 1;
    min-width: 0;
    text-align: center;
  }

  h1 {
    font-size: 1.05rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .title p {
    font-size: 0.8rem;
    color: var(--text-muted);
  }

  .unlock {
    position: absolute;
    top: calc(68px + env(safe-area-inset-top));
    z-index: 2;
    max-width: calc(100% - 24px);
    padding: 8px 20px;
    border-radius: 999px;
    background: var(--cobalt);
    color: var(--on-cobalt);
    font-size: 0.85rem;
    text-align: center;
    animation: drop 0.25s ease-out;
  }

  .unlock strong {
    margin-left: 8px;
    font-size: 1.05rem;
  }

  .play {
    flex: 1;
    min-height: 0;
    width: 100%;
    container-type: size;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: min(2cqh, 16px);
  }

  .plate-size {
    /* Whatever height is left after the answer area */
    width: max(120px, min(94cqw, 100cqh - 180px, 460px));
  }

  .answer-area {
    width: 100%;
    padding: 0 16px;
  }

  .hint {
    max-width: 34ch;
    padding: 0 16px;
    font-size: 0.85rem;
    line-height: 1.4;
    text-align: center;
    color: var(--text-muted);
  }

  .has-hint .plate-size {
    width: max(120px, min(94cqw, 100cqh - 232px, 460px));
  }

  /* Sits near the bottom of the dish, clear of the character */
  .review {
    position: absolute;
    bottom: 5%;
    font-size: max(0.7rem, 4.5cqw);
    line-height: 1.2;
    color: var(--text-muted);
  }

  .session {
    width: 100%;
  }

  /* Little height, e.g. with a phone keyboard open: keep only what's needed to answer */
  .compact .session,
  .compact .title p,
  .compact .hint {
    display: none;
  }

  .compact .has-hint .plate-size {
    width: max(120px, min(94cqw, 100cqh - 180px, 460px));
  }

  .compact .bar {
    padding-top: 2px;
    padding-bottom: 0;
  }

  /* Phones held sideways: put the plate beside the answer so it stays large */
  @media (orientation: landscape) and (max-height: 500px) {
    .play {
      flex-direction: row;
      gap: 4cqw;
    }

    .plate-size {
      flex-shrink: 0;
      width: min(96cqh, 48cqw);
    }

    .answer-area {
      width: min(320px, 44cqw);
    }

    .session,
    .hint {
      display: none;
    }

    .has-hint .plate-size {
      width: min(96cqh, 48cqw);
    }
  }

  @keyframes drop {
    from { opacity: 0; transform: translateY(-8px); }
  }
</style>
