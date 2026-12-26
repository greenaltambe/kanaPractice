<script>
  // Words are long, so a mistake there is left in place to be edited, and "-" is allowed for ー
  let { onCheckInput, onSkip, cardKey = 0, correction = null, disabled = false, wholeWords = false } = $props();

  let inputEl = $state(null);
  let value = $state('');

  export function focus() {
    inputEl?.focus();
  }

  function setValue(next) {
    value = next;
    if (inputEl) inputEl.value = next;
  }

  // The same input stays mounted for every card, so phone keyboards don't close.
  // The derived value only changes with the card, not with every session update.
  let card = $derived(cardKey);

  $effect(() => {
    card;
    setValue('');
  });

  // Keep auto-focused
  $effect(() => {
    if (!disabled && inputEl) {
      inputEl.focus();
    }
  });

  function handleInput(e) {
    const raw = e.target.value;
    const clean = raw.toLowerCase().replace(wholeWords ? /[^a-z-]/g : /[^a-z]/g, '');
    value = clean;

    if (!clean || disabled) return;

    const result = onCheckInput?.(clean);
    if (result && result.status === 'correct') {
      setValue('');
    } else if (result && result.status === 'trim') {
      setValue(result.value);
    } else if (result && result.status === 'wrong' && !wholeWords) {
      // Auto-select text on wrong input so next keystroke overwrites it immediately
      if (inputEl) {
        setTimeout(() => inputEl?.select(), 10);
      }
    }
  }

  function skip() {
    setValue('');
    onSkip?.();
    inputEl?.focus();
  }

  // Typing anywhere returns focus to the input, e.g. after clicking elsewhere on the page
  function handleWindowKeyDown(e) {
    if (disabled || !inputEl || document.activeElement === inputEl) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[a-z]$/i.test(e.key)) {
      inputEl.focus();
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      // A held key must not reveal the answer and skip past it in one go
      if (e.repeat) return;
      skip();
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeyDown} />

<div class="input-container">
  <div class="correction-area" aria-live="assertive">
    {#if correction}
      <span class="correction-text" lang="ja"><span aria-hidden="true">✕</span> {correction}</span>
    {/if}
  </div>

  <input
    bind:this={inputEl}
    bind:value={value}
    type="text"
    inputmode="url"
    enterkeyhint="next"
    autocomplete="off"
    autocorrect="off"
    autocapitalize="off"
    spellcheck="false"
    aria-label="Type the reading in romaji"
    placeholder="type romaji"
    {disabled}
    oninput={handleInput}
    onkeydown={handleKeyDown}
    class="answer-input"
    class:has-error={correction !== null}
  />

  <!-- preventDefault on pointerdown keeps the input focused and the keyboard open -->
  <button class="skip-btn" onpointerdown={(e) => e.preventDefault()} onclick={skip}>
    {#if correction}
      <span>Next card</span>
    {:else}
      <span>Show answer <small>(counts as a miss)</small></span>
    {/if}
    <kbd>Enter</kbd>
  </button>
</div>

<style>
  .input-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
  }

  .correction-area {
    min-height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .correction-text {
    animation: pop 0.25s;
    padding: 2px 16px;
    border-radius: 999px;
    background: var(--error-wash);
    color: var(--error);
    font-size: 1.15rem;
    font-weight: 700;
  }

  .answer-input {
    width: min(100%, 280px);
    height: 56px;
    margin-top: 6px;
    padding: 0 16px;
    font-size: 1.6rem;
    font-weight: 500;
    text-align: center;
    background: var(--surface);
    border: 2px solid var(--line-strong);
    border-radius: var(--radius-md);
    box-shadow: 0 4px 0 var(--edge);
    outline: none;
  }

  .answer-input::placeholder {
    color: var(--text-muted);
    opacity: 1;
    font-size: 1.05rem;
    font-weight: 400;
  }

  /* Ink rather than red: a red box before typing looks like an error */
  .answer-input:focus {
    border-color: var(--brush);
  }

  .answer-input.has-error {
    border-color: var(--error);
  }

  .skip-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    margin-top: 4px;
    padding: 0 16px;
    border-radius: 999px;
    font-size: 0.9rem;
    font-weight: 500;
    color: var(--text-muted);
  }

  .skip-btn small {
    font-size: 0.8rem;
    font-weight: 400;
  }

  .skip-btn:hover {
    color: var(--text);
    background: var(--wash);
  }
</style>
