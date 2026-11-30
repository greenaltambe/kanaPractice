<script>
  import { hiraganaGroups, katakanaGroups } from '../lib/data/index.js';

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

  function getAccuracy(kana) {
    const s = stats[kana];
    if (!s || !s.totalSeen) return null;
    return Math.round((s.totalCorrect / s.totalSeen) * 100);
  }

  function getColorClass(acc) {
    if (acc === null) return 'unseen';
    if (acc >= 85) return 'great';
    if (acc >= 70) return 'good';
    if (acc >= 50) return 'weak';
    return 'critical';
  }

  function describe(item) {
    const s = stats[item.kana];
    return s?.totalSeen
      ? `${s.totalCorrect} of ${s.totalSeen} correct`
      : 'not practiced yet';
  }
</script>

<div class="chart">
  <div class="toolbar">
    <div class="segmented" role="group" aria-label="Script">
      {#each Object.keys(charts) as name}
        <button class:active={script === name} aria-pressed={script === name} onclick={() => { script = name; selected = null; }}>
          {name}
        </button>
      {/each}
    </div>
    <ul class="legend">
      <li><span class="swatch unseen"></span>Not practiced</li>
      <li><span class="swatch critical"></span>Under 50%</li>
      <li><span class="swatch weak"></span>50 to 69%</li>
      <li><span class="swatch good"></span>70 to 84%</li>
      <li><span class="swatch great"></span>85% and up</li>
    </ul>
  </div>

  <p class="detail" aria-live="polite">
    {#if selected}
      <strong lang="ja">{selected.kana}</strong> {selected.romaji.join(' or ')}, {describe(selected)}
    {:else}
      Select a kana to see its record.
    {/if}
  </p>

  <div class="groups">
    {#each charts[script] as group}
      <section>
        <h4>{group.title}</h4>
        {#each group.rows as row}
          <div class="row" style:--columns={group.columns}>
            {#each row.cells as item (item.kana)}
              {@const acc = getAccuracy(item.kana)}
              <button
                class={`cell ${getColorClass(acc)}`}
                class:selected={selected?.kana === item.kana}
                style:grid-column={item.column}
                title={`${item.kana} (${item.romaji.join(', ')}): ${describe(item)}`}
                onclick={() => selected = item}
              >
                <span class="glyph" lang="ja">{item.kana}</span>
                <span class="acc">{acc !== null ? `${acc}%` : item.romaji[0]}</span>
              </button>
            {/each}
          </div>
        {/each}
      </section>
    {/each}
  </div>
</div>

<style>
  .chart {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    list-style: none;
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .legend li {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .swatch {
    width: 14px;
    height: 14px;
    border-radius: 4px;
  }

  .detail {
    min-height: 1.6em;
    font-size: 0.9rem;
    color: var(--text-muted);
  }

  .detail strong {
    margin-right: 4px;
    font-size: 1.2rem;
    color: var(--text);
  }

  /* Columns pack the short tables under each other */
  .groups {
    columns: 3 250px;
    column-gap: 24px;
  }

  section {
    display: flex;
    flex-direction: column;
    gap: 5px;
    margin-bottom: 22px;
    break-inside: avoid;
  }

  h4 {
    font-size: 0.85rem;
    font-weight: 700;
    margin-bottom: 2px;
  }

  .row {
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    gap: 5px;
  }

  .cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 48px;
    padding: 3px 0;
    border-radius: var(--radius-sm);
    line-height: 1.2;
  }

  .cell.selected {
    outline: 3px solid var(--text);
    outline-offset: 1px;
  }

  .glyph {
    font-family: var(--font-brush);
    font-size: 1.2rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .acc {
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
  }

  .unseen { border: 1.5px dashed var(--track); color: var(--text-muted); }
  .critical { background: var(--error); color: var(--surface); }
  .weak { background: var(--amber); color: var(--amber-ink); }
  .good { background: var(--fair); color: var(--text); box-shadow: inset 0 0 0 1.5px var(--fair-line); }
  .great { background: var(--good); color: var(--on-good); }
</style>
