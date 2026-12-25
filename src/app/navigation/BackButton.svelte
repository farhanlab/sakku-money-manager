<script lang="ts">
  import Icon from '../../components/ui/Icon.svelte';

  let {
    fallback = '#beranda',
    label = 'Kembali',
  }: {
    fallback?: string;
    label?: string;
  } = $props();

  function goBack(event: MouseEvent) {
    event.preventDefault();
    if (typeof window === 'undefined') return;
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.hash = fallback;
    }
  }
</script>

<a
  href={fallback}
  aria-label={label}
  onclick={goBack}
  class="w-12 h-12 shrink-0 inline-flex items-center justify-center bg-container text-on-surface border-3 border-outline rounded-card nb-shadow-sm nb-press-sm"
>
  <Icon name="arrow-left" size={22} />
</a>
