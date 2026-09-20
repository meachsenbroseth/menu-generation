import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authApi from '@/api/auth'
import type { User } from '@/types/auth'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const isLoading = ref(false)
  const _fetchedOnce = ref(false)

  const isAuthenticated = computed(() => user.value !== null)

  // ─── fetchMe ───────────────────────────────────────────────────────────────
  // Called once on app boot during bootstrap in main.ts, or with force=true to refresh.
  // Silently resolves — a 401 just means the user isn't logged in.
  async function fetchMe(force = false): Promise<void> {
    if (_fetchedOnce.value && !force) return
    _fetchedOnce.value = true

    isLoading.value = true
    try {
      const { user: me } = await authApi.me()
      user.value = me
    } catch {
      user.value = null
    } finally {
      isLoading.value = false
    }
  }

  // ─── login ─────────────────────────────────────────────────────────────────
  async function login(email: string, password: string): Promise<void> {
    isLoading.value = true
    try {
      const { user: me } = await authApi.login(email, password)
      user.value = me
    } finally {
      isLoading.value = false
    }
  }

  // ─── register ──────────────────────────────────────────────────────────────
  async function register(
    email: string,
    password: string,
    name: string,
    restaurantName: string,
  ): Promise<void> {
    isLoading.value = true
    try {
      const { user: me } = await authApi.register(email, password, name, restaurantName)
      user.value = me
    } finally {
      isLoading.value = false
    }
  }

  // ─── logout ────────────────────────────────────────────────────────────────
  async function logout(): Promise<void> {
    try {
      await authApi.logout()
    } finally {
      user.value = null
      _fetchedOnce.value = false // allow fetchMe on next visit
    }
  }

  return {
    user,
    isLoading,
    isAuthenticated,
    fetchMe,
    login,
    register,
    logout,
  }
})
