<script>
  import Petals from './Petals.svelte';
  import Mascot from './Mascot.svelte';

  let { stats, dayStreak = 0, onClose } = $props();

  let great = $derived(stats.accuracy >= 80);
  const focus = node => node.focus();

  // A spiral ringed with loops: the hanamaru a teacher draws on good work
  const spiral = Array.from({ length: 90 }, (_, i) => {
    const a = i / 90 * Math.PI * 5;
    const r = 4 + i / 90 * 34;
    return `${i ? 'L' : 'M'}${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  const at = (r, i) => `${(100 + r * Math.cos(i / 9 * Math.PI * 2)).toFixed(1)} ${(100 + r * Math.sin(i / 9 * Math.PI * 2)).toFixed(1)}`;
  const flower = `M${at(48, 0)} ` + Array.from({ length: 9 }, (_, i) => `Q${at(88, i + 0.5)} ${at(48, i + 1)}`).join(' ');
</script>

{#if great}<Petals />{/if}

<div class="summary" role="dialog" aria-modal="true" aria-labelledby="summary-title">
  <div class="reward">
  <Mascot mood={great ? 'happy' : 'idle'} size={110} />
  <div class="score">
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <path d={spiral} pathLength="1" />
      {#if great}<path class="flower" d={flower} pathLength="1" />{/if}
    </svg>
  </div>
  </div>
  <h1 id="summary-title">{great ? 'Well done' : 'Session finished'}</h1>
  <p class="big">{stats.accuracy}<small>%</small></p>
  <p>{stats.totalCorrect} right, best run of {stats.bestStreak}, {dayStreak}-day streak</p>
  <button class="btn-primary" use:focus onclick={onClose}>Continue</button>
</div>

<style>
  .summary {
    position: fixed; inset: 0; z-index: 40; overflow-y: auto;
    display: flex; flex-direction: column; align-items: center; justify-content: safe center;
    gap: 8px; padding: 24px 16px; background: var(--bg); text-align: center;
  }
  .reward { display: flex; align-items: flex-end; justify-content: center; gap: 16px; }
  .score { width: min(180px, 42vw); }
  svg { display: block; width: 100%; fill: none; stroke: var(--primary); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
  path { stroke-dasharray: 1; animation: draw 0.8s ease-out backwards; }
  .flower { animation-delay: 0.7s; }
  @keyframes draw { from { stroke-dashoffset: 1; opacity: 0; } 1% { opacity: 1; } }
  h1 { font-size: 1.6rem; }
  .big { font-family: var(--font-mincho); font-size: 5rem; font-weight: 700; line-height: 1.1; animation: rise 0.4s 0.3s backwards; }
  .big small { font-size: 2rem; }
  p { color: var(--text-muted); }
  .big { color: var(--text); }
  .btn-primary { width: min(100%, 320px); margin-top: 20px; }
</style>
