<script>
  import Mascot from './Mascot.svelte';
  import Confetti from './Confetti.svelte';

  let { stats, dayStreak = 0, onClose } = $props();

  let great = $derived(stats.accuracy >= 80);
  let tiles = $derived([
    ['Right', stats.totalCorrect],
    ['Accuracy', `${stats.accuracy}%`],
    ['Best run', stats.bestStreak],
    ['Day streak', dayStreak],
  ]);

  const focus = node => node.focus();
</script>

{#if great}<Confetti />{/if}

<div class="summary" role="dialog" aria-modal="true" aria-labelledby="summary-title">
  <Mascot mood={great ? 'happy' : 'idle'} size={140} />
  <h1 id="summary-title">{great ? 'Great session!' : 'Session done'}</h1>
  <p>{great ? 'Those kana are getting stronger.' : 'Every miss makes that kana come back sooner.'}</p>
  <dl>
    {#each tiles as [label, value], i}
      <div style:animation-delay={`${0.15 + i * 0.1}s`}>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </div>
    {/each}
  </dl>
  <button class="btn-primary" use:focus onclick={onClose}>Continue</button>
</div>

<style>
  .summary {
    position: fixed; inset: 0; z-index: 40; overflow-y: auto;
    display: flex; flex-direction: column; align-items: center; justify-content: safe center;
    gap: 12px; padding: 24px 16px; background: var(--bg); text-align: center;
  }
  h1 { font-size: 1.9rem; color: var(--primary); }
  p { color: var(--text-muted); }
  dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 10px; width: min(100%, 520px); margin: 10px 0 18px; }
  dl div { padding: 10px; border: 2px solid var(--gold); border-radius: var(--radius-md); background: var(--surface); animation: pop 0.4s backwards; }
  dt { font-size: 0.8rem; font-weight: 700; color: var(--gold-ink); }
  dd { font-size: 1.8rem; font-weight: 800; }
  .btn-primary { width: min(100%, 320px); }
</style>
