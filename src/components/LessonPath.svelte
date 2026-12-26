<script>
  import { onMount } from 'svelte';
  import { stages } from '../lib/data/stages.js';
  import { getKanaForStage } from '../lib/data/index.js';
  import { getStageSegments } from '../lib/engine/progression.js';
  import Icon from '../lib/components/Icon.svelte';
  import Mascot from './Mascot.svelte';

  let { currentStageId = 1, stats = {}, onSelectStage, onStart } = $props();

  const categories = {
    gojuon: 'basic sounds',
    dakuten: 'voiced sounds',
    handakuten: 'voiced sounds',
    yoon: 'combinations',
    extended: 'foreign sounds',
  };

  // Consecutive stages that teach the same kind of sound
  const units = [];
  for (const stage of stages) {
    const script = stage.script === 'hiragana' ? 'Hiragana' : 'Katakana';
    const title = `${script} ${categories[stage.charFilter.group.split('-')[1]]}`;
    if (units.at(-1)?.title !== title) units.push({ title, stages: [] });
    units.at(-1).stages.push({ ...stage, kana: getKanaForStage(stage.id).map(k => k.kana) });
  }

  // The path swings left and right like a winding road
  const swing = [0, 44, 66, 44, 0, -44, -66, -44];

  let segments = $derived(getStageSegments(stats, currentStageId));
  let progress = $derived(segments.reduce((sum, s) => sum + s.fill, 0) / (segments.length || 1));
  let root;

  // Open on where you are if it would start below the fold
  onMount(() => {
    const node = root.querySelector('[aria-current]');
    if (node?.getBoundingClientRect().bottom > innerHeight - 140) {
      node.scrollIntoView({ block: 'center' });
    }
  });
</script>

<div class="path" bind:this={root}>
  {#each units as unit, u}
    {@const done = unit.stages.filter(s => s.id < currentStageId).length}
    <section>
      <header class:locked={unit.stages[0].id > currentStageId}>
        <div>
          <h2>{unit.title}</h2>
          <p>{done} of {unit.stages.length} rows done</p>
        </div>
        <span class="unit-kana" lang="ja" aria-hidden="true">{unit.stages[0].kana[0]}</span>
      </header>

      <ol>
        {#each unit.stages as stage, i}
          {@const completed = stage.id < currentStageId}
          {@const current = stage.id === currentStageId}
          {@const x = swing[i % swing.length] * (u % 2 ? -1 : 1)}
          <li style:--x={`${x}px`} class:current>
            {#if current}
              <span class="bubble" aria-hidden="true">Start</span>
              <span class="buddy" class:left={x > 0}><Mascot size={84} /></span>
            {/if}
            <span class="ring" style:--progress={current ? progress : 0}>
              <button
                class="node"
                class:completed
                class:current
                disabled={stage.id > currentStageId}
                aria-current={current ? 'step' : undefined}
                aria-label={`Stage ${stage.id}, ${stage.name}, ${completed ? 'completed, choose to restart from here' : current ? 'current, start practicing' : 'locked'}`}
                onclick={() => current ? onStart?.() : onSelectStage?.(stage.id)}
              >
                {#if completed}
                  <Icon name="check" size={30} strokeWidth={4} />
                {:else if current}
                  <Icon name="star" size={30} />
                {:else}
                  <Icon name="lock" size={24} strokeWidth={2.5} />
                {/if}
              </button>
            </span>
            <span class="row-kana" lang="ja">{stage.kana.join(' ')}</span>
          </li>
        {/each}
      </ol>
    </section>
  {/each}
</div>

<style>
  .path { display: flex; flex-direction: column; gap: 24px; overflow-x: clip; padding-bottom: 8px; }

  header {
    position: sticky; top: var(--header-offset, 0px); z-index: 5;
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 14px 18px; border-radius: var(--radius-md);
    background: var(--button); color: var(--on-button); box-shadow: 0 5px 0 var(--button-edge);
  }
  header.locked { background: var(--wash); color: var(--text-muted); box-shadow: 0 5px 0 var(--edge); }
  h2 { font-size: 1.15rem; }
  header p { font-size: 0.8rem; font-weight: 700; opacity: 0.9; }
  .unit-kana { font-family: var(--font-brush); font-size: 2.2rem; line-height: 1; }

  ol { list-style: none; display: flex; flex-direction: column; align-items: center; gap: 14px; padding-top: 26px; }
  li { position: relative; display: flex; flex-direction: column; align-items: center; translate: var(--x) 0; }
  li.current { margin-top: 34px; }

  .ring { display: grid; place-items: center; width: 88px; height: 82px; border-radius: 50%; }
  .current .ring {
    background: conic-gradient(var(--gold) calc(var(--progress) * 360deg), var(--wash) 0);
    height: 88px;
    mask: radial-gradient(circle, #000 34px, transparent 35px, transparent 37px, #000 38px);
  }

  .node {
    display: grid; place-items: center; width: 68px; height: 60px; border-radius: 50%;
    background: var(--wash); color: var(--text-muted); box-shadow: 0 8px 0 var(--edge);
    transition: transform 0.08s, box-shadow 0.08s;
  }
  .node.completed { background: var(--gold); color: #fff; box-shadow: 0 8px 0 #a87400; }
  .node.current { background: var(--button); color: var(--on-button); box-shadow: 0 8px 0 var(--button-edge); }
  .node.current :global(svg) { fill: currentColor; }
  .node:hover:not(:disabled) { filter: brightness(1.1); }
  .node:active:not(:disabled) { transform: translateY(8px); box-shadow: 0 0 0 transparent; }

  .row-kana { margin-top: 6px; font-family: var(--font-brush); font-size: 0.95rem; font-weight: 600; color: var(--text-muted); white-space: nowrap; }
  .current .row-kana { color: var(--text); }

  .bubble {
    position: absolute; bottom: calc(100% - 2px); z-index: 2; pointer-events: none;
    padding: 6px 14px; border: 2px solid var(--edge); border-radius: 12px;
    background: var(--surface); color: var(--primary); font-weight: 800;
    animation: bob 1.3s ease-in-out infinite;
  }
  .bubble::after {
    content: ''; position: absolute; left: calc(50% - 6px); bottom: -7px; width: 10px; height: 10px;
    background: var(--surface); border: solid var(--edge); border-width: 0 2px 2px 0; rotate: 45deg;
  }
  .buddy { position: absolute; top: 0; left: calc(100% + 36px); }
  .buddy.left { left: auto; right: calc(100% + 36px); }

  @media (max-width: 500px) {
    .buddy { left: calc(100% + 4px); }
    .buddy.left { left: auto; right: calc(100% + 4px); }
  }

  @keyframes bob { 50% { transform: translateY(-6px); } }
</style>
