<script>
  import { stages } from '../lib/data/stages.js';
  import { getKanaForStage } from '../lib/data/index.js';
  import Icon from '../lib/components/Icon.svelte';

  // With `selected`, rows are ticked for custom practice and none are locked
  let { currentStageId = 1, onSelectStage, selected = null, onSelectionChange } = $props();

  let picking = $derived(selected !== null);
  let chosen = $derived(new Set(selected));

  function choose(ids, on) {
    const next = new Set(chosen);
    for (const id of ids) on ? next.add(id) : next.delete(id);
    onSelectionChange?.([...next]);
  }

  const categories = {
    gojuon: 'basic sounds',
    dakuten: 'voiced sounds',
    handakuten: 'voiced sounds',
    yoon: 'combinations',
    extended: 'foreign sounds',
  };

  // Consecutive stages that teach the same kind of sound
  const sections = [];
  for (const stage of stages) {
    const script = stage.script === 'hiragana' ? 'Hiragana' : 'Katakana';
    const title = `${script} ${categories[stage.charFilter.group.split('-')[1]]}`;
    if (sections.at(-1)?.title !== title) {
      sections.push({ title, stages: [] });
    }
    sections.at(-1).stages.push({ ...stage, kana: getKanaForStage(stage.id).map(k => k.kana) });
  }
</script>

<div class="stage-map">
  <p class="intro">
    {#if picking}
      Tick the rows you want to drill. Any row can be picked, including ones you haven't reached.
    {:else}
      Learn every kana in a row to unlock the next. <span class="seal" lang="ja">済</span> means a row is done;
      choosing a done row restarts your progress from there.
    {/if}
  </p>

  {#each sections as section}
    {@const done = section.stages.filter(s => s.id < currentStageId).length}
    {@const ids = section.stages.map(s => s.id)}
    <section>
      <header>
        <h2>{section.title}</h2>
        {#if picking}
          <div class="bulk">
            <button class="btn-quiet" onclick={() => choose(ids, true)} aria-label={`Select all ${section.title}`}>All</button>
            <button class="btn-quiet" onclick={() => choose(ids, false)} aria-label={`Clear ${section.title}`}>None</button>
          </div>
        {:else}
          <span>{done} of {section.stages.length} rows</span>
        {/if}
      </header>

      <ol>
        {#each section.stages as stage}
          {@const completed = !picking && stage.id < currentStageId}
          {@const current = !picking && stage.id === currentStageId}
          {@const ticked = picking && chosen.has(stage.id)}
          <li>
            <button
              class="stage-tile"
              class:completed
              class:current
              class:ticked
              disabled={!picking && stage.id > currentStageId}
              aria-pressed={picking ? ticked : undefined}
              aria-current={current ? 'step' : undefined}
              aria-label={picking
                ? stage.name
                : `Stage ${stage.id}, ${stage.name}, ${completed ? 'completed, choose to restart from here' : current ? 'current' : 'locked'}`}
              onclick={() => picking ? choose([stage.id], !ticked) : onSelectStage?.(stage.id)}
            >
              <span class="top">
                <span class="number">{stage.id}</span>
                {#if picking}
                  <span class="tick" aria-hidden="true">{#if ticked}<Icon name="check" size={14} strokeWidth={3.5} />{/if}</span>
                {:else if completed}
                  <!-- A red seal reading "done" -->
                  <span class="seal" lang="ja" aria-hidden="true">済</span>
                {:else if current}
                  <span class="now">Now</span>
                {:else}
                  <Icon name="lock" size={13} />
                {/if}
              </span>
              <span class="kana" lang="ja">
                {#each stage.kana as k}<span>{k}</span>{/each}
              </span>
            </button>
          </li>
        {/each}
      </ol>
    </section>
  {/each}
</div>

<style>
  .stage-map {
    display: flex;
    flex-direction: column;
    gap: 28px;
  }

  .intro {
    color: var(--text-muted);
    font-size: 0.9rem;
    max-width: 60ch;
  }

  header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;
  }

  h2 {
    font-size: 1.15rem;
  }

  header span {
    font-size: 0.8rem;
    color: var(--text-muted);
    white-space: nowrap;
  }

  ol {
    list-style: none;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 10px;
  }

  li {
    display: flex;
  }

  .stage-tile {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
    min-height: 82px;
    padding: 10px 12px 12px;
    text-align: left;
    border-radius: var(--radius-md);
    border: 1px solid var(--line);
    background: var(--surface);
  }

  .stage-tile.completed {
    border-color: var(--line-strong);
  }

  .stage-tile.completed:hover {
    border-color: var(--primary);
    background: var(--wash);
  }

  .stage-tile.current {
    background: var(--button);
    border-color: var(--button);
    color: var(--on-button);
  }

  .stage-tile:disabled {
    background: transparent;
    border-style: dashed;
    color: var(--text-muted);
  }

  header { align-items: center; }
  .bulk { display: flex; gap: 6px; }

  .stage-tile { transition: transform 0.15s, box-shadow 0.15s; }
  .stage-tile:not(:disabled):hover { transform: translateY(-3px); box-shadow: var(--lift); }
  .stage-tile:not(:disabled):active { transform: scale(0.97); }

  .stage-tile.ticked {
    border-color: var(--primary);
    box-shadow: inset 0 0 0 2px var(--primary);
    background: var(--wash);
  }

  .tick {
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 1.5px solid var(--track);
  }

  .ticked .tick {
    border-color: var(--button);
    background: var(--button);
    color: var(--on-button);
    animation: pop 0.25s;
  }

  .top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.75rem;
  }

  .intro .seal {
    display: inline-block;
  }

  .seal {
    padding: 0 3px;
    border: 1.5px solid var(--primary);
    border-radius: 4px;
    font-family: var(--font-mincho);
    font-size: 0.8rem;
    font-weight: 700;
    line-height: 1.35;
    color: var(--primary);
    transform: rotate(-7deg);
  }

  .number {
    color: var(--text-muted);
    font-variant-numeric: tabular-nums;
  }

  .current .number {
    color: inherit;
  }

  .now {
    font-weight: 700;
  }

  .kana {
    display: flex;
    flex-wrap: wrap;
    column-gap: 6px;
    font-family: var(--font-brush);
    font-size: 1.2rem;
    font-weight: 600;
    line-height: 1.4;
  }

  .stage-tile:disabled .kana {
    font-weight: 400;
  }

  @media (max-width: 420px) {
    ol {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
