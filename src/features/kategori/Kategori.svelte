<script lang="ts">
  import CategorySheet from './components/CategorySheet.svelte';
  import SubpageLayout from '../../app/navigation/SubpageLayout.svelte';
  import CategorySticker from '../../components/stickers/CategorySticker.svelte';
  import Button from '../../components/ui/Button.svelte';
  import Icon from '../../components/ui/Icon.svelte';
  import type { Category, CategoryInput, CategoryKind } from '../../services/api';
  import { app } from '../../store/app-state.svelte';

  type SheetState =
    | { type: 'none' }
    | { type: 'add'; kind: CategoryKind }
    | { type: 'edit'; category: Category };

  let sheet = $state<SheetState>({ type: 'none' });

  const boot = $derived(app.bootstrap);

  const sections = $derived([
    {
      kind: 'Expense' as const,
      title: 'Pengeluaran',
      lower: 'pengeluaran',
      items: (boot?.categories ?? []).filter((c) => c.kind === 'Expense'),
    },
    {
      kind: 'Income' as const,
      title: 'Pemasukan',
      lower: 'pemasukan',
      items: (boot?.categories ?? []).filter((c) => c.kind === 'Income'),
    },
  ]);

  function closeSheet() {
    sheet = { type: 'none' };
  }

  async function saveCategory(input: CategoryInput) {
    if (sheet.type === 'edit') {
      await app.updateCategory(sheet.category.id, input);
    } else {
      await app.addCategory(input);
    }
  }

  async function deleteCategory(category: Category) {
    await app.deleteCategory(category.id);
  }
</script>

<SubpageLayout title="Kelola Kategori" backFallback="#lainnya" backLabel="Kembali">
  {#if boot}
    {#each sections as section (section.kind)}
      <section class="flex flex-col gap-md" aria-labelledby={`kategori-${section.kind}`}>
        <div class="flex items-center justify-between gap-md min-h-[48px]">
          <h2 id={`kategori-${section.kind}`} class="font-display text-title-md text-on-surface">
            {section.title}
          </h2>
          <Button
            variant="primary"
            size="sm"
            ariaLabel={`Tambah kategori ${section.lower}`}
            onclick={() => (sheet = { type: 'add', kind: section.kind })}
          >
            + Tambah
          </Button>
        </div>

        {#if section.items.length > 0}
          <div
            class="bg-container text-on-surface border-3 border-outline rounded-card nb-shadow overflow-hidden divide-y-2 divide-outline"
          >
            {#each section.items as category (category.id)}
              <button
                type="button"
                class="w-full min-h-[56px] px-lg py-md flex items-center justify-between gap-md text-left transition-colors hover:bg-surface active:bg-surface"
                onclick={() => (sheet = { type: 'edit', category })}
              >
                <span class="flex items-center gap-md min-w-0">
                  <CategorySticker icon={category.icon} color={category.color} />
                  <span class="font-display text-title-md text-on-surface truncate">
                    {category.name}
                  </span>
                </span>
                <Icon name="chevron-right" size={18} />
              </button>
            {/each}
          </div>
        {:else}
          <p
            class="font-body text-body-md text-muted bg-container border-2 border-dashed border-outline rounded-card px-md py-md text-center"
          >
            Belum ada kategori {section.lower}.
          </p>
        {/if}
      </section>
    {/each}
  {/if}
</SubpageLayout>

{#if sheet.type !== 'none'}
  <CategorySheet
    open={true}
    mode={sheet.type === 'edit' ? 'edit' : 'add'}
    category={sheet.type === 'edit' ? sheet.category : null}
    initialKind={sheet.type === 'add' ? sheet.kind : 'Expense'}
    onclose={closeSheet}
    onsave={saveCategory}
    ondelete={deleteCategory}
  />
{/if}
