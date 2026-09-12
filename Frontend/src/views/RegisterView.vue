<!-- views/RegisterView.vue -->
<template>
  <AuthLayout>
    <div class="flex flex-col gap-2">
      <h1 class="text-2xl font-semibold tracking-tight">Create your account</h1>
      <p class="text-sm text-muted-foreground">Set up your restaurant on MenuGen Pro in a minute.</p>
    </div>

    <form class="flex flex-col gap-4" @submit.prevent="handleRegister">
      <div class="grid gap-1.5">
        <Label for="restaurant-name">Restaurant name</Label>
        <Input
          id="restaurant-name"
          v-model="form.restaurantName"
          placeholder="e.g. Mekong Table"
          autocomplete="organization"
          required
        />
      </div>

      <div class="grid gap-1.5">
        <Label for="name">Your name</Label>
        <Input id="name" v-model="form.name" placeholder="e.g. Meach Senbroseth" autocomplete="name" required />
      </div>

      <div class="grid gap-1.5">
        <Label for="email">Email</Label>
        <Input id="email" v-model="form.email" type="email" placeholder="you@example.com" autocomplete="email" required />
      </div>

      <div class="grid gap-1.5">
        <Label for="password">Password</Label>
        <div class="relative">
          <Input
            id="password"
            v-model="form.password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="new-password"
            required
          />
          <button
            type="button"
            class="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            @click="showPassword = !showPassword"
          >
            <EyeOff v-if="showPassword" class="size-4" />
            <Eye v-else class="size-4" />
          </button>
        </div>
        <p class="text-xs text-muted-foreground">At least 8 characters.</p>
      </div>

      <div class="grid gap-1.5">
        <Label for="confirm-password">Confirm password</Label>
        <Input
          id="confirm-password"
          v-model="form.confirmPassword"
          :type="showPassword ? 'text' : 'password'"
          autocomplete="new-password"
          required
        />
      </div>

      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>

      <Button type="submit" class="w-full" :disabled="loading || !isValid">
        <Loader2 v-if="loading" class="mr-1 size-4 animate-spin" />
        Create account
      </Button>
    </form>

    <p class="text-center text-sm text-muted-foreground">
      Already have an account?
      <router-link to="/login" class="font-medium text-sidebar-primary hover:underline">Log in</router-link>
    </p>
  </AuthLayout>
</template>

<script setup lang="ts">
import { reactive, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import AuthLayout from '@/layouts/AuthLayout.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Eye, EyeOff, Loader2 } from '@lucide/vue'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const form = reactive({
  restaurantName: '',
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
})

const showPassword = ref(false)
const loading = ref(false)
const error = ref('')

const isValid = computed(
  () =>
    form.restaurantName.trim().length > 0 &&
    form.name.trim().length > 0 &&
    form.email.trim().length > 0 &&
    form.password.length >= 8 &&
    form.password === form.confirmPassword,
)

async function handleRegister() {
  error.value = ''

  if (form.password !== form.confirmPassword) {
    error.value = 'Passwords do not match.'
    return
  }
  if (form.password.length < 8) {
    error.value = 'Password must be at least 8 characters.'
    return
  }

  loading.value = true
  try {
    await authStore.register(form.email, form.password, form.name, form.restaurantName)
    router.push('/dashboard')
  } catch (err: unknown) {
    const msg =
      (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      ?? 'Something went wrong. Please try again.'
    error.value = msg
    toast.error(msg)
  } finally {
    loading.value = false
  }
}
</script>