<script>
  import Icon from '../lib/components/Icon.svelte';

  let { theme = 'auto', onToggle } = $props();

  const labels = {
    auto: 'System',
    light: 'Light',
    dark: 'Dark'
  };

  const iconNames = {
    auto: 'monitor',
    light: 'sun',
    dark: 'moon'
  };
</script>

<button 
  class="icon-btn theme-toggle" 
  onclick={onToggle}
  title={`Theme: ${labels[theme]} (click to change)`}
  aria-label={`Theme: ${labels[theme]}. Change theme`}
>
  <Icon name={iconNames[theme] || 'monitor'} size={19} />
</button>
