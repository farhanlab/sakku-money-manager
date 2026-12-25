<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    label,
    value = $bindable(''),
    placeholder = '',
    type = 'text',
    inputmode,
    maxlength,
    prefix,
    icon,
    hint,
    disabled = false,
    id,
    name,
    oninput,
    onblur,
    onkeydown,
    class: klass = '',
  }: {
    label: string;
    value?: string;
    placeholder?: string;
    type?: 'text' | 'search' | 'date';
    inputmode?: 'text' | 'numeric' | 'decimal' | 'search';
    maxlength?: number;
    prefix?: string;
    icon?: Snippet;
    hint?: string;
    disabled?: boolean;
    id?: string;
    name?: string;
    oninput?: (event: Event) => void;
    onblur?: (event: FocusEvent) => void;
    onkeydown?: (event: KeyboardEvent) => void;
    class?: string;
  } = $props();

  const uid = $props.id();
  const inputId = $derived(id ?? `field-${uid}`);
  const hintId = $derived(hint ? `${inputId}-hint` : undefined);
</script>

<div class="flex flex-col gap-xs {klass}">
  <label for={inputId} class="font-body text-label-lg font-bold text-on-surface">{label}</label>
  <div class="nb-field">
    {#if icon}
      <span class="inline-flex shrink-0 text-on-surface" aria-hidden="true">{@render icon()}</span>
    {/if}
    {#if prefix}
      <span class="nb-field-prefix" aria-hidden="true">{prefix}</span>
    {/if}
    <input
      id={inputId}
      {name}
      {type}
      {inputmode}
      {maxlength}
      {disabled}
      {placeholder}
      autocomplete="off"
      bind:value
      aria-describedby={hintId}
      {oninput}
      {onblur}
      {onkeydown}
    />
  </div>
  {#if hint}
    <p id={hintId} class="font-body text-label-sm text-muted">{hint}</p>
  {/if}
</div>
