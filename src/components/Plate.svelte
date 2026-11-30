<script>
  // A porcelain plate. With segments, its rim shows progress for each kana of a stage.
  let { segments = [], activeKana = null, error = false, pulse = 0, children } = $props();

  const C = 160;
  const RING = 119;
  const LABEL = 143;

  function point(radius, degrees) {
    const rad = (degrees * Math.PI) / 180;
    return [C + radius * Math.cos(rad), C + radius * Math.sin(rad)];
  }

  let arcs = $derived.by(() => {
    const step = 360 / segments.length;
    const gap = segments.length > 1 ? 9 : 0;
    return segments.map((segment, i) => {
      const middle = -90 + i * step;
      const half = Math.min(step - gap, 359) / 2;
      const [x1, y1] = point(RING, middle - half);
      const [x2, y2] = point(RING, middle + half);
      const [lx, ly] = point(LABEL, middle);
      return {
        ...segment,
        d: `M ${x1} ${y1} A ${RING} ${RING} 0 ${half > 90 ? 1 : 0} 1 ${x2} ${y2}`,
        lx,
        ly,
      };
    });
  });

  let description = $derived(
    segments.length
      ? `${segments.filter(s => s.mastered).length} of ${segments.length} kana in this stage learned`
      : ''
  );
</script>

<div class="plate" class:error>
  <svg viewBox="0 0 320 320" role="img" aria-label={description} aria-hidden={segments.length === 0}>
    <circle class="dish" cx={C} cy={C} r="105" />
    <circle class="rim" cx={C} cy={C} r="97" />
    <circle class="rim thin" cx={C} cy={C} r="92" />
    {#if pulse > 0}
      {#key pulse}
        <circle class="ripple" cx={C} cy={C} r="105" />
      {/key}
    {/if}

    {#each arcs as arc (arc.kana)}
      <g class="segment" class:active={arc.kana === activeKana} class:mastered={arc.mastered}>
        <path class="track" d={arc.d} />
        <path class="fill" d={arc.d} pathLength="1" stroke-dasharray={`${arc.fill} 2`} opacity={arc.fill > 0 ? 1 : 0} />
        <circle class="marker" cx={arc.lx} cy={arc.ly} r="16" />
        <text x={arc.lx} y={arc.ly} class:pair={arc.kana.length > 1}>{arc.kana}</text>
      </g>
    {/each}
  </svg>

  <div class="center">
    {@render children?.()}
  </div>
</div>

<style>
  .plate {
    position: relative;
    width: 100%;
    aspect-ratio: 1;
    container-type: inline-size;
    user-select: none;
  }

  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .dish {
    fill: var(--surface);
    stroke: var(--line);
    stroke-width: 1.5;
  }

  .rim {
    fill: none;
    stroke: var(--cobalt);
    stroke-width: 2.5;
    transition: stroke 0.15s;
  }

  .rim.thin {
    stroke-width: 0.75;
  }

  .error .rim {
    stroke: var(--shu);
  }

  .error {
    animation: shake 0.25s ease;
  }

  .ripple {
    fill: none;
    stroke: var(--cobalt);
    stroke-width: 3;
    transform-origin: center;
    animation: ripple 0.45s ease-out forwards;
    pointer-events: none;
  }

  .track, .fill {
    fill: none;
    stroke-linecap: round;
  }

  /* Empty and filled differ in thickness as well as colour */
  .track {
    stroke: var(--track);
    stroke-width: 2.5;
  }

  .fill {
    stroke: var(--cobalt);
    stroke-width: 8;
    transition: stroke-dasharray 0.3s ease;
  }

  .marker {
    fill: transparent;
  }

  text {
    font-family: var(--font-brush);
    font-size: 19px;
    font-weight: 600;
    fill: var(--text-muted);
    text-anchor: middle;
    dominant-baseline: central;
  }

  text.pair {
    font-size: 15px;
  }

  .mastered text {
    fill: var(--cobalt);
  }

  .active .marker {
    fill: var(--cobalt);
  }

  .active text {
    fill: var(--on-cobalt);
  }

  .center {
    position: absolute;
    inset: 20%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
  }

  @keyframes ripple {
    from { opacity: 0.8; transform: scale(1); }
    to { opacity: 0; transform: scale(1.14); }
  }

  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-6px); }
    75% { transform: translateX(6px); }
  }
</style>
