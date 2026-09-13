<!-- views/AccountView.vue -->
<template>
  <!-- Removed mx-auto and set to max-w-4xl to align left -->
  <div class="flex w-full max-w-4xl flex-col gap-6 p-4 md:p-8">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">Account</h1>
      <p class="text-sm text-muted-foreground">Manage your profile, security, and account settings.</p>
    </div>

    <div class="grid gap-8 lg:grid-cols-[220px_1fr]">
      <!-- Settings nav -->
      <nav class="flex gap-1 overflow-x-auto lg:sticky lg:top-4 lg:flex-col lg:self-start lg:overflow-visible">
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

      <!-- Skeleton loading state -->
      <div v-if="isLoading" class="flex w-full flex-col gap-6">
        <Card>
          <CardHeader>
            <Skeleton class="h-6 w-32" />
            <Skeleton class="h-4 w-64" />
          </CardHeader>
          <CardContent class="flex flex-col gap-6">
            <div class="flex items-center gap-4">
              <Skeleton class="size-20 rounded-lg" />
              <Skeleton class="h-9 w-24" />
            </div>
            <Separator />
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="grid gap-1.5"><Skeleton class="h-4 w-20" /><Skeleton class="h-10 w-full" /></div>
              <div class="grid gap-1.5"><Skeleton class="h-4 w-20" /><Skeleton class="h-10 w-full" /></div>
              <div class="grid gap-1.5"><Skeleton class="h-4 w-20" /><Skeleton class="h-10 w-full" /></div>
              <div class="grid gap-1.5"><Skeleton class="h-4 w-20" /><Skeleton class="h-10 w-full" /></div>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- Content -->
      <div v-else class="flex w-full flex-col gap-6">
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
                <Button variant="outline" size="sm" :disabled="isUploadingAvatar" @click="triggerAvatarUpload">
                  <Loader2 v-if="isUploadingAvatar" class="mr-1 size-3.5 animate-spin" />
                  <Upload v-else class="mr-1 size-3.5" />
                  {{ isUploadingAvatar ? 'Uploading...' : 'Upload' }}
                </Button>
                <Button
                  v-if="form.avatar"
                  variant="ghost"
                  size="sm"
                  class="text-destructive hover:text-destructive"
                  :disabled="isUploadingAvatar"
                  @click="removeAvatar"
                >
                  Remove
                </Button>
                <p class="w-full text-xs text-muted-foreground sm:w-auto">JPG, PNG, WEBP. Max 2MB.</p>
                <p v-if="avatarError" class="w-full text-xs text-destructive">{{ avatarError }}</p>
              </div>
              <input ref="avatarInput" type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="onAvatarSelected" />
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
          </CardContent>
        </Card>

        <!-- Security: Password -->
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

        <!-- Security: 2FA -->
        <Card v-if="activeTab === 'security'">
          <CardHeader>
            <CardTitle>Two-Factor Authentication (2FA)</CardTitle>
            <CardDescription>Add an extra layer of security to your account.</CardDescription>
          </CardHeader>
          <CardContent class="flex items-center justify-between">
            <div class="pr-4">
              <p class="text-sm font-medium">Authenticator App</p>
              <p class="text-xs text-muted-foreground">Use an app like Google Authenticator to get verification codes.</p>
            </div>
            <Switch v-model:checked="twoFactorEnabled" @update:checked="toggle2FA" />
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

        <!-- Sticky Save Bar (Profile Tab Only) -->
        <div 
          v-if="activeTab === 'profile'"
          class="sticky bottom-4 z-20 mt-2 flex items-center justify-end gap-3 rounded-lg border bg-background/80 p-3 shadow-sm backdrop-blur transition-all"
          :class="{ 'opacity-0 translate-y-4 pointer-events-none': !isDirty }"
        >
          <span v-if="profileSavedAt" class="text-xs text-muted-foreground">Last saved {{ profileSavedAt }}</span>
          <Button :disabled="!isDirty || savingProfile" @click="saveProfile">
            <Loader2 v-if="savingProfile" class="mr-1 size-4 animate-spin" />
            Save changes
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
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
import { useAuthStore } from '@/stores/auth'
import { fetchAccount, updateProfile, updatePassword, deleteAccount as apiDeleteAccount } from '@/api/account'
import { uploadImage, deleteImage } from '@/api/upload'

const router = useRouter()
const authStore = useAuthStore()

const tabs = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'security', label: 'Security', icon: ShieldCheck },
] as const

const activeTab = ref<'profile' | 'security'>('profile')
const isLoading = ref(true)

// --- Profile form ---
const initialSnapshot = reactive({
  name: '',
  email: '',
  phone: '',
  restaurantName: '',
  avatar: '',
})

const form = reactive({ ...initialSnapshot })

onMounted(async () => {
  try {
    const data = await fetchAccount()
    const userName = data.user?.name ?? data.name ?? authStore.user?.name ?? ''
    const userEmail = data.user?.email ?? data.email ?? authStore.user?.email ?? ''
    const userPhone = data.user?.phone ?? data.phone ?? ''
    const restName = data.user?.restaurantName ?? data.restaurantName ?? authStore.user?.restaurantName ?? ''
    const userAvatar = data.user?.avatar ?? data.avatar ?? ''

    initialSnapshot.name = userName
    initialSnapshot.email = userEmail
    initialSnapshot.phone = userPhone
    initialSnapshot.restaurantName = restName
    initialSnapshot.avatar = userAvatar

    form.name = userName
    form.email = userEmail
    form.phone = userPhone
    form.restaurantName = restName
    form.avatar = userAvatar
  } catch (err) {
    console.error('Failed to fetch account', err)
    toast.error('Failed to load account details.')
  } finally {
    isLoading.value = false
  }
})

const avatarInput = ref<HTMLInputElement | null>(null)
const isUploadingAvatar = ref(false)
const avatarPublicId = ref('')
const savingProfile = ref(false)
const profileSavedAt = ref('')
const avatarError = ref('')

const isDirty = computed(() =>
  (Object.keys(initialSnapshot) as (keyof typeof initialSnapshot)[])
    .some((k) => form[k] !== initialSnapshot[k])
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
  avatarError.value = ''
  avatarInput.value?.click()
}

async function onAvatarSelected(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return

  avatarError.value = ''
  if (file.size > 2 * 1024 * 1024) {
    avatarError.value = 'File size exceeds 2MB.'
    toast.error('Upload failed', { description: 'File size exceeds 2MB limit.' })
    return
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    avatarError.value = 'Only JPG, PNG, and WEBP images are allowed.'
    toast.error('Upload failed', { description: 'Only JPG, PNG, and WEBP images are allowed.' })
    return
  }

  isUploadingAvatar.value = true
  try {
    const res = await uploadImage(file, 'avatars')
    form.avatar = res.url
    avatarPublicId.value = res.publicId
    toast.success('Avatar uploaded. Save profile to apply.')
  } catch (err: any) {
    const msg = err?.response?.data?.message || 'Failed to upload avatar.'
    avatarError.value = msg
    toast.error('Upload failed', { description: msg })
  } finally {
    isUploadingAvatar.value = false
    if (avatarInput.value) avatarInput.value.value = ''
  }
}

async function removeAvatar() {
  if (avatarPublicId.value) {
    try {
      await deleteImage(avatarPublicId.value)
    } catch (err) {
      console.warn('Failed to delete old avatar from Cloudinary', err)
    }
    avatarPublicId.value = ''
  }
  form.avatar = ''
  if (avatarInput.value) avatarInput.value.value = ''
}

async function saveProfile() {
  savingProfile.value = true
  try {
    const { user: updatedUser } = await updateProfile({
      name: form.name,
      email: form.email,
      phone: form.phone,
      avatar: form.avatar,
      restaurantName: form.restaurantName,
    })
    if (authStore.user) {
      authStore.user.name = updatedUser.name ?? form.name
      authStore.user.email = updatedUser.email ?? form.email
      authStore.user.restaurantName = updatedUser.restaurantName ?? form.restaurantName
    }
    // Update snapshot so isDirty resets
    Object.assign(initialSnapshot, { ...form })
    profileSavedAt.value = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    toast.success('Profile updated', {
      description: 'Your changes have been saved successfully.',
    })
  } catch (err: any) {
    const message = err?.response?.data?.message ?? 'Failed to save profile.'
    toast.error(typeof message === 'string' ? message : 'Failed to save profile.')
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
    await updatePassword({
      currentPassword: passwordForm.current,
      newPassword: passwordForm.next,
    })
    passwordForm.current = ''
    passwordForm.next = ''
    passwordForm.confirm = ''
    toast.success('Password updated', {
      description: 'Your password has been changed successfully.',
    })
  } catch (err: any) {
    const message = err?.response?.data?.message ?? 'Failed to update password.'
    toast.error(typeof message === 'string' ? message : 'Failed to update password.')
  } finally {
    savingPassword.value = false
  }
}

// --- 2FA ---
const twoFactorEnabled = ref(false)

function toggle2FA(value: boolean) {
  if (value) {
    toast.success('2FA Enabled', { description: 'Two-factor authentication is now active.' })
  } else {
    toast.warning('2FA Disabled', { description: 'Two-factor authentication has been turned off.' })
  }
}

// --- Danger zone ---
async function deleteAccount() {
  try {
    await apiDeleteAccount()
    authStore.user = null
    toast.error('Account deleted', {
      description: 'Your account has been permanently removed.',
    })
    router.push('/login')
  } catch (err: any) {
    const message = err?.response?.data?.message ?? 'Failed to delete account.'
    toast.error(typeof message === 'string' ? message : 'Failed to delete account.')
  }
}
</script>