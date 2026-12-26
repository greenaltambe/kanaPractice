<script>
  // Koro, a daruma doll: falls over, gets back up. mood: 'idle' | 'happy' | 'oops'
  let { mood = 'idle', size = 96 } = $props();
</script>

<svg class="mascot {mood}" width={size} height={size} viewBox="0 0 100 104" aria-hidden="true">
  <ellipse class="shadow" cx="50" cy="99" rx="30" ry="4" />
  <g class="body">
    <path class="shell" d="M50 4C24 4 8 32 8 62c0 24 17 36 42 36s42-12 42-36C92 32 76 4 50 4Z" />
    <path class="face" d="M50 18c-20 0-29 11-29 25 0 13 11 21 29 21s29-8 29-21c0-14-9-25-29-25Z" />
    <path class="trim" d="M22 72q8 16 16 20M78 72q-8 16-16 20M50 72v18" />
    {#if mood === 'happy'}
      <path class="ink" d="M31 41q6-9 12 0M57 41q6-9 12 0" />
      <path class="mouth" d="M41 50q9 12 18 0Z" />
    {:else}
      <g class="eyes">
        <circle cx="37" cy="39" r="6" />
        <circle cx="63" cy="39" r="6" />
        <circle class="glint" cx="39" cy="37" r="2" />
        <circle class="glint" cx="65" cy="37" r="2" />
      </g>
      <path class="ink" d={mood === 'oops' ? 'M42 55q8-7 16 0' : 'M43 51q7 6 14 0'} />
    {/if}
    <circle class="cheek" cx="29" cy="50" r="4" />
    <circle class="cheek" cx="71" cy="50" r="4" />
  </g>
</svg>

<style>
  .mascot { overflow: visible; flex-shrink: 0; }
  .shadow { fill: var(--edge); }
  .shell { fill: #d6431f; }
  .face { fill: #fff0dd; }
  .trim { fill: none; stroke: #ffc532; stroke-width: 4; stroke-linecap: round; }
  .ink { fill: none; stroke: #241a17; stroke-width: 3.5; stroke-linecap: round; }
  .mouth, .eyes circle { fill: #241a17; }
  .eyes .glint { fill: #fff; }
  .cheek { fill: #f59a86; opacity: 0.8; }

  .body { transform-origin: 50px 98px; }
  .idle .body { animation: rock 3.2s ease-in-out infinite; }
  .happy .body { animation: hop 0.6s ease-out 2; }
  .oops .body { animation: tumble 0.7s ease-out; }
  .eyes { transform-origin: 50px 39px; animation: blink 4.5s infinite; }

  @keyframes rock { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }
  @keyframes hop { 40% { transform: translateY(-14px) scale(0.96, 1.05); } 80% { transform: scale(1.06, 0.94); } }
  @keyframes tumble { 25% { transform: rotate(-22deg); } 55% { transform: rotate(14deg); } 80% { transform: rotate(-6deg); } }
  @keyframes blink { 0%, 94%, 100% { transform: scaleY(1); } 97% { transform: scaleY(0.1); } }
</style>
