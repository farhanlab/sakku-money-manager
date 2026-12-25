<script lang="ts">
  let { icon, class: klass = '' }: { icon: string; class?: string } = $props();
</script>

{#if icon === 'cash'}
  <!-- Cash: uang kertas melet dengan wajah datar -->
  <svg
    width="32"
    height="32"
    viewBox="0 0 32 32"
    fill="none"
    class={klass}
    aria-hidden="true"
    focusable="false"
  >
    <rect x="6" y="7" width="24" height="16" rx="3.5" fill="var(--nb-sticker-plate)" />
    <rect
      x="3"
      y="5"
      width="24"
      height="16"
      rx="3.5"
      fill="#6BE585"
      stroke="#111111"
      stroke-width="2.5"
    />
    <circle cx="9.5" cy="10.5" r="1.6" fill="#111111" />
    <circle cx="20.5" cy="10.5" r="1.6" fill="#111111" />
    <path d="M10.5 16.5h9" stroke="#111111" stroke-width="2.2" stroke-linecap="round" />
    <path
      d="M13.5 16.5v4a2 2 0 0 0 4 0v-4"
      fill="#FFD93D"
      stroke="#111111"
      stroke-width="1.8"
    />
  </svg>
{:else if icon === 'bank'}
  <!-- Bank: gedung bermata -->
  <svg
    width="32"
    height="32"
    viewBox="0 0 32 32"
    fill="none"
    class={klass}
    aria-hidden="true"
    focusable="false"
  >
    <rect x="7" y="10" width="22" height="18" rx="2" fill="var(--nb-sticker-plate)" />
    <path
      d="M4 12L16 5l12 7H4z"
      fill="#6CB4FF"
      stroke="#111111"
      stroke-width="2.5"
      stroke-linejoin="round"
    />
    <rect
      x="6.5"
      y="12"
      width="19"
      height="14"
      fill="#FFFFFF"
      stroke="#111111"
      stroke-width="2.5"
    />
    <circle cx="11.5" cy="18" r="1.8" fill="#111111" />
    <circle cx="20.5" cy="18" r="1.8" fill="#111111" />
    <path d="M14 23h4" stroke="#111111" stroke-width="2" stroke-linecap="round" />
  </svg>
{:else if icon === 'ewallet'}
  <!-- E-wallet: HP berpetir -->
  <svg
    width="32"
    height="32"
    viewBox="0 0 32 32"
    fill="none"
    class={klass}
    aria-hidden="true"
    focusable="false"
  >
    <rect x="7" y="5" width="20" height="24" rx="4" fill="var(--nb-sticker-plate)" />
    <rect
      x="5"
      y="3"
      width="20"
      height="24"
      rx="4"
      fill="#B892FF"
      stroke="#111111"
      stroke-width="2.5"
    />
    <path
      d="M15.5 7l-4.2 8.2h4.2l-1 6.2 5.7-8.4h-4.2l.5-6z"
      fill="#FFD93D"
      stroke="#111111"
      stroke-width="1.6"
      stroke-linejoin="round"
    />
  </svg>
{:else}
  <!-- Dompet Sakku: dipakai untuk nama dompet lain -->
  <svg
    width="32"
    height="32"
    viewBox="0 0 32 32"
    fill="none"
    class={klass}
    aria-hidden="true"
    focusable="false"
  >
    <rect x="6" y="10" width="24" height="19" rx="4.5" fill="var(--nb-sticker-plate)" />
    <path
      d="M9 10V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3"
      fill="#6BE585"
      stroke="#111111"
      stroke-width="2.5"
    />
    <rect
      x="4"
      y="8"
      width="24"
      height="19"
      rx="4.5"
      fill="#FFD93D"
      stroke="#111111"
      stroke-width="2.5"
    />
    <rect
      x="18"
      y="14"
      width="10"
      height="7"
      rx="2.5"
      fill="#FFFFFF"
      stroke="#111111"
      stroke-width="2.2"
    />
    <circle cx="23" cy="17.5" r="1.5" fill="#111111" />
  </svg>
{/if}
