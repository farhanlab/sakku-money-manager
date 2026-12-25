<script lang="ts">
  import type { IconName } from '../../constants/icons';

  let {
    name,
    size = 24,
    strokeWidth = 2.5,
    class: klass = '',
  }: {
    name: IconName;
    size?: number;
    strokeWidth?: number;
    class?: string;
  } = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  class={klass}
  aria-hidden="true"
  focusable="false"
>
  {#if name === 'home'}
    <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" />
  {:else if name === 'plus'}
    <path d="M12 5v14M5 12h14" />
  {:else if name === 'wallet'}
    <rect x="2" y="6" width="20" height="14" rx="3" />
    <path d="M16 13h4" />
  {:else if name === 'settings'}
    <circle cx="12" cy="12" r="3" />
    <path
      d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
    />
  {:else if name === 'close'}
    <path d="M18 6L6 18M6 6l12 12" />
  {:else if name === 'search'}
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.35-4.35" />
  {:else if name === 'filter'}
    <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />
  {:else if name === 'backspace'}
    <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
    <path d="M18 9l-6 6M12 9l6 6" />
  {:else if name === 'warning'}
    <path d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
  {:else if name === 'info'}
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v4M12 16h.01" />
  {:else if name === 'chevron-right'}
    <path d="M9 18l6-6-6-6" />
  {:else if name === 'trash'}
    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
  {:else if name === 'check'}
    <path d="M4 12.5l5.2 5.2L20 6.5" />
  {:else if name === 'arrow-left'}
    <path d="M19 12H5M11 6l-6 6 6 6" />
  {:else if name === 'chevron-left'}
    <path d="M15 18l-6-6 6-6" />
  {:else if name === 'pie'}
    <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
    <path d="M22 12A10 10 0 0 0 12 2v10z" />
  {:else if name === 'more'}
    <circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none" />
  {:else if name === 'history'}
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l3 2" />
  {:else if name === 'grid'}
    <rect x="3" y="3" width="7" height="7" rx="1.5" fill="#FFFFFF" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" fill="#FFFFFF" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" fill="#FFFFFF" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" fill="#FFD93D" />
  {:else if name === 'target'}
    <circle cx="12" cy="12" r="9" fill="#FFFFFF" />
    <circle cx="12" cy="12" r="5" fill="#FFD93D" />
    <circle cx="12" cy="12" r="1.5" fill="#111111" stroke="none" />
  {:else if name === 'file-down'}
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="#FFFFFF" />
    <path d="M14 2v6h6" />
    <path d="M12 18v-6" />
    <path d="M9.5 15.5L12 18l2.5-2.5" />
  {:else if name === 'file-up'}
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="#FFFFFF" />
    <path d="M14 2v6h6" />
    <path d="M12 12v6" />
    <path d="M9.5 14.5L12 12l2.5 2.5" />
  {:else if name === 'table'}
    <rect x="3" y="4" width="18" height="16" rx="2" fill="#FFFFFF" />
    <path d="M3 10h18M9 4v16M15 10v10" />
  {:else if name === 'budget'}
    <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" fill="#FFFFFF" />
    <path d="M4.93 19.07a10 10 0 1 1 14.14 0" />
    <path d="M12 12l4-4" />
  {:else if name === 'repeat'}
    <path d="M17 2l4 4-4 4" />
    <path d="M3 11V9a4 4 0 0 1 4-4h14" />
    <path d="M7 22l-4-4 4-4" />
    <path d="M21 13v2a4 4 0 0 1-4 4H3" />
  {:else if name === 'sun'}
    <circle cx="12" cy="12" r="4" fill="#FFFFFF" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  {:else if name === 'moon'}
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" fill="#FFFFFF" />
  {:else if name === 'bell'}
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" fill="#FFFFFF" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  {:else if name === 'widget'}
    <rect x="3" y="4" width="18" height="8" rx="1.5" fill="#FFD93D" />
    <rect x="3" y="15" width="8" height="5" rx="1.5" fill="#FF6B6B" />
    <rect x="13" y="15" width="8" height="5" rx="1.5" fill="#FFFFFF" />
  {/if}
</svg>
