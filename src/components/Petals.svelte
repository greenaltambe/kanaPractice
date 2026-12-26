<script>
  // Sakura petals, for a new row or a good session
  const colors = ['#f4a9b8', '#f7c3cd', '#ee8fa3', '#d6431f'];
  const petals = Array.from({ length: 36 }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.9,
    time: 2.4 + Math.random() * 1.8,
    drift: (Math.random() - 0.5) * 220,
    size: 9 + Math.random() * 9,
    color: colors[i % colors.length],
  }));
</script>

<div class="petals" aria-hidden="true">
  {#each petals as p}
    <i style="left:{p.left}%; width:{p.size}px; height:{p.size}px; background:{p.color}; animation-delay:{p.delay}s; animation-duration:{p.time}s; --drift:{p.drift}px"></i>
  {/each}
</div>

<style>
  .petals { position: fixed; inset: 0; z-index: 60; pointer-events: none; overflow: hidden; }
  i { position: absolute; top: -24px; border-radius: 80% 0; opacity: 0; animation: fall ease-in-out forwards; }
  @keyframes fall {
    0% { opacity: 0.95; transform: translate(0, 0) rotate(0); }
    50% { transform: translate(calc(var(--drift) * -0.3), 50vh) rotate(180deg) rotateY(160deg); }
    100% { opacity: 0.7; transform: translate(var(--drift), 106vh) rotate(380deg); }
  }
</style>
