import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as adminApi from '@/api/admin'
import type {
  AdminSummary,
  AdminUserDetail,
  AdminUserListItem,
  Plan,
} from '@/types/admin'
import type { UserStatus } from '@/types/auth'

export const useAdminStore = defineStore('admin', () => {
  const summary = ref<AdminSummary | null>(null)
  const plans = ref<Plan[]>([])
  const users = ref<AdminUserListItem[]>([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const totalPages = ref(1)

  const searchQuery = ref('')
  const selectedPlan = ref('')
  const selectedStatus = ref('')

  const isLoadingSummary = ref(false)
  const isLoadingUsers = ref(false)
  const isUpdating = ref(false)

  const selectedUserDetail = ref<AdminUserDetail | null>(null)
  const isLoadingUserDetail = ref(false)
  const isDrawerOpen = ref(false)

  async function loadSummary() {
    isLoadingSummary.value = true
    try {
      summary.value = await adminApi.fetchAdminSummary()
    } finally {
      isLoadingSummary.value = false
    }
  }

  async function loadPlans() {
    try {
      plans.value = await adminApi.fetchAdminPlans()
    } catch {
      // fallback if plans call fails
    }
  }

  async function loadUsers(newPage?: number) {
    if (typeof newPage === 'number') {
      page.value = newPage
    }

    isLoadingUsers.value = true
    try {
      const res = await adminApi.fetchAdminUsers({
        page: page.value,
        limit: limit.value,
        search: searchQuery.value || undefined,
        plan: selectedPlan.value && selectedPlan.value !== 'all' ? selectedPlan.value : undefined,
        status: selectedStatus.value && selectedStatus.value !== 'all' ? selectedStatus.value : undefined,
      })

      users.value = res.users
      total.value = res.total
      page.value = res.page
      limit.value = res.limit
      totalPages.value = res.totalPages
    } finally {
      isLoadingUsers.value = false
    }
  }

  async function openUserDrawer(id: string) {
    isDrawerOpen.value = true
    isLoadingUserDetail.value = true
    try {
      selectedUserDetail.value = await adminApi.fetchAdminUser(id)
    } finally {
      isLoadingUserDetail.value = false
    }
  }

  function closeUserDrawer() {
    isDrawerOpen.value = false
    selectedUserDetail.value = null
  }

  async function changePlan(userId: string, planName: string) {
    isUpdating.value = true
    try {
      const updated = await adminApi.updateUserPlan(userId, { planName })
      // Update in user list if present
      const item = users.value.find((u) => u.id === userId)
      if (item) {
        item.plan = updated.plan
      }
      // Update in detail if current
      if (selectedUserDetail.value && selectedUserDetail.value.id === userId) {
        selectedUserDetail.value.plan = {
          ...selectedUserDetail.value.plan,
          ...updated.plan,
        }
      }
      // Refresh summary
      loadSummary()
    } finally {
      isUpdating.value = false
    }
  }

  async function changeStatus(userId: string, status: UserStatus) {
    isUpdating.value = true
    try {
      const updated = await adminApi.updateUserStatus(userId, status)
      const item = users.value.find((u) => u.id === userId)
      if (item) {
        item.status = updated.status
      }
      if (selectedUserDetail.value && selectedUserDetail.value.id === userId) {
        selectedUserDetail.value.status = updated.status
      }
      loadSummary()
    } finally {
      isUpdating.value = false
    }
  }

  async function removeUser(userId: string) {
    isUpdating.value = true
    try {
      await adminApi.deleteAdminUser(userId)
      // Remove from list
      users.value = users.value.filter((u) => u.id !== userId)
      total.value = Math.max(0, total.value - 1)
      closeUserDrawer()
      loadSummary()
    } finally {
      isUpdating.value = false
    }
  }

  return {
    summary,
    plans,
    users,
    total,
    page,
    limit,
    totalPages,
    searchQuery,
    selectedPlan,
    selectedStatus,
    isLoadingSummary,
    isLoadingUsers,
    isUpdating,
    selectedUserDetail,
    isLoadingUserDetail,
    isDrawerOpen,
    loadSummary,
    loadPlans,
    loadUsers,
    openUserDrawer,
    closeUserDrawer,
    changePlan,
    changeStatus,
    removeUser,
  }
})
