<!-- views/LoginView.vue -->
<template>
  <AuthLayout>
    <div class="flex flex-col gap-2">
      <h1 class="text-2xl font-semibold tracking-tight">Welcome back</h1>
      <p class="text-sm text-muted-foreground">Log in to manage your restaurant's menu and orders.</p>
    </div>

    <form class="flex flex-col gap-4" @submit.prevent="handleLogin">
      <div class="grid gap-1.5">
        <Label for="email">Email</Label>
        <Input id="email" v-model="form.email" type="email" placeholder="you@example.com" autocomplete="email" required />
      </div>

      <div class="grid gap-1.5">
        <div class="flex items-center justify-between">
          <Label for="password">Password</Label>
          <router-link to="/forgot-password" class="text-xs text-sidebar-primary hover:underline">
            Forgot password?
          </router-link>
        </div>
        <div class="relative">
          <Input
            id="password"
            v-model="form.password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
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
      </div>

      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>

      <Button type="submit" class="w-full" :disabled="loading">
        <Loader2 v-if="loading" class="mr-1 size-4 animate-spin" />
        Log in
      </Button>
    </form>

    <p class="text-center text-sm text-muted-foreground">
      Don't have an account?
      <router-link to="/register" class="font-medium text-sidebar-primary hover:underline">Create one</router-link>
    </p>
  </AuthLayout>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import AuthLayout from '@/layouts/AuthLayout.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Eye, EyeOff, Loader2 } from '@lucide/vue'

const router = useRouter()

const form = reactive({ email: '', password: '' })
const showPassword = ref(false)
const loading = ref(false)
const error = ref('')

async function handleLogin() {
  error.value = ''
  loading.value = true
  try {
    // TODO: call your Laravel auth endpoint, e.g. await api.post('/login', form)
    // On success, store the token/user in your Pinia auth store, then:
    await new Promise((resolve) => setTimeout(resolve, 700))
    router.push('/dashboard')
  } catch (err) {
    error.value = 'Invalid email or password.'
  } finally {
    loading.value = false
  }
}
</script>