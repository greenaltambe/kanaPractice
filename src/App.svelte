<script>
  import './app.css';
  import { onMount } from 'svelte';
  import Practice from './components/Practice.svelte';
  import Setup from './components/Setup.svelte';
  import Stats from './components/Stats.svelte';
  import SettingsModal from './components/Settings.svelte';
  import ThemeToggle from './components/ThemeToggle.svelte';
  import Summary from './components/Summary.svelte';
  import { activityStore, getDayStreak } from './lib/stores/activity.js';
  import Icon from './lib/components/Icon.svelte';

  import { practiceStore } from './lib/stores/practice.js';
  import { settings } from './lib/stores/settings.js';
  import { statsStore, wordStatsStore, reverseStatsStore } from './lib/stores/stats.js';
  import { stages, getKanaForStage } from './lib/data/index.js';
  import { getNextTheme, watchSystemTheme } from './lib/utils/theme.js';
  import { playCorrectSound, playWrongSound, playFanfare, speakKana } from './lib/utils/audio.js';

  const views = [
    { id: 'setup', label: 'Practice', icon: 'keyboard' },
    { id: 'stats', label: 'Analytics', icon: 'chart' },
  ];

  let currentView = $state('setup');
  let showSettings = $state(false);
  let summary = $state(null); // Stats of the session just ended

  onMount(() => {
    const unwatch = watchSystemTheme(() => {
      if ($settings.theme === 'auto') {
        settings.update(s => ({ ...s }));
      }
    });

    const handleGlobalKey = (e) => {
      if (summary) {
        if (e.key === 'Escape' || (e.code === 'Space' && !e.repeat)) {
          e.preventDefault();
          summary = null;
        }
        return;
      }

      // Spacebar to start practice from Setup view
      if (e.code === 'Space' && currentView === 'setup' && !showSettings) {
        // Leave Space alone for a control reached by keyboard
        if (e.repeat || e.target.matches?.('input:focus-visible, button:focus-visible')) return;
        e.preventDefault();
        handleStartPractice();
        return;
      }

      if (e.key === 'Escape') {
        if (showSettings) {
          showSettings = false;
        } else if (currentView === 'practice') {
          handleStopPractice();
        } else if (currentView === 'stats') {
          currentView = 'setup';
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKey);

    return () => {
      unwatch();
      window.removeEventListener('keydown', handleGlobalKey);
    };
  });

  function handleStartPractice() {
    if ($settings.mode === 'free' && $settings.selectedRows.length === 0) return;
    startMode($settings.mode);
  }

  function startMode(mode) {
    if (practiceStore.startPractice(mode, $settings.selectedRows)) {
      currentView = 'practice';
    }
  }

  function handleChoose(kana) {
    const answer = $practiceStore.currentCard?.kana;
    const result = practiceStore.choose(kana);
    if (!result) return;
    if (result.status === 'correct') activityStore.record();

    if ($settings.soundEffects) {
      if (result.status === 'correct') playCorrectSound();
      else playWrongSound();
    }
    if ($settings.pronounceKana && answer) speakKana(answer);
  }

  function handleStopPractice() {
    const session = $practiceStore.sessionStats;
    // A couple of answers isn't worth a celebration
    if (session?.totalAnswered >= 5) {
      summary = session;
      if ($settings.soundEffects) playFanfare();
    }
    practiceStore.stopPractice();
    currentView = 'setup';
  }

  function handleCheckInput(cleanAnswer) {
    const currentKana = $practiceStore.currentCard?.kana;
    const result = practiceStore.checkInput(cleanAnswer);

    if (result && result.status === 'correct') {
      activityStore.record();
      if ($settings.soundEffects) playCorrectSound();
      if ($settings.pronounceKana && currentKana) speakKana(currentKana);
    } else if (result && result.status === 'wrong') {
      if ($settings.soundEffects) playWrongSound();
      if ($settings.pronounceKana && currentKana) speakKana(currentKana);
    }

    return result;
  }

  function handleSkipCard() {
    const currentKana = $practiceStore.currentCard?.kana;
    const result = practiceStore.skipCard();

    if (result?.status === 'revealed' && $settings.pronounceKana && currentKana) {
      speakKana(currentKana);
    }
  }

  function handleThemeToggle() {
    const next = getNextTheme($settings.theme);
    settings.update(s => ({ ...s, theme: next }));
  }

  function handleModeChange(newMode) {
    settings.update(s => ({ ...s, mode: newMode }));
  }

  function handleResetStats() {
    if (confirm('Reset practice history and return to stage 1? This cannot be undone.')) {
      statsStore.resetStats();
      wordStatsStore.resetStats();
      reverseStatsStore.resetStats();
      activityStore.reset();
      settings.update(s => ({ ...s, currentStageId: 1 }));
    }
  }

  function handleStageSelect(stageId) {
    // Going back to an earlier stage means earning it and the later ones again
    if (stageId < $settings.currentStageId) {
      const message = `Restart from stage ${stageId}?\n\nYou will leave stage ${$settings.currentStageId}. Every row from stage ${stageId} onward has to be learned again.`;
      if (!confirm(message)) return;

      const replayed = stages.filter(s => s.id >= stageId).flatMap(s => getKanaForStage(s.id));
      statsStore.resetMastery(replayed.map(k => k.kana));
    }
    settings.update(s => ({ ...s, currentStageId: stageId }));
  }

  function handleRowsChange(newRows) {
    settings.update(s => ({ ...s, selectedRows: newRows }));
  }
</script>

<div class="app-shell">
  {#if currentView === 'practice'}
    <Practice
      session={$practiceStore}
      fontVariation={$settings.fontVariation}
      paused={showSettings}
      soundEffects={$settings.soundEffects}
      onCheckInput={handleCheckInput}
      onChoose={handleChoose}
      onSkip={handleSkipCard}
      onStop={handleStopPractice}
      onOpenSettings={() => showSettings = true}
    />
  {:else}
    <header class="app-header">
      <button class="logo-btn" onclick={() => currentView = 'setup'}>
        <img src="./favicon.svg" alt="" width="34" height="34" />
        <span>Kana Practice</span>
      </button>

      <nav aria-label="Main">
        {#each views as view}
          <button
            class="nav-btn"
            class:active={currentView === view.id}
            aria-current={currentView === view.id ? 'page' : undefined}
            onclick={() => currentView = view.id}
          >
            <Icon name={view.icon} size={18} />
            <span>{view.label}</span>
          </button>
        {/each}
      </nav>

      <div class="tools">
        <ThemeToggle theme={$settings.theme} onToggle={handleThemeToggle} />
        <button class="icon-btn settings-btn" onclick={() => showSettings = true} title="Settings" aria-label="Settings">
          <Icon name="settings" size={19} />
        </button>
      </div>
    </header>

    <main>
      {#if currentView === 'setup'}
        <Setup 
          mode={$settings.mode}
          currentStageId={$settings.currentStageId}
          selectedRows={$settings.selectedRows}
          stats={$statsStore}
          onModeChange={handleModeChange}
          onStageSelect={handleStageSelect}
          onRowsChange={handleRowsChange}
          onStartPractice={handleStartPractice}
          onStartMode={startMode}
        />
      {:else}
        <Stats 
          stats={$statsStore}
          onResetStats={handleResetStats}
          onStartPractice={handleStartPractice}
          onStartMode={startMode}
        />
      {/if}
    </main>
  {/if}

  {#if summary}
    <Summary stats={summary} dayStreak={getDayStreak($activityStore)} onClose={() => summary = null} />
  {/if}

  {#if showSettings}
    <SettingsModal 
      currentSettings={$settings}
      onUpdateSettings={(newVal) => settings.set(newVal)}
      onClose={() => showSettings = false}
    />
  {/if}
</div>

<style>
  .app-header {
    position: sticky;
    top: 0;
    z-index: 20;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 12px;
    padding: calc(10px + env(safe-area-inset-top)) 24px 10px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }

  .logo-btn {
    min-height: 44px;
    justify-self: start;
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: var(--font-brush);
    font-size: 1.2rem;
    font-weight: 600;
    white-space: nowrap;
  }

  nav {
    display: flex;
    gap: 4px;
  }

  .nav-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 18px;
    border-radius: 999px;
    font-weight: 500;
    font-size: 0.92rem;
    color: var(--text-muted);
  }

  .nav-btn:hover {
    color: var(--text);
  }

  .nav-btn.active {
    background: var(--wash);
    color: var(--text);
    font-weight: 700;
    box-shadow: inset 0 0 0 2px var(--track);
  }

  .tools {
    justify-self: end;
    display: flex;
    gap: 4px;
  }

  /* On phones the navigation moves to a bar within thumb reach */
  @media (max-width: 700px) {
    .app-header {
      grid-template-columns: 1fr auto;
      padding-left: 14px;
      padding-right: 10px;
    }

    nav {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 20;
      padding: 8px 12px calc(8px + env(safe-area-inset-bottom));
      background: var(--surface);
      border-top: 1px solid var(--line);
    }

    .nav-btn {
      flex: 1;
      min-height: 48px;
    }

    main {
      padding-bottom: calc(68px + env(safe-area-inset-bottom));
    }
  }
</style>
