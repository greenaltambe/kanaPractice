<script>
  let { weakCount = 0, wordCount = 0, reverseCount = 0, onStart } = $props();

  let modes = $derived([
    {
      id: 'weak',
      sample: 'シツ',
      name: 'Weak kana',
      detail: weakCount >= 2 ? `${weakCount} to work on` : 'Needs a few misses',
      ready: weakCount >= 2,
    },
    {
      id: 'words',
      sample: 'ねこ',
      name: 'Words',
      detail: wordCount > 0 ? `${wordCount} you can read` : 'Learn more rows',
      ready: wordCount > 0,
    },
    {
      id: 'reverse',
      sample: 'a→あ',
      name: 'Reverse',
      detail: 'Pick the kana',
      ready: reverseCount >= 2,
    },
  ]);
</script>

<section class="more">
  <h2>More ways to practice</h2>
  <div class="grid">
    {#each modes as mode}
      <button class={`mode ${mode.id}-btn`} disabled={!mode.ready} onclick={() => onStart?.(mode.id)}>
        <span class="sample" lang="ja" aria-hidden="true">{mode.sample}</span>
        <span class="name">{mode.name}</span>
        <span class="detail">{mode.detail}</span>
      </button>
    {/each}
  </div>
</section>

<style>
  .more {
    margin-bottom: 8px;
  }

  h2 {
    font-size: 1.15rem;
    margin-bottom: 10px;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }

  .mode {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 12px 6px;
    text-align: center;
    line-height: 1.3;
    border-radius: var(--radius-md);
    border: 2px solid var(--edge);
    background: var(--surface);
    box-shadow: 0 4px 0 var(--edge);
    transition: transform 0.08s, box-shadow 0.08s;
  }

  .mode:hover:not(:disabled) .sample {
    animation: wiggle 0.4s ease;
  }

  .mode:active:not(:disabled) {
    transform: translateY(4px);
    box-shadow: 0 0 0 var(--edge);
  }

  @keyframes wiggle {
    30% { transform: rotate(-9deg) scale(1.15); }
    65% { transform: rotate(7deg); }
  }

  .mode:hover:not(:disabled) {
    border-color: var(--primary);
    background: var(--wash);
  }

  .mode:disabled {
    border-style: dashed;
    box-shadow: none;
    background: transparent;
    color: var(--text-muted);
  }

  .sample {
    font-family: var(--font-brush);
    font-size: 1.4rem;
    font-weight: 600;
    color: var(--primary);
    white-space: nowrap;
  }

  .mode:disabled .sample {
    color: var(--text-muted);
  }

  .name {
    font-weight: 700;
    font-size: 0.9rem;
  }

  .detail {
    font-size: 0.75rem;
    color: var(--text-muted);
  }
</style>
