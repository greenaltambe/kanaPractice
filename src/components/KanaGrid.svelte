<script>
  import { hiraganaGroups } from '../lib/data/hiragana.js';
  import { katakanaGroups } from '../lib/data/katakana.js';

  let { selectedGroups = [], onSelectionChange } = $props();

  const scripts = [
    { title: 'Hiragana', groups: hiraganaGroups },
    { title: 'Katakana', groups: katakanaGroups },
  ];

  let selectedSet = $derived(new Set(selectedGroups));

  function toggleGroup(groupId) {
    const next = new Set(selectedSet);
    if (next.has(groupId)) {
      next.delete(groupId);
    } else {
      next.add(groupId);
    }
    onSelectionChange?.(Array.from(next));
  }

  function setAllForScript(groups, select) {
    const next = new Set(selectedSet);
    for (const g of groups) {
      if (select) {
        next.add(g.id);
      } else {
        next.delete(g.id);
      }
    }
    onSelectionChange?.(Array.from(next));
  }

  // "Hiragana - Basic (50 Sounds)" -> "Basic"
  const shortName = name => name.split(' - ')[1]?.split(' (')[0] ?? name;
</script>

<div class="kana-groups">
  {#each scripts as script}
    <section>
      <header>
        <h2>{script.title}</h2>
        <div class="bulk">
          <button class="btn-quiet" onclick={() => setAllForScript(script.groups, true)} aria-label={`Select all ${script.title}`}>
            All
          </button>
          <button class="btn-quiet" onclick={() => setAllForScript(script.groups, false)} aria-label={`Clear ${script.title}`}>
            None
          </button>
        </div>
      </header>

      <div class="grid">
        {#each script.groups as group}
          <label class="group-card" class:checked={selectedSet.has(group.id)}>
            <span class="card-header">
              <input
                type="checkbox"
                checked={selectedSet.has(group.id)}
                onchange={() => toggleGroup(group.id)}
              />
              <span class="group-name">{shortName(group.name)}</span>
              <span class="char-count">{group.chars.length} kana</span>
            </span>
            <span class="preview" lang="ja">
              {#each group.chars.slice(0, 10) as c}
                <span>{c.kana}</span>
              {/each}
              {#if group.chars.length > 10}<span>…</span>{/if}
            </span>
          </label>
        {/each}
      </div>
    </section>
  {/each}
</div>

<style>
  .kana-groups {
    display: flex;
    flex-direction: column;
    gap: 28px;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }

  h2 {
    font-size: 1.15rem;
  }

  .bulk {
    display: flex;
    gap: 8px;
  }

  .bulk button {
    min-width: 64px;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 10px;
  }

  .group-card {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 14px;
    border-radius: var(--radius-md);
    border: 2px solid var(--edge);
    background: var(--surface);
    box-shadow: 0 4px 0 var(--edge);
    cursor: pointer;
    transition: transform 0.08s, box-shadow 0.08s;
  }

  .group-card:active {
    transform: translateY(4px);
    box-shadow: 0 0 0 var(--edge);
  }

  .group-card:hover {
    border-color: var(--line-strong);
  }

  .group-card.checked {
    border-color: var(--primary);
    box-shadow: 0 4px 0 var(--primary);
    background: var(--wash);
  }

  .card-header {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  input {
    width: 18px;
    height: 18px;
    accent-color: var(--primary);
  }

  .group-name {
    flex: 1;
    font-weight: 700;
    font-size: 0.95rem;
  }

  .char-count {
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .preview {
    display: flex;
    flex-wrap: wrap;
    column-gap: 8px;
    font-family: var(--font-brush);
    font-size: 1.15rem;
    color: var(--text-muted);
  }

  .checked .preview {
    color: var(--text);
  }
</style>
