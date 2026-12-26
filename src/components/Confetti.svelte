<script>
  const colors = ['#d6431f', '#ffc532', '#4caf72', '#7d6cf0', '#f59a86'];
  const pieces = Array.from({ length: 70 }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.5,
    time: 1.6 + Math.random() * 1.4,
    drift: (Math.random() - 0.5) * 160,
    color: colors[i % colors.length],
  }));
</script>

<div class="confetti" aria-hidden="true">
  {#each pieces as p}
    <i style="left:{p.left}%; background:{p.color}; animation-delay:{p.delay}s; animation-duration:{p.time}s; --drift:{p.drift}px"></i>
  {/each}
</div>

<style>
  .confetti { position: fixed; inset: 0; z-index: 60; pointer-events: none; overflow: hidden; }
  i { position: absolute; top: -16px; width: 9px; height: 14px; border-radius: 3px; opacity: 0; animation: fall ease-in forwards; }
  @keyframes fall {
    0% { opacity: 1; transform: translate(0, 0) rotate(0); }
    100% { opacity: 0.9; transform: translate(var(--drift), 105vh) rotate(720deg); }
  }
</style>
