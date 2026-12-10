<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'
import { Check, Loader2, Plus, Tag as TagIcon, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { TagBadge } from '@/components/shared'
import { createTag } from '@/api/tags'
import type { Tag } from '@/types/menu'

const props = withDefaults(
  defineProps<{
    tags: Tag[]
    modelValue?: string[]
    max?: number
    disabled?: boolean
  }>(),
  {
    modelValue: () => [],
    max: 10,
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [ids: string[]]
  created: [tag: Tag]
}>()

const { t, locale } = useI18n()

const PRESETS = ['Spicy', 'Vegetarian', 'Halal', 'Best Seller', 'New']

const open = ref(false)
const query = ref('')
const creating = ref(false)
const isSaving = ref(false)
const newNameKm = ref('')
const newColor = ref('')

const localTags = ref<Tag[]>([...props.tags])

watch(
  () => props.tags,
  (tags) => {
    localTags.value = [...tags]
  },
  { deep: true },
)

const selectedIds = computed(() => props.modelValue ?? [])
const selectedTags = computed(() =>
  selectedIds.value
    .map((id) => localTags.value.find((tag) => tag.id === id))
    .filter((tag): tag is Tag => Boolean(tag)),
)

const selectedCount = computed(() => selectedIds.value.length)
const isAtLimit = computed(() => selectedCount.value >= props.max)

const filteredTags = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return localTags.value
  return localTags.value.filter(
    (tag) =>
      tag.name.toLowerCase().includes(q) || (tag.nameKm ?? '').toLowerCase().includes(q),
  )
})

const trimmedQuery = computed(() => query.value.trim())

const exactMatch = computed(() =>
  localTags.value.find((tag) => tag.name.toLowerCase() === trimmedQuery.value.toLowerCase()),
)

const canCreate = computed(
  () =>
    trimmedQuery.value.length > 0 &&
    !exactMatch.value &&
    !isAtLimit.value &&
    !isSaving.value,
)

const presetTags = computed(() =>
  PRESETS.map((name) => {
    const existing = localTags.value.find(
      (tag) => tag.name.toLowerCase() === name.toLowerCase(),
    )
    return { name, tag: existing ?? null, selected: existing ? selectedIds.value.includes(existing.id) : false }
  }),
)

function displayName(tag: Tag) {
  if (locale.value.startsWith('km')) {
    return tag.nameKm?.trim() || tag.name
  }
  return tag.name
}

function toggleTag(tag: Tag) {
  if (props.disabled) return
  const current = [...selectedIds.value]
  const index = current.indexOf(tag.id)

  if (index !== -1) {
    current.splice(index, 1)
  } else {
    if (isAtLimit.value) {
      toast.error(t('menu.maxTagsReached', { max: props.max }))
      return
    }
    current.push(tag.id)
  }

  emit('update:modelValue', current)
}

function removeTag(id: string) {
  if (props.disabled) return
  emit(
    'update:modelValue',
    selectedIds.value.filter((tagId) => tagId !== id),
  )
}

function startCreate() {
  if (!trimmedQuery.value) return
  if (isAtLimit.value) {
    toast.error(t('menu.maxTagsReached', { max: props.max }))
    return
  }
  creating.value = true
  newNameKm.value = ''
  newColor.value = ''
}

async function saveTag(name?: string, nameKm?: string, color?: string) {
  const tagName = (name ?? trimmedQuery.value).trim()
  if (!tagName || isSaving.value) return

  const existing = localTags.value.find(
    (tag) => tag.name.toLowerCase() === tagName.toLowerCase(),
  )

  if (existing) {
    if (!selectedIds.value.includes(existing.id)) {
      toggleTag(existing)
    }
    query.value = ''
    creating.value = false
    return
  }

  if (isAtLimit.value) {
    toast.error(t('menu.maxTagsReached', { max: props.max }))
    return
  }

  isSaving.value = true
  try {
    const created = await createTag({
      name: tagName,
      nameKm: nameKm?.trim() || null,
      color: color || null,
    })

    localTags.value = [...localTags.value, created]
    emit('created', created)

    if (!selectedIds.value.includes(created.id)) {
      emit('update:modelValue', [...selectedIds.value, created.id])
    }

    toast.success(t('menu.tagCreated', { name: created.name }))
    query.value = ''
    newNameKm.value = ''
    newColor.value = ''
    creating.value = false
  } catch (err: any) {
    const status = err?.response?.status
    const message = err?.response?.data?.message || t('common.somethingWentWrong')

    if (status === 409) {
      const duplicate = localTags.value.find(
        (tag) => tag.name.toLowerCase() === tagName.toLowerCase(),
      )
      if (duplicate) {
        toggleTag(duplicate)
      } else {
        toast.error(message)
      }
      query.value = ''
      creating.value = false
    } else {
      toast.error(message)
    }
  } finally {
    isSaving.value = false
  }
}

function handleCreateOrFirst() {
  if (creating.value) {
    saveTag()
    return
  }

  if (exactMatch.value) {
    toggleTag(exactMatch.value)
    query.value = ''
    return
  }

  if (canCreate.value) {
    startCreate()
    return
  }

  const first = filteredTags.value[0]
  if (first && !selectedIds.value.includes(first.id)) {
    toggleTag(first)
    query.value = ''
  }
}

function cancelCreate() {
  creating.value = false
  newNameKm.value = ''
  newColor.value = ''
}

function handleOpenChange(value: boolean) {
  open.value = value
  if (!value) {
    query.value = ''
    creating.value = false
  }
}
</script>

<template>
  <div class="space-y-2">
    <div class="flex flex-wrap items-center gap-1.5">
      <span
        v-for="tag in selectedTags"
        :key="tag.id"
        class="group relative inline-flex"
      >
        <TagBadge :tag="tag" size="md" class="pr-5" />
        <button
          type="button"
          class="absolute top-1/2 right-1 -translate-y-1/2 rounded-full text-current/70 transition-colors hover:text-current disabled:opacity-50"
          :disabled="disabled"
          :aria-label="t('common.remove')"
          @click.stop="removeTag(tag.id)"
        >
          <X class="size-3" />
        </button>
      </span>

      <Popover :open="open" @update:open="handleOpenChange">
        <PopoverTrigger as-child>
          <Button type="button" variant="outline" size="sm" class="h-8 gap-1.5" :disabled="disabled">
            <TagIcon class="size-3.5" />
            {{ selectedCount > 0 ? t('menu.addTag') : t('menu.selectTags') }}
            <span class="text-xs text-muted-foreground">{{ selectedCount }}/{{ max }}</span>
          </Button>
        </PopoverTrigger>

        <PopoverContent class="w-80 p-0" align="start">
          <div class="space-y-3 p-3">
            <Input
              v-model="query"
              :placeholder="t('menu.tagSearchPlaceholder')"
              class="h-9"
              autofocus
              @keydown.enter.prevent="handleCreateOrFirst"
              @keydown.esc="handleOpenChange(false)"
            />

            <div class="max-h-56 space-y-1 overflow-y-auto">
              <button
                v-for="tag in filteredTags"
                :key="tag.id"
                type="button"
                class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent"
                @click="toggleTag(tag)"
              >
                <span
                  class="flex size-4 shrink-0 items-center justify-center rounded border"
                  :class="
                    selectedIds.includes(tag.id)
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-muted-foreground/40'
                  "
                >
                  <Check v-if="selectedIds.includes(tag.id)" class="size-3" />
                </span>
                <span
                  class="size-2.5 shrink-0 rounded-full border border-black/10"
                  :style="{ backgroundColor: tag.color || 'var(--color-muted-foreground)' }"
                />
                <span class="min-w-0 flex-1">
                  <span class="block truncate font-medium">{{ displayName(tag) }}</span>
                  <span v-if="tag.nameKm && displayName(tag) !== tag.nameKm" class="block truncate text-xs text-muted-foreground">
                    {{ tag.name }}
                  </span>
                </span>
              </button>

              <p v-if="filteredTags.length === 0" class="px-2 py-3 text-center text-xs text-muted-foreground">
                {{ t('menu.noMatchingTags') }}
              </p>
            </div>

            <div v-if="creating" class="space-y-2 rounded-md border bg-muted/40 p-2.5">
              <p class="text-xs font-medium">
                {{ t('menu.createTag', { name: trimmedQuery }) }}
              </p>
              <div class="grid gap-1.5">
                <Label for="tag-km-name" class="text-xs">{{ t('menu.tagNameKm') }}</Label>
                <Input
                  id="tag-km-name"
                  v-model="newNameKm"
                  class="h-8 text-sm"
                  :placeholder="t('menu.tagNameKmPlaceholder')"
                  :disabled="isSaving"
                />
              </div>
              <div class="flex items-center gap-2">
                <Label for="tag-color" class="text-xs">{{ t('menu.tagColor') }}</Label>
                <input
                  id="tag-color"
                  v-model="newColor"
                  type="color"
                  class="h-7 w-10 cursor-pointer rounded border bg-background p-0.5"
                  :disabled="isSaving"
                />
                <span v-if="newColor" class="text-xs text-muted-foreground">{{ newColor }}</span>
              </div>
              <div class="flex justify-end gap-1.5">
                <Button type="button" size="sm" variant="ghost" class="h-7" :disabled="isSaving" @click="cancelCreate">
                  {{ t('common.cancel') }}
                </Button>
                <Button type="button" size="sm" class="h-7" :disabled="isSaving" @click="saveTag()">
                  <Loader2 v-if="isSaving" class="size-3.5 animate-spin" />
                  {{ isSaving ? t('common.saving') : t('common.create') }}
                </Button>
              </div>
            </div>

            <button
              v-else-if="canCreate"
              type="button"
              class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm font-medium text-primary transition-colors hover:bg-accent"
              @click="startCreate"
            >
              <Plus class="size-4" />
              {{ t('menu.createTag', { name: trimmedQuery }) }}
            </button>

            <p v-else-if="isAtLimit" class="text-xs text-muted-foreground">
              {{ t('menu.maxTagsReached', { max }) }}
            </p>

            <div v-if="!query.trim()" class="space-y-1.5 border-t pt-2.5">
              <p class="text-xs font-medium text-muted-foreground">{{ t('menu.presetTags') }}</p>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="preset in presetTags"
                  :key="preset.name"
                  type="button"
                  class="rounded-full border px-2 py-0.5 text-xs transition-colors hover:bg-accent"
                  :class="preset.selected ? 'border-primary bg-primary/10 text-primary' : ''"
                  :disabled="isSaving || (!preset.tag && isAtLimit)"
                  @click="preset.tag ? toggleTag(preset.tag) : saveTag(preset.name)"
                >
                  {{ preset.tag ? displayName(preset.tag) : preset.name }}
                </button>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>

    <p class="text-xs text-muted-foreground">{{ t('menu.tagsHint', { max }) }}</p>
  </div>
</template>
