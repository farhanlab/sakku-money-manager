<script lang="ts">
  import { toneBackground, normalizeTone } from '../../domain/tone';
  import CategoryGlyph from './CategoryGlyph.svelte';

  let {
    icon,
    color = 'primary',
    compact = false,
    class: klass = '',
  }: {
    icon: string;
    color?: string;
    /** true = glyph polos 18px tanpa tile, untuk di dalam chip. */
    compact?: boolean;
    class?: string;
  } = $props();

  const tileClass = $derived(
    `w-10 h-10 rounded-sticker border-2 border-outline flex items-center justify-center shrink-0 ${toneBackground[normalizeTone(color)]} ${klass}`,
  );
</script>

{#if compact}
  <span class="inline-flex shrink-0" aria-hidden="true">
    <CategoryGlyph {icon} size={18} />
  </span>
{:else}
  <div class={tileClass} aria-hidden="true">
    <CategoryGlyph {icon} size={24} />
  </div>
{/if}
