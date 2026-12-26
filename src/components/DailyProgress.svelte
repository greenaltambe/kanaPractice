<script>
  import Icon from '../lib/components/Icon.svelte';
  import { activityStore, getDayStreak, dayKey, DAILY_GOAL } from '../lib/stores/activity.js';

  let streak = $derived(getDayStreak($activityStore));
  let today = $derived($activityStore[dayKey()] || 0);
</script>

<section class="daily" aria-label="Today">
  <div class="streak" class:lit={today > 0}>
    <Icon name="flame" size={34} />
    <strong>{streak}</strong>
    <span>day streak</span>
  </div>
  <div class="goal">
    <p>{today >= DAILY_GOAL ? 'Daily goal reached' : `Daily goal: ${DAILY_GOAL} right answers`}</p>
    <div class="bar" role="progressbar" aria-label="Daily goal" aria-valuemin="0" aria-valuemax={DAILY_GOAL} aria-valuenow={Math.min(today, DAILY_GOAL)}>
      <span style:width={`${Math.min(today / DAILY_GOAL, 1) * 100}%`}></span>
      <small>{today} / {DAILY_GOAL}</small>
    </div>
  </div>
</section>

<style>
  .daily { display: flex; flex-direction: column; gap: 14px; padding: 16px; border: 2px solid var(--edge); border-radius: var(--radius-lg); background: var(--surface); }
  .streak { display: flex; align-items: center; gap: 8px; color: var(--text-muted); }
  .streak strong { font-size: 1.8rem; }
  .streak.lit { color: var(--gold-ink); }
  .streak.lit :global(svg) { fill: var(--gold); stroke: var(--gold); animation: flicker 1.4s ease-in-out infinite; }
  p { margin-bottom: 6px; font-weight: 700; font-size: 0.9rem; }
  .bar { position: relative; height: 20px; border-radius: 999px; background: var(--wash); overflow: hidden; }
  .bar span { display: block; height: 100%; border-radius: inherit; background: var(--gold); transition: width 0.5s; }
  small { position: absolute; inset: 0; display: grid; place-items: center; font-size: 0.72rem; font-weight: 800; text-shadow: 0 0 4px var(--surface); }
  @keyframes flicker { 50% { transform: scale(1.1) rotate(-3deg); } }
</style>
