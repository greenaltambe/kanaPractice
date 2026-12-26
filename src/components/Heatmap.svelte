<script>
  import { hiraganaGroups, katakanaGroups } from '../lib/data/index.js';
  import { speakKana } from '../lib/utils/audio.js';
  import Icon from '../lib/components/Icon.svelte';

  let { stats = {} } = $props();

  const vowels = ['a', 'i', 'u', 'e', 'o'];
  const groupTitles = {
    basic: 'Basic',
    dakuten: 'Voiced',
    handakuten: 'Half-voiced',
    yoon: 'Combinations',
    extended: 'Foreign sounds',
  };

  // Lay kana out as the traditional chart does: one row per consonant, columns by vowel
  function toChart(group) {
    const columns = group.type === 'yoon' ? ['a', 'u', 'o'] : group.type === 'extended' ? null : vowels;
    const rows = [];
    for (const char of group.chars) {
      const key = char.romaji[0] === 'n' ? 'n' : char.row;
      if (rows.at(-1)?.key !== key) rows.push({ key, cells: [] });
      const column = columns ? Math.max(0, columns.indexOf(char.romaji[0].at(-1))) + 1 : null;
      rows.at(-1).cells.push({ ...char, column });
    }
    return { title: groupTitles[group.type], columns: columns?.length ?? 6, rows };
  }

  const charts = {
    Hiragana: hiraganaGroups.map(toChart),
    Katakana: katakanaGroups.map(toChart),
  };

  let script = $state('Hiragana');
  let selected = $state(null);

  function getRecord(kana) {
    const s = stats[kana];
    if (!s?.totalSeen) return { level: 'unseen', strength: 0 };
    const accuracy = s.totalCorrect / s.totalSeen;
    // A bar needs five answers to fill, so one lucky guess doesn't look learned
    const strength = accuracy * Math.min(s.totalSeen, 5) / 5;
    const level = accuracy < 0.5 ? 'low' : accuracy >= 0.85 && s.totalSeen >= 3 ? 'gold' : 'mid';
    return { level, strength };
  }

  function describe(item) {
    const s = stats[item.kana];
    return s?.totalSeen
      ? `${s.totalCorrect} of ${s.totalSeen} correct`
      : 'not practiced yet';
  }

  function play(item) {
    selected = item;
    speakKana(item.kana);
  }
</script>

<div class="chart">
  <div class="tabs" role="group" aria-label="Script">
    {#each Object.keys(charts) as name}
      <button class:active={script === name} aria-pressed={script === name} onclick={() => { script = name; selected = null; }}>
        {name}
      </button>
    {/each}
  </div>

  <p class="intro">Tap a kana to hear it. Gold means 85% or better.</p>

  <div class="groups">
    {#each charts[script] as group}
      <section>
        <h4>{group.title}</h4>
        {#each group.rows as row}
          <div class="row" style:--columns={group.columns}>
            {#each row.cells as item (item.kana)}
              {@const record = getRecord(item.kana)}
              <button
                class={`cell ${record.level}`}
                class:selected={selected?.kana === item.kana}
                style:grid-column={item.column}
                title={`${item.kana} (${item.romaji.join(', ')}): ${describe(item)}`}
                onclick={() => play(item)}
              >
                <span class="glyph" lang="ja">{item.kana}</span>
                <span class="romaji">{item.romaji[0]}</span>
                <span class="meter"><span style:width={`${record.strength * 100}%`}></span></span>
              </button>
            {/each}
          </div>
        {/each}
      </section>
    {/each}
  </div>

  {#if selected}
    <div class="detail" aria-live="polite">
      <strong lang="ja">{selected.kana}</strong>
      <span><b>{selected.romaji.join(' or ')}</b>{describe(selected)}</span>
      <button class="btn-primary" onclick={() => speakKana(selected.kana)}>
        <Icon name="volume" size={18} /> Play
      </button>
      <button class="btn-quiet" onclick={() => speakKana(selected.kana, 0.5)}>Slow</button>
      <button class="icon-btn" aria-label="Close" onclick={() => selected = null}>
        <Icon name="x" size={18} />
      </button>
    </div>
  {/if}
</div>

<style>
  .chart { display: flex; flex-direction: column; gap: 14px; }

  .tabs { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 2px solid var(--edge); }
  .tabs button { min-height: 48px; margin-bottom: -2px; border-bottom: 4px solid transparent; font-weight: 800; color: var(--text-muted); }
  .tabs button.active { border-bottom-color: var(--primary); color: var(--primary); }

  .intro { font-size: 0.85rem; color: var(--text-muted); text-align: center; }

  /* Columns pack the short tables under each other */
  .groups { columns: 3 250px; column-gap: 24px; }

  section { display: flex; flex-direction: column; gap: 9px; margin-bottom: 26px; break-inside: avoid; }
  h4 { font-size: 0.9rem; font-weight: 800; }
  .row { display: grid; grid-template-columns: repeat(var(--columns), minmax(0, 1fr)); gap: 6px; }

  .cell {
    display: flex; flex-direction: column; align-items: center; gap: 1px;
    padding: 5px 4px 7px; line-height: 1.2;
    border: 2px solid var(--edge); border-radius: 12px; box-shadow: 0 3px 0 var(--edge);
    transition: transform 0.1s, box-shadow 0.1s;
  }
  .cell:hover { transform: translateY(-2px); box-shadow: 0 5px 0 var(--edge); }
  .cell:active { transform: translateY(3px); box-shadow: 0 0 0 var(--edge); }
  .cell.gold { border-color: var(--gold); background: var(--gold-wash); box-shadow: 0 3px 0 var(--gold); }
  .cell.gold .glyph, .cell.gold .romaji { color: var(--gold-ink); }
  .cell.low { border-color: var(--error); box-shadow: 0 3px 0 var(--error); }
  .cell.selected { outline: 3px solid var(--primary); outline-offset: 2px; }
  .cell.selected .glyph { animation: pop 0.3s; }

  .glyph { font-family: var(--font-brush); font-size: 1.25rem; font-weight: 600; white-space: nowrap; }
  .romaji { font-size: 0.72rem; font-weight: 700; color: var(--text-muted); }
  .meter { width: 80%; height: 6px; border-radius: 999px; background: var(--wash); overflow: hidden; }
  .meter span { display: block; height: 100%; border-radius: inherit; background: var(--gold); transition: width 0.4s; }
  .low .meter span { background: var(--error); }

  .detail {
    position: sticky; bottom: 12px; z-index: 5;
    display: flex; align-items: center; gap: 12px;
    padding: 12px 14px; border: 2px solid var(--primary); border-radius: var(--radius-lg);
    background: var(--surface); animation: rise 0.2s;
  }
  .detail strong { font-family: var(--font-brush); font-size: 2.4rem; line-height: 1; white-space: nowrap; }
  .detail > span { flex: 1; min-width: 0; font-size: 0.8rem; color: var(--text-muted); }
  .detail b { display: block; font-size: 1.05rem; color: var(--text); }
  .detail .btn-primary { min-height: 44px; padding: 0 18px; gap: 8px; }

  @media (max-width: 760px) {
    .detail { bottom: calc(76px + env(safe-area-inset-bottom)); flex-wrap: wrap; gap: 8px 12px; }
    .detail > span { flex-basis: 50%; }
    .detail .icon-btn { order: 1; }
    .detail .btn-primary, .detail .btn-quiet { order: 2; flex: 1; }
  }
</style>
