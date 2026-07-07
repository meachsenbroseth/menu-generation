<!-- views/AccountView.vue -->
<template>
  <div class="flex flex-col gap-6 p-4 md:p-8">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">Account</h1>
      <p class="text-sm text-muted-foreground">Manage your profile, security, and account settings.</p>
    </div>

    <div class="grid gap-8 lg:grid-cols-[220px_1fr]">
      <!-- Settings nav -->
      <nav class="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          class="flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors"
          :class="activeTab === tab.id
            ? 'bg-sidebar-primary/10 text-sidebar-primary'
            : 'text-muted-foreground hover:bg-accent hover:text-foreground'"
          @click="activeTab = tab.id"
        >
          <component :is="tab.icon" class="size-4" />
          {{ tab.label }}
        </button>
      </nav>

      <!-- Content -->
      <div class="flex max-w-2xl flex-col gap-6">
        <!-- Profile -->
        <Card v-if="activeTab === 'profile'">
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Update your personal information and how others see you.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-6">
            <div class="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Avatar class="size-20 shrink-0 rounded-lg">
                <AvatarImage :src="form.avatar" :alt="form.name" />
                <AvatarFallback class="rounded-lg text-xl">{{ userInitials }}</AvatarFallback>
              </Avatar>
              <div class="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" @click="triggerAvatarUpload">
                  <Upload class="mr-1 size-3.5" /> Upload
                </Button>
                <Button
                  v-if="form.avatar"
                  variant="ghost"
                  size="sm"
                  class="text-destructive hover:text-destructive"
                  @click="removeAvatar"
                >
                  Remove
                </Button>
                <p class="w-full text-xs text-muted-foreground sm:w-auto">JPG, PNG. Max 2MB.</p>
              </div>
              <input ref="avatarInput" type="file" accept="image/*" class="hidden" @change="onAvatarSelected" />
            </div>

            <Separator />

            <div class="grid gap-4 sm:grid-cols-2">
              <div class="grid gap-1.5">
                <Label for="name">Full name</Label>
                <Input id="name" v-model="form.name" placeholder="e.g. Meach Senbroseth" class="w-full" />
              </div>
              <div class="grid gap-1.5">
                <Label for="email">Email</Label>
                <Input id="email" v-model="form.email" type="email" placeholder="you@example.com" class="w-full" />
              </div>
              <div class="grid gap-1.5">
                <Label for="phone">Phone</Label>
                <Input id="phone" v-model="form.phone" placeholder="+855 ..." class="w-full" />
              </div>
              <div class="grid gap-1.5">
                <Label for="restaurant">Restaurant name</Label>
                <Input id="restaurant" v-model="form.restaurantName" placeholder="e.g. Mekong Table" class="w-full" />
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-3">
              <Button :disabled="!isDirty || savingProfile" @click="saveProfile">
                <Loader2 v-if="savingProfile" class="mr-1 size-4 animate-spin" />
                Save changes
              </Button>
              <span v-if="profileSavedAt" class="text-xs text-muted-foreground">Saved {{ profileSavedAt }}</span>
            </div>
          </CardContent>
        </Card>

        <!-- Password -->
        <Card v-if="activeTab === 'security'">
          <CardHeader>
            <CardTitle>Password</CardTitle>
            <CardDescription>Change your password. You'll stay logged in on this device.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="grid gap-1.5 sm:col-span-2">
                <Label for="current-password">Current password</Label>
                <Input id="current-password" v-model="passwordForm.current" type="password" class="w-full" />
              </div>
              <div class="grid gap-1.5">
                <Label for="new-password">New password</Label>
                <Input id="new-password" v-model="passwordForm.next" type="password" class="w-full" />
              </div>
              <div class="grid gap-1.5">
                <Label for="confirm-password">Confirm new password</Label>
                <Input id="confirm-password" v-model="passwordForm.confirm" type="password" class="w-full" />
              </div>
            </div>
            <p v-if="passwordError" class="text-xs text-destructive">{{ passwordError }}</p>
            <div>
              <Button variant="outline" :disabled="!canSubmitPassword || savingPassword" @click="changePassword">
                <Loader2 v-if="savingPassword" class="mr-1 size-4 animate-spin" />
                Update password
              </Button>
            </div>
          </CardContent>
        </Card>

        <!-- Danger zone -->
        <Card v-if="activeTab === 'security'" class="border-destructive/50">
          <CardHeader>
            <CardTitle class="text-destructive">Danger zone</CardTitle>
            <CardDescription>Irreversible actions. Proceed with caution.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-sm font-medium">Delete account</p>
              <p class="text-xs text-muted-foreground">Permanently deletes your account, menus, and invoice history.</p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger as-child>
                <Button variant="destructive" class="w-full sm:w-auto">Delete account</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete your account and all associated data. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction class="bg-destructive text-destructive-foreground hover:bg-destructive/90" @click="deleteAccount">
                    Yes, delete my account
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Upload, Loader2, UserRound, ShieldCheck } from '@lucide/vue'

const router = useRouter()

const tabs = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'security', label: 'Security', icon: ShieldCheck },
] as const

const activeTab = ref<'profile' | 'security'>('profile')

// --- Profile form ---
// TODO: replace with values from your auth/user store once wired up
const initialUser = {
  name: 'Meach Senbroseth',
  email: 'seth@msbseth.site',
  phone: '',
  restaurantName: 'Mekong Table',
  avatar: '',
}

const form = reactive({ ...initialUser })
const avatarInput = ref<HTMLInputElement | null>(null)
const savingProfile = ref(false)
const profileSavedAt = ref('')

const isDirty = computed(() =>
  Object.keys(initialUser).some((key) => form[key as keyof typeof form] !== initialUser[key as keyof typeof initialUser])
)

const userInitials = computed(() =>
  form.name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
)

function triggerAvatarUpload() {
  avatarInput.value?.click()
}

function onAvatarSelected(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  form.avatar = URL.createObjectURL(file)
  // TODO: upload file to backend/storage, then set form.avatar to the returned URL
}

function removeAvatar() {
  form.avatar = ''
}

async function saveProfile() {
  savingProfile.value = true
  try {
    // TODO: call your API, e.g. await api.patch('/account', form)
    await new Promise((resolve) => setTimeout(resolve, 600))
    Object.assign(initialUser, { ...form })
    profileSavedAt.value = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  } finally {
    savingProfile.value = false
  }
}

// --- Password form ---
const passwordForm = reactive({ current: '', next: '', confirm: '' })
const savingPassword = ref(false)

const passwordError = computed(() => {
  if (!passwordForm.next && !passwordForm.confirm) return ''
  if (passwordForm.next.length > 0 && passwordForm.next.length < 8) return 'New password must be at least 8 characters.'
  if (passwordForm.confirm && passwordForm.next !== passwordForm.confirm) return 'Passwords do not match.'
  return ''
})

const canSubmitPassword = computed(() =>
  passwordForm.current.length > 0 &&
  passwordForm.next.length >= 8 &&
  passwordForm.next === passwordForm.confirm
)

async function changePassword() {
  if (!canSubmitPassword.value) return
  savingPassword.value = true
  try {
    // TODO: call your API, e.g. await api.post('/account/password', passwordForm)
    await new Promise((resolve) => setTimeout(resolve, 600))
    passwordForm.current = ''
    passwordForm.next = ''
    passwordForm.confirm = ''
  } finally {
    savingPassword.value = false
  }
}

// --- Danger zone ---
async function deleteAccount() {
  // TODO: call your API, e.g. await api.delete('/account'), then clear auth state
  router.push('/login')
}
</script>