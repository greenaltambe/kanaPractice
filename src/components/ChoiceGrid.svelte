<script>
  // Reverse mode answers: pick the kana that matches the romaji
  let { choices = [], answer, wrongPicks = [], cardKey = 0, correction = null, disabled = false, onChoose, onSkip } = $props();

  function handleKeyDown(e) {
    if (disabled || e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === 'Enter') {
      // Enter on a button reached with Tab should press that button
      if (e.target.matches?.('button:focus-visible')) return;
      e.preventDefault();
      if (!e.repeat) onSkip?.();
      return;
    }

    const choice = choices[Number(e.key) - 1];
    if (choice && !e.repeat) onChoose?.(choice.kana);
  }
</script>

<svelte:window onkeydown={handleKeyDown} />

<div class="choice-area">
  <div class="correction-area" aria-live="assertive">
    {#if correction}
      <span class="correction-text"><span aria-hidden="true">✕</span> {answer.romaji[0]} = <span lang="ja">{answer.kana}</span></span>
    {/if}
  </div>

  {#key cardKey}
    <div class="choices" role="group" aria-label="Choose the kana">
      {#each choices as choice, i (choice.kana)}
        {@const wrong = wrongPicks.includes(choice.kana)}
        {@const correct = correction !== null && choice.kana === answer.kana}
        <button
          class="choice"
          class:wrong
          class:answer={correct}
          {disabled}
          onclick={() => onChoose?.(choice.kana)}
        >
          <span class="glyph-choice" lang="ja">{choice.kana}</span>
          {#if wrong}
            <span class="reading"><span aria-hidden="true">✕</span> {choice.romaji[0]}</span>
          {/if}
          {#if correct}
            <span class="maru" aria-label="correct answer">〇</span>
          {/if}
          <span class="number" aria-hidden="true">{i + 1}</span>
        </button>
      {/each}
    </div>
  {/key}

  <button class="skip-btn" onclick={(e) => { e.currentTarget.blur(); onSkip?.(); }} {disabled}>
    {#if correction}
      <span>Next card</span>
    {:else}
      <span>Show answer <small>(counts as a miss)</small></span>
    {/if}
    <kbd>Enter</kbd>
  </button>
</div>

<style>
  .choice-area {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
  }

  .correction-area {
    min-height: 36px;
    display: flex;
    align-items: center;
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

  .choices {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    width: min(100%, 380px);
    margin-top: 6px;
  }

  .choice {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 66px;
    border-radius: var(--radius-md);
    border: 2px solid var(--track);
    background: var(--surface);
    box-shadow: 0 4px 0 var(--track);
    line-height: 1.1;
    transition: transform 0.08s, box-shadow 0.08s;
    animation: rise 0.25s backwards;
  }

  .choice:active:not(:disabled) {
    transform: translateY(4px);
    box-shadow: 0 0 0 var(--track);
  }

  .choice:not(.wrong, .answer, :disabled):hover {
    border-color: var(--primary);
  }

  .choice.wrong {
    border-color: var(--error);
    background: var(--error-wash);
    box-shadow: 0 4px 0 var(--error);
    color: var(--error);
    animation: nope 0.3s;
  }

  @keyframes nope {
    25% { transform: translateX(-6px) rotate(-2deg); }
    75% { transform: translateX(6px) rotate(2deg); }
  }

  .choice.answer {
    border-color: var(--good);
    background: var(--good);
    color: var(--on-good);
  }

  .glyph-choice {
    font-family: var(--font-brush);
    font-size: 1.9rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .reading {
    font-size: 0.8rem;
    font-weight: 700;
  }

  /* Maru, the circle that marks a right answer */
  .maru {
    position: absolute;
    top: 50%;
    right: 8px;
    transform: translateY(-50%);
    font-size: 1.5rem;
    font-weight: 700;
  }

  .number {
    position: absolute;
    top: 3px;
    left: 8px;
    font-size: 0.7rem;
    opacity: 0.7;
  }

  @media (hover: none) {
    .number {
      display: none;
    }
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
