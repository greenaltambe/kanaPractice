<script>
  import { activityStore, getDayStreak, dayKey, DAILY_GOAL } from '../lib/stores/activity.js';

  let streak = $derived(getDayStreak($activityStore));
  let today = $derived($activityStore[dayKey()] || 0);

  // The last seven days, today last
  let week = $derived(Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + i);
    return {
      key: dayKey(date),
      letter: date.toLocaleDateString('en', { weekday: 'narrow' }),
      name: date.toLocaleDateString('en', { weekday: 'long' }),
      done: Boolean($activityStore[dayKey(date)]),
      isToday: i === 6,
    };
  }));
</script>

<section class="daily" aria-label="Your week">
  <p class="count"><strong>{streak}</strong> day streak</p>

  <ol>
    {#each week as day (day.key)}
      <li class:done={day.done} class:today={day.isToday} aria-label={`${day.name}: ${day.done ? 'practiced' : 'not practiced'}`}>
        <span class="seal" lang="ja" aria-hidden="true">{day.done ? '済' : ''}</span>
        <span aria-hidden="true">{day.letter}</span>
      </li>
    {/each}
  </ol>

  <p class="goal">
    {today >= DAILY_GOAL ? `Today's goal reached, ${today} right` : `${today} of ${DAILY_GOAL} right answers today`}
  </p>
  <div class="bar" role="progressbar" aria-label="Daily goal" aria-valuemin="0" aria-valuemax={DAILY_GOAL} aria-valuenow={Math.min(today, DAILY_GOAL)}>
    <span style:width={`${Math.min(today / DAILY_GOAL, 1) * 100}%`}></span>
  </div>
</section>

<style>
  .daily { padding: 20px; border-radius: var(--radius-lg); background: var(--surface); box-shadow: var(--lift); }
  .count { font-size: 0.95rem; color: var(--text-muted); }
  strong { margin-right: 4px; font-family: var(--font-mincho); font-size: 3rem; line-height: 1; color: var(--text); }
  ol { list-style: none; display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin: 14px 0; }
  li { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 0.7rem; color: var(--text-muted); }
  li.today { font-weight: 700; color: var(--text); }
  .seal { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; border: 1.5px dashed var(--line-strong); font-family: var(--font-mincho); font-size: 0.95rem; font-weight: 700; }
  .done .seal { border: 2px solid var(--primary); color: var(--primary); rotate: -8deg; }
  .done.today .seal { animation: stamp 0.4s ease-out; }
  .goal { margin-bottom: 6px; font-size: 0.8rem; color: var(--text-muted); }
  .bar { height: 6px; border-radius: 999px; background: var(--wash); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--primary); transition: width 0.5s; }
</style>
