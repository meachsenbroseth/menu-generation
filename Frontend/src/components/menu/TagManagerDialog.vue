<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'
import { Check, Loader2, Pencil, Plus, Trash2 } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ConfirmDialog, TagBadge } from '@/components/shared'
import { createTag, deleteTag, updateTag } from '@/api/tags'
import type { Tag } from '@/types/menu'

const props = defineProps<{
  open: boolean
  tags: Tag[]
}>()

const emit = defineEmits<{
  'update:open': [open: boolean]
  changed: [tags: Tag[]]
}>()

const { t } = useI18n()

interface TagDraft {
  name: string
  nameKm: string
  color: string
}

interface EditableTag extends TagDraft {
  id: string
  itemCount: number
}

const drafts = reactive<Record<string, TagDraft>>({})
const savingId = ref<string | null>(null)
const deletingId = ref<string | null>(null)

const newTag = reactive<TagDraft>({ name: '', nameKm: '', color: '' })
const isCreating = ref(false)

const editableTags = computed<EditableTag[]>(() =>
  props.tags.map((tag) => ({
    id: tag.id,
    itemCount: tag.itemCount ?? 0,
    ...(drafts[tag.id] ?? {
      name: tag.name,
      nameKm: tag.nameKm ?? '',
      color: tag.color ?? '',
    }),
  })),
)

function resetDrafts() {
  for (const key of Object.keys(drafts)) {
    delete drafts[key]
  }
  for (const tag of props.tags) {
    drafts[tag.id] = {
      name: tag.name,
      nameKm: tag.nameKm ?? '',
      color: tag.color ?? '',
    }
  }
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      resetDrafts()
      newTag.name = ''
      newTag.nameKm = ''
      newTag.color = ''
    }
  },
)

watch(
  () => props.tags,
  () => {
    resetDrafts()
  },
  { deep: true, immediate: true },
)

function isDirty(tag: Tag) {
  const draft = drafts[tag.id]
  if (!draft) return false
  return (
    draft.name.trim() !== tag.name ||
    (draft.nameKm.trim() || '') !== (tag.nameKm ?? '') ||
    (draft.color || '') !== (tag.color ?? '')
  )
}

function tagError(id: string) {
  const draft = drafts[id]
  if (!draft) return ''
  if (!draft.name.trim()) return t('menu.tagNameRequired')
  const duplicate = props.tags.some(
    (tag) =>
      tag.id !== id && tag.name.trim().toLowerCase() === draft.name.trim().toLowerCase(),
  )
  if (duplicate) return t('menu.tagDuplicate')
  return ''
}

async function saveTag(tag: EditableTag) {
  const draft = drafts[tag.id]
  if (!draft || savingId.value) return
  if (tagError(tag.id)) return

  savingId.value = tag.id
  try {
    const updated = await updateTag(tag.id, {
      name: draft.name.trim(),
      nameKm: draft.nameKm.trim() || null,
      color: draft.color || null,
    })
    emit(
      'changed',
      props.tags.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
    )
    toast.success(t('menu.tagUpdated'))
  } catch (err: any) {
    toast.error(err?.response?.data?.message || t('common.somethingWentWrong'))
  } finally {
    savingId.value = null
  }
}

async function addTag() {
  const name = newTag.name.trim()
  if (!name || isCreating.value) return

  const duplicate = props.tags.some((tag) => tag.name.toLowerCase() === name.toLowerCase())
  if (duplicate) {
    toast.error(t('menu.tagDuplicate'))
    return
  }

  isCreating.value = true
  try {
    const created = await createTag({
      name,
      nameKm: newTag.nameKm.trim() || null,
      color: newTag.color || null,
    })
    emit('changed', [...props.tags, created])
    newTag.name = ''
    newTag.nameKm = ''
    newTag.color = ''
    toast.success(t('menu.tagCreated', { name: created.name }))
  } catch (err: any) {
    toast.error(err?.response?.data?.message || t('common.somethingWentWrong'))
  } finally {
    isCreating.value = false
  }
}

async function removeTag(tag: Tag) {
  if (deletingId.value) return
  deletingId.value = tag.id
  try {
    await deleteTag(tag.id)
    emit(
      'changed',
      props.tags.filter((item) => item.id !== tag.id),
    )
    toast.success(t('menu.tagDeleted', { name: tag.name }))
  } catch (err: any) {
    toast.error(err?.response?.data?.message || t('common.somethingWentWrong'))
  } finally {
    deletingId.value = null
  }
}

function setColor(id: string, event: Event) {
  const value = (event.target as HTMLInputElement).value
  drafts[id].color = value
}
</script>

<template>
  <Dialog :open="open" @update:open="(value: boolean) => emit('update:open', value)">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>{{ t('menu.manageTagsTitle') }}</DialogTitle>
        <DialogDescription>{{ t('menu.manageTagsDesc') }}</DialogDescription>
      </DialogHeader>

      <div class="max-h-[60vh] space-y-3 overflow-y-auto py-1 pr-1">
        <div
          v-for="tag in editableTags"
          :key="tag.id"
          class="space-y-2 rounded-lg border bg-card p-3"
        >
          <div class="flex items-start gap-2">
            <div class="min-w-0 flex-1 grid gap-2 sm:grid-cols-2">
              <div class="grid gap-1">
                <Label :for="`tag-name-${tag.id}`" class="text-xs">{{ t('menu.tagName') }}</Label>
                <Input
                  :id="`tag-name-${tag.id}`"
                  v-model="drafts[tag.id].name"
                  class="h-8"
                  :disabled="savingId === tag.id"
                />
              </div>
              <div class="grid gap-1">
                <Label :for="`tag-name-km-${tag.id}`" class="text-xs">{{ t('menu.tagNameKm') }}</Label>
                <Input
                  :id="`tag-name-km-${tag.id}`"
                  v-model="drafts[tag.id].nameKm"
                  class="h-8"
                  :disabled="savingId === tag.id"
                />
              </div>
            </div>

            <div class="flex shrink-0 items-end gap-1.5 pt-4">
              <input
                :id="`tag-color-${tag.id}`"
                type="color"
                :value="drafts[tag.id].color || '#0A400C'"
                class="h-8 w-10 cursor-pointer rounded border bg-background p-0.5"
                :title="t('menu.tagColor')"
                :disabled="savingId === tag.id"
                @input="setColor(tag.id, $event)"
              />
              <Button
                type="button"
                size="icon-sm"
                class="h-8"
                :disabled="!isDirty(tag) || !!tagError(tag.id) || savingId === tag.id"
                :title="t('common.saveChanges')"
                @click="saveTag(tag)"
              >
                <Loader2 v-if="savingId === tag.id" class="size-3.5 animate-spin" />
                <Check v-else class="size-4" />
              </Button>
              <ConfirmDialog
                :title="t('menu.deleteTagTitle', { name: tag.name })"
                :description="t('menu.deleteTagConfirm', { name: tag.name })"
                :confirm-text="t('common.delete')"
                :cancel-text="t('common.cancel')"
                variant="destructive"
                :loading="deletingId === tag.id"
                @confirm="removeTag(tag)"
              >
                <template #trigger>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    class="h-8 text-muted-foreground hover:text-destructive"
                    :title="t('common.delete')"
                  >
                    <Trash2 class="size-4" />
                  </Button>
                </template>
              </ConfirmDialog>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <TagBadge
              :tag="{
                id: tag.id,
                name: drafts[tag.id].name || tag.name,
                nameKm: drafts[tag.id].nameKm || null,
                color: drafts[tag.id].color || null,
              }"
            />
            <span class="text-xs text-muted-foreground">
              {{ t('menu.tagItemCount', { count: tag.itemCount }) }}
            </span>
          </div>

          <p v-if="tagError(tag.id)" class="text-xs text-destructive">{{ tagError(tag.id) }}</p>
        </div>

        <p v-if="editableTags.length === 0" class="py-6 text-center text-sm text-muted-foreground">
          {{ t('menu.noTagsYet') }}
        </p>

        <div class="space-y-2 rounded-lg border border-dashed p-3">
          <div class="flex items-center gap-1.5 text-sm font-medium">
            <Plus class="size-4" />
            {{ t('menu.addTag') }}
          </div>
          <div class="grid gap-2 sm:grid-cols-2">
            <div class="grid gap-1">
              <Label for="new-tag-name" class="text-xs">{{ t('menu.tagName') }}</Label>
              <Input
                id="new-tag-name"
                v-model="newTag.name"
                class="h-8"
                :placeholder="t('menu.tagNamePlaceholder')"
                :disabled="isCreating"
                @keydown.enter.prevent="addTag"
              />
            </div>
            <div class="grid gap-1">
              <Label for="new-tag-name-km" class="text-xs">{{ t('menu.tagNameKm') }}</Label>
              <Input
                id="new-tag-name-km"
                v-model="newTag.nameKm"
                class="h-8"
                :placeholder="t('menu.tagNameKmPlaceholder')"
                :disabled="isCreating"
                @keydown.enter.prevent="addTag"
              />
            </div>
          </div>
          <div class="flex items-center gap-2">
            <input
              id="new-tag-color"
              v-model="newTag.color"
              type="color"
              class="h-8 w-10 cursor-pointer rounded border bg-background p-0.5"
              :title="t('menu.tagColor')"
              :disabled="isCreating"
            />
            <span class="text-xs text-muted-foreground">{{ newTag.color || t('menu.neutralColor') }}</span>
            <Button
              type="button"
              size="sm"
              class="ml-auto h-8"
              :disabled="!newTag.name.trim() || isCreating"
              @click="addTag"
            >
              <Loader2 v-if="isCreating" class="size-3.5 animate-spin" />
              <Pencil v-else class="size-3.5" />
              {{ isCreating ? t('common.creating') : t('common.create') }}
            </Button>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          {{ t('common.close') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
