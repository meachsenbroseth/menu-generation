<!-- views/ForgotPasswordView.vue -->
<template>
  <AuthLayout>
    <div class="flex flex-col gap-2">
      <h1 class="text-2xl font-semibold tracking-tight">Reset your password</h1>
      <p class="text-sm text-muted-foreground">
        Enter your email and we'll send you a reset link.
      </p>
    </div>

    <template v-if="!submitted">
      <form class="flex flex-col gap-4" @submit.prevent="handleSubmit">
        <div class="grid gap-1.5">
          <Label for="email">Email</Label>
          <Input
            id="email"
            v-model="email"
            type="email"
            placeholder="you@example.com"
            autocomplete="email"
            required
          />
        </div>

        <Button type="submit" class="w-full" :disabled="loading">
          <Loader2 v-if="loading" class="mr-1 size-4 animate-spin" />
          Send reset link
        </Button>
      </form>
    </template>

    <!-- Generic success state — never reveals whether email exists -->
    <template v-else>
      <div class="flex flex-col items-center gap-3 rounded-lg border border-border bg-muted/40 px-6 py-8 text-center">
        <MailCheck class="size-10 text-sidebar-primary" />
        <p class="font-medium">Check your inbox</p>
        <p class="text-sm text-muted-foreground">
          If that email is registered, you'll receive a password reset link shortly.
        </p>
      </div>
    </template>

    <p class="text-center text-sm text-muted-foreground">
      Remembered it?
      <router-link to="/login" class="font-medium text-sidebar-primary hover:underline">Back to login</router-link>
    </p>
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import AuthLayout from '@/layouts/AuthLayout.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, MailCheck } from '@lucide/vue'
import { forgotPassword } from '@/api/auth'

const email = ref('')
const loading = ref(false)
const submitted = ref(false)

async function handleSubmit() {
  loading.value = true
  try {
    await forgotPassword(email.value)
    // Always show success — don't reveal whether email exists
    submitted.value = true
  } catch {
    toast.error('Something went wrong. Please try again.')
  } finally {
    loading.value = false
  }
}
</script>
