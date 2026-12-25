<script lang="ts">
  let { icon, size = 24 }: { icon: string; size?: number } = $props();
</script>

{#if icon === 'food'}
  <!-- Makan: mangkok mi -->
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path
      d="M3.5 11.5h17c0 4.6-3.8 8.4-8.5 8.4s-8.5-3.8-8.5-8.4z"
      fill="#FFFFFF"
      stroke="#111111"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <path d="M7 11.5V6.5M11 11.5V5M15 11.5V6.2" stroke="#111111" stroke-width="2.2" stroke-linecap="round" />
  </svg>
{:else if icon === 'transport'}
  <!-- Transport: helm ojol -->
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path
      d="M4.5 14.5a7.5 7.5 0 0 1 15 0v2.5h-15v-2.5z"
      fill="#FFFFFF"
      stroke="#111111"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <path
      d="M12.5 11.5H19v3h-6.5z"
      fill="#FFD93D"
      stroke="#111111"
      stroke-width="2"
      stroke-linejoin="round"
    />
    <path d="M5.5 17c0 2 1.6 3 3.5 3h3" stroke="#111111" stroke-width="2.2" stroke-linecap="round" />
  </svg>
{:else if icon === 'drink'}
  <!-- Jajan: boba -->
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path
      d="M7 8h10l-1.2 12H8.2L7 8z"
      fill="#FFFFFF"
      stroke="#111111"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <path d="M6 8h12" stroke="#111111" stroke-width="2.2" stroke-linecap="round" />
    <path d="M12 8V4.5l3.5-1" stroke="#111111" stroke-width="2.2" stroke-linecap="round" />
    <circle cx="10" cy="16.8" r="1.2" fill="#111111" />
    <circle cx="14" cy="16.8" r="1.2" fill="#111111" />
  </svg>
{:else if icon === 'bill'}
  <!-- Tagihan: struk -->
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path
      d="M6 3.5h12v17l-3-2-3 2-3-2-3 2v-17z"
      fill="#FFFFFF"
      stroke="#111111"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <path d="M9 8h6M9 11.5h6M9 15h3.5" stroke="#111111" stroke-width="2.2" stroke-linecap="round" />
  </svg>
{:else if icon === 'shopping'}
  <!-- Belanja: tas belanja -->
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path
      d="M5.5 8h13l1 12h-15l1-12z"
      fill="#FFFFFF"
      stroke="#111111"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <path d="M9 8V6.5a3 3 0 0 1 6 0V8" stroke="#111111" stroke-width="2.2" stroke-linecap="round" />
  </svg>
{:else if icon === 'fun'}
  <!-- Hiburan: tiket nonton -->
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <rect
      x="3.5"
      y="6.5"
      width="17"
      height="11"
      rx="2.5"
      fill="#FFFFFF"
      stroke="#111111"
      stroke-width="2.2"
    />
    <path d="M14 6.5v11" stroke="#111111" stroke-width="2" stroke-dasharray="2 2.5" />
    <path
      d="M8 10.3l2.7 1.7L8 13.7v-3.4z"
      fill="#FFD93D"
      stroke="#111111"
      stroke-width="1.5"
      stroke-linejoin="round"
    />
  </svg>
{:else if icon === 'salary'}
  <!-- Gaji: amplop konfeti -->
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <rect
      x="3.5"
      y="6.5"
      width="17"
      height="13"
      rx="2.5"
      fill="#FFFFFF"
      stroke="#111111"
      stroke-width="2.2"
    />
    <path d="M4 8l8 5.5L20 8" stroke="#111111" stroke-width="2.2" stroke-linejoin="round" />
    <circle cx="7" cy="4" r="1.1" fill="#111111" />
    <circle cx="17" cy="4" r="1.1" fill="#111111" />
  </svg>
{:else if icon === 'allowance'}
  <!-- Uang saku: koin bertumpuk -->
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <ellipse cx="10" cy="16" rx="7.5" ry="3.4" fill="#FFD93D" stroke="#111111" stroke-width="2.2" />
    <path
      d="M2.5 16v-3.4C2.5 10.7 5.9 9 10 9s7.5 1.7 7.5 3.6V16"
      fill="#FFD93D"
      stroke="#111111"
      stroke-width="2.2"
    />
    <ellipse cx="10" cy="12.6" rx="7.5" ry="3.4" fill="#FFFFFF" stroke="#111111" stroke-width="2.2" />
    <circle cx="10" cy="12.6" r="1.4" fill="#111111" />
  </svg>
{:else if icon === 'freelance'}
  <!-- Freelance: laptop -->
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <rect
      x="5"
      y="5.5"
      width="14"
      height="10"
      rx="2"
      fill="#FFFFFF"
      stroke="#111111"
      stroke-width="2.2"
    />
    <path
      d="M2.5 18.5h19l-1.5-3H4l-1.5 3z"
      fill="#FFD93D"
      stroke="#111111"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <path
      d="M9.5 9l-2 1.7 2 1.7M14.5 9l2 1.7-2 1.7"
      stroke="#111111"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
{:else if icon === 'gift'}
  <!-- Hadiah: kado -->
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <rect
      x="4"
      y="9"
      width="16"
      height="11"
      rx="2"
      fill="#FFFFFF"
      stroke="#111111"
      stroke-width="2.2"
    />
    <rect
      x="3"
      y="6.5"
      width="18"
      height="4"
      rx="1.5"
      fill="#FFD93D"
      stroke="#111111"
      stroke-width="2.2"
    />
    <path d="M12 6.5V20" stroke="#111111" stroke-width="2.2" />
    <path
      d="M12 6.5c-2.8 0-4.5-1-4.5-2.3S9 2.8 10 4c.9.9 2 2.5 2 2.5zM12 6.5c2.8 0 4.5-1 4.5-2.3S15 2.8 14 4c-.9.9-2 2.5-2 2.5z"
      fill="#FF6B6B"
      stroke="#111111"
      stroke-width="1.8"
      stroke-linejoin="round"
    />
  </svg>
{:else if icon === 'transfer'}
  <!-- Transfer: dua panah bolak-balik -->
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path
      d="M5 9h12l-3-3M19 15H7l3 3"
      stroke="#111111"
      stroke-width="2.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
{:else}
  <!-- Lainnya: label -->
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path
      d="M4 4.5h7.2l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-5.6 5.6a1.5 1.5 0 0 1-2.1 0L4 12.2V4.5z"
      fill="#FFFFFF"
      stroke="#111111"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <circle cx="8.3" cy="8.8" r="1.5" fill="#111111" />
  </svg>
{/if}
