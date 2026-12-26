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
    { id: 'setup', label: 'Learn', icon: 'home' },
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
    if ($settings.mode === 'free' && $settings.selectedGroups.length === 0) return;
    startMode($settings.mode);
  }

  function startMode(mode) {
    if (practiceStore.startPractice(mode, $settings.selectedGroups)) {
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

  function handleGroupsChange(newGroups) {
    settings.update(s => ({ ...s, selectedGroups: newGroups }));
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
          selectedGroups={$settings.selectedGroups}
          stats={$statsStore}
          onModeChange={handleModeChange}
          onStageSelect={handleStageSelect}
          onGroupsChange={handleGroupsChange}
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
  /* A side rail on wide screens, a bottom bar on phones */
  .app-header {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 20;
    width: var(--rail);
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 20px 14px;
    background: var(--surface);
    border-right: 2px solid var(--edge);
  }

  .logo-btn {
    min-height: 44px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 6px;
    font-size: 1.2rem;
    font-weight: 800;
    color: var(--primary);
    white-space: nowrap;
  }

  .logo-btn:hover img { animation: spin 0.5s ease; }
  @keyframes spin { 50% { transform: rotate(-12deg) scale(1.15); } }

  nav {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .nav-btn {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 52px;
    padding: 0 16px;
    border: 2px solid transparent;
    border-radius: var(--radius-md);
    font-weight: 800;
    color: var(--text-muted);
  }

  .nav-btn:hover {
    background: var(--wash);
    color: var(--text);
  }

  .nav-btn:active {
    transform: scale(0.96);
  }

  .nav-btn.active {
    border-color: var(--primary);
    background: var(--wash);
    color: var(--primary);
  }

  .nav-btn.active :global(svg) { animation: pop 0.3s; }

  .tools {
    display: flex;
    gap: 4px;
    margin-top: auto;
  }

  main {
    margin-left: var(--rail);
  }

  .app-shell {
    --rail: 232px;
  }

  @media (max-width: 760px) {
    .app-header {
      position: static;
      width: auto;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      padding: calc(10px + env(safe-area-inset-top)) 10px 10px 14px;
      border-right: none;
      border-bottom: 2px solid var(--edge);
    }

    .tools { margin-top: 0; }

    nav {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 20;
      flex-direction: row;
      padding: 6px 12px calc(6px + env(safe-area-inset-bottom));
      background: var(--surface);
      border-top: 2px solid var(--edge);
    }

    .nav-btn {
      flex: 1;
      justify-content: center;
      min-height: 48px;
    }

    main {
      margin-left: 0;
      padding-bottom: calc(65px + env(safe-area-inset-bottom));
    }
  }
</style>
