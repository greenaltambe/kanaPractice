<script>
  import { onMount, untrack } from 'svelte';
  import Plate from './Plate.svelte';
  import KanaDisplay from './KanaDisplay.svelte';
  import InputField from './InputField.svelte';
  import SessionBar from './SessionBar.svelte';
  import ChoiceGrid from './ChoiceGrid.svelte';
  import Icon from '../lib/components/Icon.svelte';
  import Petals from './Petals.svelte';
  import Mascot from './Mascot.svelte';
  import { speakKana, playFanfare } from '../lib/utils/audio.js';
  import { stages, getKanaForStage } from '../lib/data/index.js';
  import { getStageSegments } from '../lib/engine/progression.js';
  import { getWordHint } from '../lib/engine/words.js';

  let { session, fontVariation = true, paused = false, onCheckInput, onChoose, onSkip, onStop, onOpenSettings, soundEffects = true } = $props();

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
  let words = $derived(session.mode === 'words');
  let reverse = $derived(session.mode === 'reverse');
  let wordHint = $derived(words && session.currentCard ? getWordHint(session.currentCard.kana) : '');
  let heading = $derived({
    free: ['Custom practice', `${session.cards.length} kana`],
    weak: ['Weak kana', `${session.cards.length} kana`],
    words: ['Word reading', `${session.cards.length} words you can read`],
    reverse: ['Pick the kana', `${session.cards.length} kana`],
  }[session.mode]);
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

  let total = $derived(session.sessionStats?.totalCorrect ?? 0);
  let run = $derived(session.sessionStats?.currentStreak ?? 0);
  let missed = $derived(session.currentCorrection !== null);
  // A stamp for every fifth right answer in a row
  let stamped = $derived(!missed && run > 0 && run % 5 === 0);

  $effect(() => {
    if (missed) navigator.vibrate?.(60);
  });

  // Announce a newly unlocked row for a few seconds
  let unlockedStageId = $derived(session.stageJustUnlocked ? session.currentStageId : 0);
  let announcement = $state('');
  let announcementTimer;

  $effect(() => {
    if (!unlockedStageId) return; // the flag drops on the next answer, but the message stays
    announcement = getKanaForStage(unlockedStageId).map(k => k.kana).join(' ');
    if (untrack(() => soundEffects)) playFanfare();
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
      {:else if heading}
        <h1>{heading[0]}</h1>
        <p>{heading[1]}</p>
      {/if}
    </div>
    <button class="icon-btn settings-btn" onclick={onOpenSettings} title="Settings" aria-label="Settings">
      <Icon name="settings" size={19} />
    </button>
  </header>

  {#if announcement}
    <Petals />
    <div class="unlock" role="status">
      New kana unlocked <strong lang="ja">{announcement}</strong>
    </div>
  {/if}

  <div class="play" class:has-hint={showHint} class:words class:reverse>
    <div class="buddy">
      <Mascot mood={missed ? 'oops' : stamped ? 'happy' : 'idle'} size={60} />
    </div>
    {#if showHint}
      <p class="hint">Each arc is a kana in this row. 3 quick correct answers in a row fill it.</p>
    {/if}

    <!-- Tapping the plate brings the keyboard back on touch screens -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="plate-size" onclick={() => input?.focus()}>
      <!-- The circle a teacher draws on a right answer -->
      {#if total > 0}
        {#key total}<span class="maru" aria-hidden="true"></span>{/key}
      {/if}
      {#if stamped}
        <span class="hanko" role="status"><b lang="ja">いいね</b>{run} in a row</span>
      {/if}
      {#if session.currentCard && words}
        <!-- A long dish, so whole words stay large -->
        <div class="tray" class:error={session.currentCorrection !== null}>
          <KanaDisplay kana={session.currentCard.kana} {fontVariation} fill={84} />
        </div>
      {:else if session.currentCard}
        <Plate
          {segments}
          activeKana={session.currentCard.kana}
          error={session.currentCorrection !== null}
          pulse={session.sessionStats?.totalCorrect ?? 0}
        >
          {#if reverse}
            <span class="prompt">{session.currentCard.romaji[0]}</span>
            <span class="script">{session.currentCard.script}</span>
          {:else}
            <KanaDisplay kana={session.currentCard.kana} {fontVariation} />
          {/if}
          {#if isReview}
            <span class="review">Review</span>
          {/if}
        </Plate>
      {/if}
    </div>

    {#if words}
      <div class="note" aria-live="polite">
        {#if wordHint}
          <p>{wordHint}</p>
        {/if}
        {#if session.lastAnswered}
          <p class="last">
            <span lang="ja">{session.lastAnswered.word}</span>
            <span>{session.lastAnswered.romaji}</span>
            <strong>{session.lastAnswered.meaning}</strong>
            <button class="hear" aria-label={`Hear ${session.lastAnswered.word}`} onpointerdown={(e) => e.preventDefault()} onclick={() => speakKana(session.lastAnswered.word)}>
              <Icon name="volume" size={16} />
            </button>
          </p>
        {/if}
      </div>
    {/if}

    <div class="answer-area">
      {#if reverse && session.currentCard}
        <ChoiceGrid
          choices={session.choices}
          answer={session.currentCard}
          wrongPicks={session.wrongPicks}
          cardKey={session.cardKey}
          correction={session.currentCorrection}
          disabled={paused}
          {onChoose}
          {onSkip}
        />
      {:else}
        <InputField
          bind:this={input}
          cardKey={session.cardKey}
          correction={session.currentCorrection}
          disabled={paused}
          wholeWords={words}
          {onCheckInput}
          {onSkip}
        />
      {/if}
    </div>
  </div>

  <div class="session">
    <SessionBar stats={session.sessionStats} showMissed={!words} />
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
    top: calc(8px + env(safe-area-inset-top));
    z-index: 2;
    max-width: calc(100% - 24px);
    padding: 8px 20px;
    border-radius: 999px;
    background: var(--button);
    color: var(--on-button);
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
    position: relative;
    /* Whatever height is left after the answer area */
    width: max(120px, min(94cqw, 100cqh - 250px, 460px));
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
    width: max(120px, min(94cqw, 100cqh - 302px, 460px));
  }

  .prompt {
    font-size: 24cqw;
    font-weight: 700;
    line-height: 1.1;
  }

  .script {
    font-size: max(0.75rem, 4.5cqw);
    color: var(--text-muted);
  }

  .note {
    min-height: 40px;
    padding: 0 16px;
    font-size: 0.8rem;
    line-height: 1.4;
    text-align: center;
    color: var(--text-muted);
  }

  .last {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: center;
    column-gap: 8px;
  }

  .last [lang="ja"] {
    font-family: var(--font-brush);
    font-size: 1.1rem;
    color: var(--text);
  }

  .last strong {
    color: var(--text);
  }

  .words .plate-size {
    width: max(220px, min(94cqw, (100cqh - 270px) * 2.2, 520px));
  }

  .tray {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    aspect-ratio: 2.2;
    container-type: inline-size;
    border: 5px solid var(--brush);
    border-radius: var(--radius-lg);
    background: var(--surface);
    user-select: none;
  }

  .tray.error {
    border-color: var(--error);
    animation: nudge 0.25s ease;
  }

  @keyframes nudge {
    25% { transform: translateX(-6px); }
    75% { transform: translateX(6px); }
  }

  /* Six choices need more room than a single input */
  .reverse .plate-size {
    width: max(120px, min(80cqw, 100cqh - 310px, 380px));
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
  .compact .buddy,
  .compact .session,
  .compact .title p,
  .compact .hint {
    display: none;
  }

  .compact .has-hint .plate-size {
    width: max(120px, min(94cqw, 100cqh - 180px, 460px));
  }

  .compact .note {
    display: none;
  }

  .compact .words .plate-size {
    width: max(200px, min(94cqw, (100cqh - 155px) * 2.2, 520px));
  }

  .compact .reverse .plate-size {
    width: max(100px, min(80cqw, 100cqh - 240px, 380px));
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

    .buddy,
    .session,
    .hint,
    .note {
      display: none;
    }

    .has-hint .plate-size,
    .reverse .plate-size {
      width: min(96cqh, 44cqw);
    }

    .words .plate-size {
      width: 50cqw;
    }
  }

  .buddy {
    flex-shrink: 0;
    height: 62px;
  }

  .maru {
    position: absolute;
    inset: 20%;
    z-index: 2;
    border: 6px solid var(--primary);
    border-radius: 50%;
    opacity: 0;
    pointer-events: none;
    animation: maru 0.5s ease-out;
  }

  .words .maru {
    inset: -4px;
    border-radius: var(--radius-lg);
  }

  @keyframes maru {
    from { opacity: 0.7; transform: scale(0.7); }
    to { opacity: 0; transform: scale(1.15); }
  }

  .hanko {
    position: absolute;
    top: 2%;
    right: -2%;
    z-index: 3;
    display: grid;
    place-items: center;
    width: 84px;
    height: 84px;
    border-radius: 50%;
    background: var(--button);
    color: var(--on-button);
    font-size: 0.7rem;
    line-height: 1.2;
    text-align: center;
    rotate: -8deg;
    pointer-events: none;
    animation: stamp 0.35s ease-out;
  }

  .hanko b {
    align-self: end;
    font-family: var(--font-mincho);
    font-size: 1.1rem;
  }

  .hear {
    display: inline-grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: var(--wash);
    color: var(--primary);
  }

  @keyframes drop {
    from { opacity: 0; transform: translateY(-8px); }
  }
</style>
