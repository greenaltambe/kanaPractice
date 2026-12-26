<script>
  // fill: how much of the container's width long text may take, in percent
  let { kana = '', fontVariation = true, fill = 56 } = $props();

  // Textbook handwriting, gothic and mincho: the three styles a reader meets most
  const fonts = [
    'var(--font-brush)',
    'var(--font-ui)',
    'var(--font-mincho)'
  ];

  let selectedFont = $state(fonts[0]);
  // A new font for each new kana, not for every session update
  let shown = $derived(kana);

  $effect(() => {
    if (shown && fontVariation) {
      selectedFont = fonts[Math.floor(Math.random() * fonts.length)];
    } else {
      selectedFont = fonts[0];
    }
  });
</script>

<!-- Longer text shrinks so a whole word fits across the plate -->
{#key kana}
<div
  class="glyph"
  class:pair={kana.length > 1}
  style:font-family={selectedFont}
  style:font-size={kana.length > 2 ? `${Math.min(24, fill / kana.length)}cqw` : null}
  lang="ja"
  aria-live="polite"
>
  {kana}
</div>
{/key}

<style>
  .glyph {
    font-size: 34cqw;
    line-height: 1;
    font-weight: 500;
    white-space: nowrap;
    animation: deal 0.25s ease-out;
  }

  .glyph.pair {
    font-size: 24cqw;
  }

  /* Each new kana turns over like a card */
  @keyframes deal {
    from { opacity: 0; transform: rotateY(80deg); }
  }
</style>
