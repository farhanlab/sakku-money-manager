<script lang="ts">
  let {
    width = 56,
    class: klass = '',
  }: {
    width?: number;
    class?: string;
  } = $props();

  const height = $derived(Math.round((width * 44) / 56));
</script>

<!-- Stiker kacamata yang sama persis dengan drawSunglasses() widget Android (viewBox 56x44, miring 5°). -->
<svg
  width={width}
  height={height}
  viewBox="0 0 56 44"
  fill="none"
  class={klass}
  aria-hidden="true"
  focusable="false"
>
  <g transform="rotate(5 28 22)">
    <rect x="7" y="15" width="19" height="15" rx="4" fill="#111111" />
    <rect x="32" y="15" width="19" height="15" rx="4" fill="#111111" />
    <path d="M3 14h50" stroke="#111111" stroke-width="3.5" stroke-linecap="round" />
    <rect
      x="4"
      y="12"
      width="19"
      height="15"
      rx="4"
      fill="#6CB4FF"
      stroke="#111111"
      stroke-width="2.5"
    />
    <rect
      x="29"
      y="12"
      width="19"
      height="15"
      rx="4"
      fill="#6CB4FF"
      stroke="#111111"
      stroke-width="2.5"
    />
    <path d="M8 16l4 5M33 16l4 5" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" />
    <path d="M23 17h6" stroke="#111111" stroke-width="3" />
  </g>
</svg>
