<script>
  import { exportAllData, importAllData, clearAllData } from '../lib/utils/storage.js';
  import Icon from '../lib/components/Icon.svelte';

  let { currentSettings = {}, onUpdateSettings, onClose } = $props();

  let importMsg = $state('');
  let dialog = $state(null);
  let fileInput = $state(null);

  // A modal dialog traps focus and blocks the page behind it
  $effect(() => {
    if (dialog && !dialog.open) {
      dialog.showModal();
      // Focus the dialog itself so no control looks pre-selected
      dialog.tabIndex = -1;
      dialog.focus();
    }
  });

  function handleDialogClick(e) {
    if (e.target === dialog) onClose?.(); // click on the backdrop
  }

  const themes = [
    { id: 'auto', label: 'System', icon: 'monitor' },
    { id: 'light', label: 'Light', icon: 'sun' },
    { id: 'dark', label: 'Dark', icon: 'moon' },
  ];

  function handleThemeChange(t) {
    onUpdateSettings?.({ ...currentSettings, theme: t });
  }

  function handleFontToggle(e) {
    onUpdateSettings?.({ ...currentSettings, fontVariation: e.target.checked });
  }

  function handleSoundEffectsToggle(e) {
    onUpdateSettings?.({ ...currentSettings, soundEffects: e.target.checked });
  }

  function handlePronounceToggle(e) {
    onUpdateSettings?.({ ...currentSettings, pronounceKana: e.target.checked });
  }

  function handleExport() {
    const json = exportAllData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kana-practice-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = importAllData(event.target.result);
      if (result.success) {
        importMsg = 'Data imported successfully. Reloading...';
        setTimeout(() => window.location.reload(), 800);
      } else {
        importMsg = `Import failed: ${result.error}`;
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // allow picking the same file again
  }

  function handleResetAll() {
    if (confirm('Reset all practice history and progress? This cannot be undone.')) {
      clearAllData();
      window.location.reload();
    }
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} onclick={handleDialogClick} oncancel={(e) => { e.preventDefault(); onClose?.(); }} aria-labelledby="settings-title">
  <div class="sheet">
    <div class="header">
      <h2 id="settings-title">Settings</h2>
      <button class="icon-btn close-btn" onclick={onClose} aria-label="Close settings">
        <Icon name="x" size={18} />
      </button>
    </div>

    <section>
      <h3>Theme</h3>
      <div class="segmented">
        {#each themes as theme}
          <button
            class:active={currentSettings.theme === theme.id}
            aria-pressed={currentSettings.theme === theme.id}
            onclick={() => handleThemeChange(theme.id)}
          >
            <Icon name={theme.icon} size={15} />
            <span>{theme.label}</span>
          </button>
        {/each}
      </div>
    </section>

    <section>
      <h3>Practice</h3>
      <label>
        <span>
          <span class="name">Sound effects</span>
          <span class="desc">A chime when you're right, a soft thud when you're not</span>
        </span>
        <input type="checkbox" role="switch" checked={currentSettings.soundEffects ?? true} onchange={handleSoundEffectsToggle} />
      </label>
      <label>
        <span>
          <span class="name">Pronunciation</span>
          <span class="desc">Hear each kana in a Japanese voice</span>
        </span>
        <input type="checkbox" role="switch" checked={currentSettings.pronounceKana ?? false} onchange={handlePronounceToggle} />
      </label>
      <label>
        <span>
          <span class="name">Mixed fonts</span>
          <span class="desc">Switch between handwritten, sans and serif shapes</span>
        </span>
        <input type="checkbox" role="switch" checked={currentSettings.fontVariation ?? true} onchange={handleFontToggle} />
      </label>
    </section>

    <section>
      <h3>Your data</h3>
      <div class="actions">
        <button class="btn-quiet" onclick={handleExport}>
          <Icon name="download" size={15} />
          <span>Export backup</span>
        </button>
        <button class="btn-quiet" onclick={() => fileInput.click()}>
          <Icon name="upload" size={15} />
          <span>Import backup</span>
        </button>
        <input bind:this={fileInput} type="file" accept=".json" onchange={handleImport} hidden />
      </div>
      {#if importMsg}
        <p class="desc" role="status">{importMsg}</p>
      {/if}
      <button class="btn-quiet danger" onclick={handleResetAll}>Clear all data</button>
    </section>
  </div>
</dialog>

<style>
  dialog {
    width: min(100% - 32px, 440px);
    max-height: min(90dvh, 100% - 32px);
    margin: auto;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
    color: var(--text);
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  dialog:focus-visible {
    outline: none;
  }

  dialog::backdrop {
    background: rgba(8, 18, 40, 0.55);
  }

  .sheet {
    display: flex;
    flex-direction: column;
    gap: 22px;
    padding: 18px 20px calc(24px + env(safe-area-inset-bottom));
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  h2 {
    font-size: 1.35rem;
  }

  section {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  h3 {
    font-size: 1rem;
  }

  label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 44px;
    cursor: pointer;
  }

  .name {
    display: block;
    font-weight: 700;
    font-size: 0.95rem;
  }

  .desc {
    display: block;
    font-size: 0.8rem;
    color: var(--text-muted);
  }

  input[role="switch"] {
    appearance: none;
    position: relative;
    flex-shrink: 0;
    width: 46px;
    height: 28px;
    border-radius: 999px;
    background: var(--track);
    cursor: pointer;
    transition: background 0.15s;
  }

  input[role="switch"]::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--surface);
    transition: transform 0.15s;
  }

  input[role="switch"]:checked {
    background: var(--primary);
  }

  input[role="switch"]:checked::after {
    transform: translateX(18px);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .danger {
    align-self: flex-start;
    margin-top: 6px;
    color: var(--danger);
  }

  /* A bottom sheet on phones */
  @media (max-width: 560px) {
    dialog {
      width: 100%;
      max-width: 100%;
      margin: auto 0 0;
      border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    }
  }
</style>
