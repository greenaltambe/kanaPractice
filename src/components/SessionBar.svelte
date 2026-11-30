<script>
  let { stats = null, showMissed = true } = $props();
</script>

{#if stats}
  <footer class="session-bar">
    <dl>
      <div>
        <dt>Accuracy</dt>
        <dd title={`${stats.totalCorrect} of ${stats.totalAnswered} correct`}>
          {stats.totalAnswered ? `${stats.accuracy}%` : '–'}
        </dd>
      </div>
      <div>
        <dt>Streak</dt>
        <dd title={`Best: ${stats.bestStreak}`}>{stats.currentStreak}</dd>
      </div>
      <div>
        <dt>Per minute</dt>
        <dd>{stats.cpm}</dd>
      </div>
      {#if showMissed && stats.weakest && stats.weakest.length > 0}
        <div>
          <dt>Missed</dt>
          <dd class="missed" lang="ja">
            {#each stats.weakest as item}
              <span title={`Missed ${item.count} time(s)`}>{item.kana}</span>
            {/each}
          </dd>
        </div>
      {/if}
    </dl>
  </footer>
{/if}

<style>
  .session-bar {
    width: 100%;
    padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--line);
    background: var(--surface);
  }

  dl {
    display: flex;
    justify-content: center;
    gap: clamp(20px, 7vw, 64px);
    text-align: center;
  }

  dt {
    white-space: nowrap;
    font-size: 0.72rem;
    color: var(--text-muted);
  }

  dd {
    font-size: 1.15rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .missed {
    display: flex;
    justify-content: center;
    gap: 8px;
    color: var(--shu);
  }
</style>
