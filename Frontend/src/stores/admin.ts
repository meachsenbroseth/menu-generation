import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as adminApi from '@/api/admin'
import type {
  AdminSummary,
  AdminUpgradeRequest,
  AdminUserDetail,
  AdminUserListItem,
  CreatePlanPayload,
  CreateUserPayload,
  Plan,
  UpdatePlanPayload,
  UpdateUserPayload,
} from '@/types/admin'
import type { UserRole, UserStatus } from '@/types/auth'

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
  const selectedRole = ref('all')

  const isLoadingSummary = ref(false)
  const isLoadingPlans = ref(false)
  const isLoadingUsers = ref(false)
  const isUpdating = ref(false)

  const selectedUserDetail = ref<AdminUserDetail | null>(null)
  const isLoadingUserDetail = ref(false)
  const isDrawerOpen = ref(false)

  const upgradeRequests = ref<AdminUpgradeRequest[]>([])
  const isLoadingUpgradeRequests = ref(false)
  const pendingRequestsCount = computed(() => {
    if (summary.value && typeof summary.value.pendingUpgradeRequests === 'number') {
      return summary.value.pendingUpgradeRequests
    }
    return upgradeRequests.value.filter((r) => r.status === 'PENDING' || r.status === 'AWAITING_PAYMENT').length
  })

  async function loadSummary() {
    isLoadingSummary.value = true
    try {
      summary.value = await adminApi.fetchAdminSummary()
    } finally {
      isLoadingSummary.value = false
    }
  }

  async function loadPlans() {
    isLoadingPlans.value = true
    try {
      plans.value = await adminApi.fetchAdminPlans()
    } catch {
      // fallback if plans call fails
    } finally {
      isLoadingPlans.value = false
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
        role: selectedRole.value && selectedRole.value !== 'all' ? selectedRole.value : undefined,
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

  async function createUser(payload: CreateUserPayload) {
    isUpdating.value = true
    try {
      const newUser = await adminApi.createAdminUser(payload)
      await loadUsers(1)
      await loadSummary()
      return newUser
    } finally {
      isUpdating.value = false
    }
  }

  async function changeRole(userId: string, role: UserRole) {
    isUpdating.value = true
    try {
      const updated = await adminApi.updateAdminUserRole(userId, role)
      const item = users.value.find((u) => u.id === userId)
      if (item) {
        item.role = updated.role
        if (updated.role === 'ADMIN') {
          item.plan = { id: '', name: 'None', price: 0 }
        }
      }
      if (selectedUserDetail.value && selectedUserDetail.value.id === userId) {
        selectedUserDetail.value.role = updated.role
        if (updated.role === 'ADMIN') {
          selectedUserDetail.value.plan = { id: '', name: 'None', price: 0, description: null }
        }
      }
      await loadSummary()
      return updated
    } finally {
      isUpdating.value = false
    }
  }

  async function updateUser(userId: string, payload: UpdateUserPayload) {
    isUpdating.value = true
    try {
      const updated = await adminApi.updateAdminUser(userId, payload)
      const item = users.value.find((u) => u.id === userId)
      if (item) {
        if (updated.name) item.name = updated.name
        if (updated.email) item.email = updated.email
        if (updated.phone !== undefined) item.phone = updated.phone
      }
      if (selectedUserDetail.value && selectedUserDetail.value.id === userId) {
        selectedUserDetail.value = {
          ...selectedUserDetail.value,
          ...updated,
        }
      }
      return updated
    } finally {
      isUpdating.value = false
    }
  }

  async function changePlan(userId: string, planName: string) {
    isUpdating.value = true
    try {
      const updated = await adminApi.updateUserPlan(userId, { planName })
      const item = users.value.find((u) => u.id === userId)
      if (item) {
        item.plan = updated.plan
      }
      if (selectedUserDetail.value && selectedUserDetail.value.id === userId) {
        selectedUserDetail.value.plan = {
          ...selectedUserDetail.value.plan,
          ...updated.plan,
        }
      }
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
      users.value = users.value.filter((u) => u.id !== userId)
      total.value = Math.max(0, total.value - 1)
      closeUserDrawer()
      loadSummary()
    } finally {
      isUpdating.value = false
    }
  }

  async function createPlan(payload: CreatePlanPayload) {
    isUpdating.value = true
    try {
      const newPlan = await adminApi.createAdminPlan(payload)
      await loadPlans()
      await loadSummary()
      return newPlan
    } finally {
      isUpdating.value = false
    }
  }

  async function updatePlan(id: string, payload: UpdatePlanPayload) {
    isUpdating.value = true
    try {
      const updated = await adminApi.updateAdminPlan(id, payload)
      await loadPlans()
      await loadSummary()
      return updated
    } finally {
      isUpdating.value = false
    }
  }

  async function deletePlan(id: string) {
    isUpdating.value = true
    try {
      const res = await adminApi.deleteAdminPlan(id)
      await loadPlans()
      await loadSummary()
      return res
    } finally {
      isUpdating.value = false
    }
  }

  async function loadUpgradeRequests(status?: string) {
    isLoadingUpgradeRequests.value = true
    try {
      upgradeRequests.value = await adminApi.fetchAdminUpgradeRequests(status)
    } finally {
      isLoadingUpgradeRequests.value = false
    }
  }

  async function approveUpgrade(requestId: string) {
    isUpdating.value = true
    try {
      const result = await adminApi.approveAdminUpgradeRequest(requestId)
      await Promise.all([loadUpgradeRequests(), loadUsers(), loadSummary()])
      return result
    } finally {
      isUpdating.value = false
    }
  }

  async function rejectUpgrade(requestId: string, note?: string) {
    isUpdating.value = true
    try {
      const result = await adminApi.rejectAdminUpgradeRequest(requestId, note)
      await Promise.all([loadUpgradeRequests(), loadSummary()])
      return result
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
    selectedRole,
    isLoadingSummary,
    isLoadingPlans,
    isLoadingUsers,
    isUpdating,
    selectedUserDetail,
    isLoadingUserDetail,
    isDrawerOpen,
    upgradeRequests,
    isLoadingUpgradeRequests,
    pendingRequestsCount,
    loadSummary,
    loadPlans,
    loadUsers,
    openUserDrawer,
    closeUserDrawer,
    createUser,
    changeRole,
    updateUser,
    changePlan,
    changeStatus,
    removeUser,
    createPlan,
    updatePlan,
    deletePlan,
    loadUpgradeRequests,
    approveUpgrade,
    rejectUpgrade,
  }
})
