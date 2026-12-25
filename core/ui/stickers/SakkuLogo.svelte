<script lang="ts">
  let { size = 48, class: klass = '' }: { size?: number; class?: string } = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 48 48"
  fill="none"
  class={klass}
  aria-hidden="true"
  focusable="false"
>
  <rect x="7" y="13" width="34" height="26" rx="6" fill="var(--nb-sticker-plate)" />
  <path
    d="M10 10V7a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v3"
    fill="#6BE585"
    stroke="#111111"
    stroke-width="2.5"
  />
  <rect
    x="4"
    y="10"
    width="34"
    height="26"
    rx="6"
    fill="#FFD93D"
    stroke="#111111"
    stroke-width="2.5"
  />
  <rect
    x="26"
    y="19"
    width="14"
    height="10"
    rx="3"
    fill="#FFFFFF"
    stroke="#111111"
    stroke-width="2.5"
  />
  <circle cx="32" cy="24" r="2" fill="#111111" />
</svg>
