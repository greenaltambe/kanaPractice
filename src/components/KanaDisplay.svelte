<script>
  let { kana = '', fontVariation = true } = $props();

  // Textbook handwriting, gothic and mincho: the three styles a reader meets most
  const fonts = [
    'var(--font-brush)',
    'var(--font-ui)',
    'var(--font-mincho)'
  ];

  let selectedFont = $state(fonts[0]);

  $effect(() => {
    if (kana && fontVariation) {
      selectedFont = fonts[Math.floor(Math.random() * fonts.length)];
    } else {
      selectedFont = fonts[0];
    }
  });
</script>

<div class="glyph" class:pair={kana.length > 1} style:font-family={selectedFont} lang="ja" aria-live="polite">
  {kana}
</div>

<style>
  .glyph {
    font-size: 34cqw;
    line-height: 1;
    font-weight: 500;
    white-space: nowrap;
  }

  .glyph.pair {
    font-size: 24cqw;
  }
</style>
