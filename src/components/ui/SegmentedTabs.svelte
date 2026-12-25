<script lang="ts">
  import { toneSurface, type Tone } from '../../utils/tone';

  interface TabItem {
    value: string;
    label: string;
    tone?: Tone;
  }

  let {
    tabs,
    value,
    ariaLabel,
    onchange,
  }: {
    tabs: TabItem[];
    value: string;
    ariaLabel: string;
    onchange: (value: string) => void;
  } = $props();

  let buttons: HTMLButtonElement[] = $state([]);
  const items = $derived(
    tabs.map((tab) => ({ ...tab, selected: tab.value === value })),
  );

  function handleKeydown(event: KeyboardEvent, index: number) {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;

    event.preventDefault();
    onchange(tabs[next].value);
    buttons[next]?.focus();
  }
</script>

<div
  role="tablist"
  aria-label={ariaLabel}
  class="grid gap-sm bg-container border-3 border-outline rounded-card p-xs"
  style="grid-template-columns: repeat({tabs.length}, minmax(0, 1fr))"
>
  {#each items as tab, index (tab.value)}
    <button
      bind:this={buttons[index]}
      type="button"
      role="tab"
      aria-selected={tab.selected}
      tabindex={tab.selected ? 0 : -1}
      onclick={() => onchange(tab.value)}
      onkeydown={(event) => handleKeydown(event, index)}
      class="min-h-[48px] rounded-sticker border-2 font-body font-bold text-label-lg transition-colors {tab.selected
        ? `${toneSurface[tab.tone ?? 'primary']} border-outline nb-shadow-sm`
        : 'border-transparent bg-transparent text-on-surface hover:bg-surface'}"
    >
      {tab.label}
    </button>
  {/each}
</div>
