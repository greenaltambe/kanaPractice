<script>
  import { stages } from '../lib/data/stages.js';
  import { getKanaForStage } from '../lib/data/index.js';
  import Icon from '../lib/components/Icon.svelte';

  let { currentStageId = 1, onSelectStage } = $props();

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
    Learn every kana in a row to unlock the next. <span class="seal" lang="ja">済</span> means a row is done;
    choosing a done row restarts your progress from there.
  </p>

  {#each sections as section}
    {@const done = section.stages.filter(s => s.id < currentStageId).length}
    <section>
      <header>
        <h2>{section.title}</h2>
        <span>{done} of {section.stages.length} rows</span>
      </header>

      <ol>
        {#each section.stages as stage}
          {@const completed = stage.id < currentStageId}
          {@const current = stage.id === currentStageId}
          <li>
            <button
              class="stage-tile"
              class:completed
              class:current
              disabled={stage.id > currentStageId}
              aria-current={current ? 'step' : undefined}
              aria-label={`Stage ${stage.id}, ${stage.name}, ${completed ? 'completed, choose to restart from here' : current ? 'current' : 'locked'}`}
              onclick={() => onSelectStage?.(stage.id)}
            >
              <span class="top">
                <span class="number">{stage.id}</span>
                {#if completed}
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
