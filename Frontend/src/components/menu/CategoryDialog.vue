<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'
import { Loader2, Trash2 } from '@lucide/vue'
import { createCategory, deleteCategory, updateCategory } from '@/api/menu'
import { ConfirmDialog } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Category } from '@/types/menu'

const props = defineProps<{
  open: boolean
  category: Category | null
  categories: Category[]
}>()

const emit = defineEmits<{
  'update:open': [open: boolean]
  saved: [category: Category]
  deleted: [categoryId: string]
}>()

const { t } = useI18n()
const form = reactive({ name: '', nameKm: '' })
const touched = ref(false)
const submitted = ref(false)
const isSaving = ref(false)
const isDeleting = ref(false)
const deleteConfirmOpen = ref(false)

const isEditing = computed(() => props.category !== null)
const itemCount = computed(() => props.category?.items?.length ?? 0)
const duplicateName = computed(() => {
  const normalizedName = form.name.trim().toLocaleLowerCase()
  if (!normalizedName) return false
  return props.categories.some(
    (category) =>
      category.id !== props.category?.id &&
      category.name.trim().toLocaleLowerCase() === normalizedName,
  )
})
const nameError = computed(() => {
  if (!form.name.trim()) return t('menu.categoryNameRequired')
  if (duplicateName.value) return t('menu.categoryNameDuplicate')
  return ''
})
const showNameError = computed(() => touched.value || submitted.value)

watch(
  () => [props.open, props.category?.id] as const,
  ([open]) => {
    if (!open) return
    form.name = props.category?.name ?? ''
    form.nameKm = props.category?.nameKm ?? ''
    touched.value = false
    submitted.value = false
    deleteConfirmOpen.value = false
  },
)

function updateOpen(open: boolean) {
  if (isSaving.value || isDeleting.value) return
  emit('update:open', open)
}

async function saveCategory() {
  submitted.value = true
  touched.value = true
  if (nameError.value || isSaving.value) return

  isSaving.value = true
  try {
    const payload = {
      name: form.name.trim(),
      nameKm: form.nameKm.trim() || null,
    }
    const saved = props.category
      ? await updateCategory(props.category.id, payload)
      : await createCategory(payload)

    emit('saved', saved)
    toast.success(t(isEditing.value ? 'menu.categoryUpdated' : 'menu.categoryCreated'))
    emit('update:open', false)
  } catch (error: any) {
    toast.error(error?.response?.data?.message || t('menu.categorySaveFailed'))
  } finally {
    isSaving.value = false
  }
}

async function removeCategory() {
  if (!props.category || isDeleting.value) return

  isDeleting.value = true
  try {
    await deleteCategory(props.category.id)
    emit('deleted', props.category.id)
    toast.success(t('menu.categoryDeleted'))
    deleteConfirmOpen.value = false
    emit('update:open', false)
  } catch (error: any) {
    toast.error(error?.response?.data?.message || t('menu.categoryDeleteFailed'))
  } finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="updateOpen">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ $t(isEditing ? 'menu.editCategoryTitle' : 'menu.addCategoryTitle') }}</DialogTitle>
        <DialogDescription>
          {{ $t(isEditing ? 'menu.editCategoryDesc' : 'menu.addCategoryDesc') }}
        </DialogDescription>
      </DialogHeader>

      <form class="grid gap-4 py-2" @submit.prevent="saveCategory">
        <div class="grid gap-2">
          <Label for="category-name-en">{{ $t('menu.categoryNameLabel') }}</Label>
          <Input
            id="category-name-en"
            v-model="form.name"
            name="categoryName"
            autocomplete="off"
            :placeholder="$t('menu.categoryNamePlaceholder')"
            :disabled="isSaving || isDeleting"
            :aria-invalid="showNameError && !!nameError"
            @input="touched = true"
          />
          <p v-if="showNameError && nameError" class="text-xs text-destructive" role="alert">
            {{ nameError }}
          </p>
        </div>

        <div class="grid gap-2">
          <Label for="category-name-km">{{ $t('menu.categoryNameKmLabel') }}</Label>
          <Input
            id="category-name-km"
            v-model="form.nameKm"
            name="categoryNameKm"
            autocomplete="off"
            :placeholder="$t('menu.categoryNameKmPlaceholder')"
            :disabled="isSaving || isDeleting"
          />
        </div>

        <DialogFooter class="gap-2 sm:gap-0">
          <ConfirmDialog
            v-if="category"
            v-model:open="deleteConfirmOpen"
            :title="$t('menu.deleteCategoryTitle', { name: category.name })"
            :description="$t('menu.deleteCategoryConfirm', { count: itemCount })"
            :confirm-text="$t('common.delete')"
            :loading="isDeleting"
            variant="destructive"
            @confirm="removeCategory"
          >
            <template #trigger>
              <Button
                type="button"
                variant="destructive"
                class="mr-auto"
                :disabled="isSaving || isDeleting"
              >
                <Trash2 class="size-4" />
                {{ $t('common.delete') }}
              </Button>
            </template>
          </ConfirmDialog>
          <Button type="button" variant="outline" :disabled="isSaving || isDeleting" @click="updateOpen(false)">
            {{ $t('common.cancel') }}
          </Button>
          <Button type="submit" :disabled="isSaving || isDeleting || !form.name.trim() || duplicateName">
            <Loader2 v-if="isSaving" class="size-4 animate-spin" />
            {{ $t(isSaving ? 'menu.savingCategory' : isEditing ? 'menu.saveCategory' : 'menu.addCategory') }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
