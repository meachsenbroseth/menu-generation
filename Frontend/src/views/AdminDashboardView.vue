<template>
  <div class="flex flex-col gap-8 pb-12">
    <!-- Header -->
    <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div class="flex items-center gap-2">
          <h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Super-Admin Dashboard
          </h1>
          <Badge variant="outline" class="border-primary/40 bg-primary/10 text-xs font-semibold text-primary">
            System Admin
          </Badge>
        </div>
        <p class="text-sm text-muted-foreground mt-1">
          Monitor platform tenants, user accounts, subscription tiers, and system access.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          class="h-9 gap-1.5"
          :disabled="adminStore.isLoadingUsers || adminStore.isLoadingSummary"
          @click="refreshData"
        >
          <RefreshCw
            class="size-3.5"
            :class="{ 'animate-spin': adminStore.isLoadingUsers || adminStore.isLoadingSummary }"
          />
          <span>Refresh</span>
        </Button>
      </div>
    </div>

    <!-- ─── 1. Summary Cards ──────────────────────────────────────────────── -->
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <!-- Total Users -->
      <Card class="border-border/60 shadow-xs">
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
          <div class="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Users class="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div v-if="adminStore.isLoadingSummary" class="space-y-1">
            <Skeleton class="h-8 w-20" />
            <Skeleton class="h-4 w-32" />
          </div>
          <div v-else>
            <div class="text-2xl font-bold tracking-tight">
              {{ adminStore.summary?.totalUsers ?? 0 }}
            </div>
            <p class="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              <span class="font-medium text-foreground">{{ adminStore.summary?.totalRestaurants ?? 0 }}</span>
              restaurants registered
            </p>
          </div>
        </CardContent>
      </Card>

      <!-- Active Plans Breakdown -->
      <Card class="border-border/60 shadow-xs">
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">Plans Breakdown</CardTitle>
          <div class="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
            <CreditCard class="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div v-if="adminStore.isLoadingSummary" class="space-y-1">
            <Skeleton class="h-8 w-28" />
            <Skeleton class="h-4 w-36" />
          </div>
          <div v-else class="space-y-2">
            <div class="flex flex-wrap items-center gap-2">
              <Badge
                v-for="plan in adminStore.summary?.plansBreakdown"
                :key="plan.name"
                variant="secondary"
                class="px-2.5 py-0.5 text-xs font-medium"
                :class="plan.price > 0 ? 'bg-primary/15 text-primary border-primary/20' : 'bg-muted text-muted-foreground'"
              >
                {{ plan.name }}: <span class="ml-1 font-bold">{{ plan.count }}</span>
              </Badge>
            </div>
            <p class="text-xs text-muted-foreground">
              {{ plansBreakdownSubtitle }}
            </p>
          </div>
        </CardContent>
      </Card>

      <!-- New Signups This Week -->
      <Card class="border-border/60 shadow-xs">
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">New Signups (7d)</CardTitle>
          <div class="flex size-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
            <UserPlus class="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div v-if="adminStore.isLoadingSummary" class="space-y-1">
            <Skeleton class="h-8 w-16" />
            <Skeleton class="h-4 w-28" />
          </div>
          <div v-else>
            <div class="text-2xl font-bold tracking-tight">
              +{{ adminStore.summary?.newSignupsThisWeek ?? 0 }}
            </div>
            <p class="text-xs text-muted-foreground mt-1">
              Registered in the past 7 days
            </p>
          </div>
        </CardContent>
      </Card>

      <!-- Account Status Ratio -->
      <Card class="border-border/60 shadow-xs">
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">Account Status</CardTitle>
          <div class="flex size-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
            <ShieldCheck class="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div v-if="adminStore.isLoadingSummary" class="space-y-1">
            <Skeleton class="h-8 w-24" />
            <Skeleton class="h-4 w-32" />
          </div>
          <div v-else>
            <div class="flex items-center gap-2">
              <span class="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                {{ adminStore.summary?.activeUsers ?? 0 }}
              </span>
              <span class="text-xs text-muted-foreground">active</span>
              <span class="text-muted-foreground">/</span>
              <span class="text-lg font-semibold text-destructive">
                {{ adminStore.summary?.suspendedUsers ?? 0 }}
              </span>
              <span class="text-xs text-muted-foreground">suspended</span>
            </div>
            <p class="text-xs text-muted-foreground mt-1">
              All platform tenants
            </p>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- ─── Navigation Tabs: Users & Plans ──────────────────────────────── -->
    <div class="flex items-center gap-2 border-b border-border/60 pb-3">
      <Button
        variant="ghost"
        size="sm"
        class="relative h-9 gap-2 rounded-lg px-4 text-sm font-medium transition-all"
        :class="activeTab === 'users' ? 'bg-primary/10 text-primary font-semibold hover:bg-primary/15' : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'"
        @click="activeTab = 'users'"
      >
        <Users class="size-4" />
        <span>User Management</span>
        <Badge variant="secondary" class="ml-1 text-[11px] px-1.5 py-0 font-normal">
          {{ adminStore.total }}
        </Badge>
      </Button>

      <Button
        variant="ghost"
        size="sm"
        class="relative h-9 gap-2 rounded-lg px-4 text-sm font-medium transition-all"
        :class="activeTab === 'plans' ? 'bg-primary/10 text-primary font-semibold hover:bg-primary/15' : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'"
        @click="activeTab = 'plans'"
      >
        <Layers class="size-4" />
        <span>Plan Management</span>
        <Badge variant="secondary" class="ml-1 text-[11px] px-1.5 py-0 font-normal">
          {{ adminStore.plans.length }}
        </Badge>
      </Button>

      <Button
        variant="ghost"
        size="sm"
        class="relative h-9 gap-2 rounded-lg px-4 text-sm font-medium transition-all"
        :class="activeTab === 'requests' ? 'bg-primary/10 text-primary font-semibold hover:bg-primary/15' : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'"
        @click="activeTab = 'requests'"
      >
        <ArrowUpCircle class="size-4" />
        <span>Upgrade Requests</span>
        <Badge
          v-if="adminStore.pendingRequestsCount > 0"
          variant="default"
          class="ml-1 text-[11px] px-1.5 py-0 font-semibold bg-amber-500 text-white hover:bg-amber-600"
        >
          {{ adminStore.pendingRequestsCount }}
        </Badge>
      </Button>
    </div>

    <!-- ─── 2. Search, Filter & Users Table ───────────────────────────────── -->
    <Card v-if="activeTab === 'users'" class="border-border/70 shadow-xs overflow-hidden">
      <CardHeader class="border-b border-border/40 pb-4">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle class="text-lg font-semibold">User Management</CardTitle>
            <CardDescription class="text-xs mt-0.5">
              Search by user name, email, restaurant name, or slug.
            </CardDescription>
          </div>

          <!-- Controls: Search & Filters -->
          <div class="flex flex-wrap items-center gap-2.5">
            <!-- Search bar -->
            <div class="relative w-full sm:w-64">
              <Search class="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input
                v-model="searchQueryInput"
                placeholder="Search users or restaurants..."
                class="h-9 pl-8 text-xs sm:text-sm"
                @keyup.enter="handleSearch"
              />
            </div>

            <!-- Plan Filter -->
            <Select v-model="adminStore.selectedPlan" @update:model-value="handleFilterChange">
              <SelectTrigger class="h-9 w-32 text-xs">
                <SelectValue placeholder="All Plans" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Plans</SelectItem>
                <SelectItem
                  v-for="p in adminStore.plans"
                  :key="p.id"
                  :value="p.name"
                >
                  {{ p.name }} (${{ p.price }})
                </SelectItem>
              </SelectContent>
            </Select>

            <!-- Status Filter -->
            <Select v-model="adminStore.selectedStatus" @update:model-value="handleFilterChange">
              <SelectTrigger class="h-9 w-32 text-xs">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
              </SelectContent>
            </Select>

            <!-- Role Filter -->
            <Select v-model="adminStore.selectedRole" @update:model-value="handleFilterChange">
              <SelectTrigger class="h-9 w-28 text-xs">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="USER">Users</SelectItem>
                <SelectItem value="ADMIN">Admins</SelectItem>
              </SelectContent>
            </Select>

            <Button
              v-if="hasActiveFilters"
              variant="ghost"
              size="sm"
              class="h-9 text-xs text-muted-foreground hover:text-foreground"
              @click="resetFilters"
            >
              Reset
            </Button>

            <!-- Add User Button -->
            <Button
              size="sm"
              class="h-9 gap-1.5 text-xs bg-primary text-primary-foreground hover:bg-primary/90 ml-auto sm:ml-0"
              @click="openCreateUserDialog"
            >
              <UserPlus class="size-3.5" />
              <span>Add User</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent class="p-0">
        <!-- Loading state -->
        <div v-if="adminStore.isLoadingUsers" class="space-y-3 p-6">
          <div v-for="i in 5" :key="i" class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <Skeleton class="size-9 rounded-full" />
              <div class="space-y-1">
                <Skeleton class="h-4 w-36" />
                <Skeleton class="h-3 w-48" />
              </div>
            </div>
            <Skeleton class="h-6 w-20 rounded-full" />
            <Skeleton class="h-6 w-16 rounded-full" />
            <Skeleton class="h-8 w-20" />
          </div>
        </div>

        <!-- Empty state -->
        <div
          v-else-if="adminStore.users.length === 0"
          class="flex flex-col items-center justify-center py-16 text-center px-4"
        >
          <div class="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
            <Users class="size-6" />
          </div>
          <h3 class="text-sm font-semibold text-foreground">No users found</h3>
          <p class="text-xs text-muted-foreground max-w-sm mt-1">
            No user records match your search criteria or filter conditions.
          </p>
          <Button
            v-if="hasActiveFilters"
            variant="outline"
            size="sm"
            class="mt-4 text-xs"
            @click="resetFilters"
          >
            Clear Filters
          </Button>
        </div>

        <!-- Users Table -->
        <div v-else class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-border/50 bg-muted/40 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <tr>
                <th class="py-3.5 pl-6 pr-3">User</th>
                <th class="px-3 py-3.5">Restaurant</th>
                <th class="px-3 py-3.5">Plan</th>
                <th class="px-3 py-3.5">Status</th>
                <th class="px-3 py-3.5">Role</th>
                <th class="px-3 py-3.5">Joined Date</th>
                <th class="py-3.5 pl-3 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border/40">
              <tr
                v-for="user in adminStore.users"
                :key="user.id"
                class="hover:bg-muted/30 transition-colors group cursor-pointer"
                @click="adminStore.openUserDrawer(user.id)"
              >
                <!-- User Name & Email -->
                <td class="py-3.5 pl-6 pr-3">
                  <div class="flex items-center gap-3">
                    <Avatar class="size-8 rounded-full border border-border/60">
                      <AvatarImage :src="user.avatar || ''" :alt="user.name" />
                      <AvatarFallback class="text-xs font-semibold uppercase bg-primary/10 text-primary">
                        {{ getInitials(user.name) }}
                      </AvatarFallback>
                    </Avatar>
                    <div class="flex flex-col min-w-0">
                      <span class="font-medium text-foreground truncate group-hover:text-primary transition-colors">
                        {{ user.name }}
                      </span>
                      <span class="text-xs text-muted-foreground truncate">
                        {{ user.email }}
                      </span>
                    </div>
                  </div>
                </td>

                <!-- Restaurant Name & Slug -->
                <td class="px-3 py-3.5">
                  <div v-if="user.restaurant" class="flex flex-col">
                    <span class="font-medium text-foreground truncate max-w-[180px]">
                      {{ user.restaurant.name }}
                    </span>
                    <a
                      :href="`/m/${user.restaurant.slug}`"
                      target="_blank"
                      class="text-xs text-primary hover:underline flex items-center gap-0.5"
                      @click.stop
                    >
                      /m/{{ user.restaurant.slug }}
                      <ArrowUpRight class="size-3" />
                    </a>
                  </div>
                  <span v-else class="text-xs text-muted-foreground italic">
                    None
                  </span>
                </td>

                <!-- Subscription Plan -->
                <td class="px-3 py-3.5">
                  <div class="flex flex-col items-start gap-1">
                    <Badge
                      :variant="user.plan.price > 0 ? 'default' : 'secondary'"
                      class="font-medium text-xs rounded-md"
                      :class="user.plan.price > 0 ? 'bg-[#0A400C] text-white hover:bg-[#0A400C]/90' : 'bg-muted text-muted-foreground'"
                    >
                      {{ user.plan.name }}
                      <span v-if="user.plan.price > 0" class="ml-1 text-[10px] opacity-80">(${{ user.plan.price }})</span>
                      <span v-else class="ml-1 text-[10px] opacity-70">($0)</span>
                    </Badge>
                    <Badge
                      v-if="user.pendingUpgrade"
                      variant="outline"
                      class="border-amber-500/40 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-300 font-medium cursor-pointer hover:bg-amber-500/20 gap-1"
                      title="Click to view upgrade request"
                      @click.stop="activeTab = 'requests'"
                    >
                      <Clock class="size-2.5" />
                      <span>Upgrade: {{ user.pendingUpgrade.requestedPlan.name }}</span>
                    </Badge>
                  </div>
                </td>

                <!-- Status -->
                <td class="px-3 py-3.5">
                  <Badge
                    v-if="user.status === 'ACTIVE'"
                    variant="outline"
                    class="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 gap-1.5 text-xs font-medium"
                  >
                    <span class="size-1.5 rounded-full bg-emerald-500"></span>
                    Active
                  </Badge>
                  <Badge
                    v-else
                    variant="outline"
                    class="border-destructive/30 bg-destructive/10 text-destructive gap-1.5 text-xs font-medium"
                  >
                    <span class="size-1.5 rounded-full bg-destructive"></span>
                    Suspended
                  </Badge>
                </td>

                <!-- Role -->
                <td class="px-3 py-3.5">
                  <Badge
                    v-if="user.role === 'ADMIN'"
                    variant="secondary"
                    class="border-primary/30 bg-primary/10 text-primary text-xs font-semibold"
                  >
                    ADMIN
                  </Badge>
                  <span v-else class="text-xs text-muted-foreground">User</span>
                </td>

                <!-- Created Date -->
                <td class="px-3 py-3.5 text-xs text-muted-foreground">
                  {{ formatDate(user.createdAt) }}
                </td>

                <!-- Actions -->
                <td class="py-3.5 pl-3 pr-6 text-right" @click.stop>
                  <Button
                    variant="outline"
                    size="sm"
                    class="h-8 gap-1 text-xs"
                    @click="adminStore.openUserDrawer(user.id)"
                  >
                    <Eye class="size-3.5 text-muted-foreground" />
                    <span>Manage</span>
                  </Button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- ─── 3. Pagination Controls ────────────────────────────────────── -->
        <div class="flex items-center justify-between border-t border-border/50 px-6 py-3.5">
          <p class="text-xs text-muted-foreground">
            Showing <span class="font-medium text-foreground">{{ paginationStart }}</span> to
            <span class="font-medium text-foreground">{{ paginationEnd }}</span> of
            <span class="font-medium text-foreground">{{ adminStore.total }}</span> users
          </p>

          <div class="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              class="h-8 px-2.5 text-xs"
              :disabled="adminStore.page <= 1 || adminStore.isLoadingUsers"
              @click="changePage(adminStore.page - 1)"
            >
              <ChevronLeft class="size-3.5 mr-1" />
              Previous
            </Button>

            <span class="text-xs font-medium text-foreground px-2">
              Page {{ adminStore.page }} of {{ adminStore.totalPages || 1 }}
            </span>

            <Button
              variant="outline"
              size="sm"
              class="h-8 px-2.5 text-xs"
              :disabled="adminStore.page >= adminStore.totalPages || adminStore.isLoadingUsers"
              @click="changePage(adminStore.page + 1)"
            >
              Next
              <ChevronRight class="size-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- ─── 3. Plans Table (Plan Management Tab) ─────────────────────────── -->
    <Card v-else-if="activeTab === 'plans'" class="border-border/70 shadow-xs overflow-hidden">
      <CardHeader class="border-b border-border/40 pb-4">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle class="text-lg font-semibold flex items-center gap-2">
              <span>Subscription Plans</span>
              <Badge variant="outline" class="text-xs font-normal">
                {{ adminStore.plans.length }} tier{{ adminStore.plans.length === 1 ? '' : 's' }}
              </Badge>
            </CardTitle>
            <CardDescription class="text-xs mt-0.5">
              Configure subscription tiers, monthly/annual rates, quota limits, and availability.
            </CardDescription>
          </div>

          <Button
            size="sm"
            class="h-9 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
            @click="openCreatePlanDialog"
          >
            <Plus class="size-3.5" />
            <span>New Plan</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent class="p-0">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-border/40 bg-muted/30 text-xs font-medium text-muted-foreground">
              <tr>
                <th class="px-4 py-3.5">Plan Name</th>
                <th class="px-4 py-3.5">Status</th>
                <th class="px-4 py-3.5">Price & Interval</th>
                <th class="px-4 py-3.5">Menu Item Limit</th>
                <th class="px-4 py-3.5">Banner Slide Limit</th>
                <th class="px-4 py-3.5">Invoicing</th>
                <th class="px-4 py-3.5">Subscribers</th>
                <th class="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border/30">
              <tr v-if="adminStore.isLoadingPlans">
                <td colspan="8" class="px-4 py-8 text-center text-muted-foreground">
                  <div class="flex items-center justify-center gap-2">
                    <Loader2 class="size-4 animate-spin text-primary" />
                    <span>Loading plans...</span>
                  </div>
                </td>
              </tr>
              <tr v-else-if="!adminStore.plans.length">
                <td colspan="8" class="px-4 py-8 text-center text-muted-foreground">
                  No subscription plans found. Click "New Plan" to define one.
                </td>
              </tr>
              <tr
                v-for="plan in adminStore.plans"
                :key="plan.id"
                class="hover:bg-muted/40 transition-colors"
              >
                <!-- Name & Description -->
                <td class="px-4 py-4">
                  <div class="font-semibold text-foreground flex items-center gap-2">
                    {{ plan.name }}
                    <Badge v-if="plan.price === 0" variant="secondary" class="text-[10px] px-1.5 py-0 font-normal">
                      Free Tier
                    </Badge>
                  </div>
                  <p v-if="plan.description" class="text-xs text-muted-foreground mt-0.5 line-clamp-1 max-w-xs">
                    {{ plan.description }}
                  </p>
                </td>

                <!-- Status -->
                <td class="px-4 py-4">
                  <Badge
                    v-if="plan.isActive"
                    variant="outline"
                    class="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 text-xs font-medium"
                  >
                    Active
                  </Badge>
                  <Badge
                    v-else
                    variant="outline"
                    class="border-muted bg-muted text-muted-foreground text-xs"
                  >
                    Deactivated
                  </Badge>
                </td>

                <!-- Price & Interval -->
                <td class="px-4 py-4">
                  <div class="font-bold text-foreground">
                    ${{ plan.price }}
                    <span class="text-xs font-normal text-muted-foreground">/ {{ plan.billingInterval || 'month' }}</span>
                  </div>
                </td>

                <!-- Menu Item Limit -->
                <td class="px-4 py-4">
                  <span v-if="plan.maxMenuItems === -1" class="text-xs font-medium text-emerald-600">
                    Unlimited
                  </span>
                  <span v-else class="text-xs text-foreground font-medium">
                    Up to {{ plan.maxMenuItems }} items
                  </span>
                </td>

                <!-- Banner Slide Limit -->
                <td class="px-4 py-4">
                  <span v-if="plan.maxBannerSlides === -1" class="text-xs font-medium text-emerald-600">
                    Unlimited
                  </span>
                  <span v-else class="text-xs text-foreground font-medium">
                    Up to {{ plan.maxBannerSlides }} slides
                  </span>
                </td>

                <!-- Invoicing Feature -->
                <td class="px-4 py-4">
                  <Badge
                    v-if="plan.hasInvoicing"
                    variant="outline"
                    class="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 text-xs font-medium"
                  >
                    Enabled
                  </Badge>
                  <Badge
                    v-else
                    variant="outline"
                    class="border-muted bg-muted text-muted-foreground text-xs"
                  >
                    Disabled
                  </Badge>
                </td>

                <!-- Subscribers -->
                <td class="px-4 py-4">
                  <Badge variant="secondary" class="font-normal text-xs">
                    {{ plan.userCount ?? 0 }} user{{ (plan.userCount ?? 0) === 1 ? '' : 's' }}
                  </Badge>
                </td>

                <!-- Actions -->
                <td class="px-4 py-4 text-right">
                  <div class="flex items-center justify-end gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      class="h-8 px-2.5 text-xs gap-1"
                      @click="openEditPlanDialog(plan)"
                    >
                      <Pencil class="size-3.5" />
                      <span>Edit</span>
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      class="h-8 px-2 text-xs"
                      :class="plan.isActive ? 'text-amber-600 hover:text-amber-700 hover:bg-amber-500/10' : 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10'"
                      :title="plan.isActive ? 'Deactivate plan' : 'Activate plan'"
                      @click="handleTogglePlanActive(plan)"
                    >
                      {{ plan.isActive ? 'Deactivate' : 'Activate' }}
                    </Button>

                    <Button
                      v-if="!plan.userCount || plan.userCount === 0"
                      variant="ghost"
                      size="sm"
                      class="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      title="Delete plan"
                      @click="confirmDeletePlan(plan)"
                    >
                      <Trash2 class="size-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>

    <!-- ─── 3. Upgrade Requests Table ────────────────────────────────────── -->
    <Card v-if="activeTab === 'requests'" class="border-border/70 shadow-xs overflow-hidden">
      <CardHeader class="border-b border-border/40 pb-4">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle class="text-lg font-semibold flex items-center gap-2">
              <span>Tenant Upgrade Requests</span>
              <Badge
                v-if="adminStore.pendingRequestsCount > 0"
                variant="secondary"
                class="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-xs font-semibold"
              >
                {{ adminStore.pendingRequestsCount }} Pending
              </Badge>
            </CardTitle>
            <CardDescription class="text-xs mt-0.5">
              Review and act on subscription upgrade requests submitted by restaurant owners.
            </CardDescription>
          </div>

          <!-- Controls: Status Filter & Refresh -->
          <div class="flex items-center gap-2">
            <Select v-model="selectedRequestStatus" @update:model-value="(val: any) => handleRequestStatusFilter(val)">
              <SelectTrigger class="h-9 w-36 text-xs">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="PENDING">Pending (Manual)</SelectItem>
                <SelectItem value="AWAITING_PAYMENT">Awaiting Payment (ABA)</SelectItem>
                <SelectItem value="APPROVED">Approved / Paid</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="sm"
              class="h-9 gap-1.5 text-xs"
              :disabled="adminStore.isLoadingUpgradeRequests"
              @click="adminStore.loadUpgradeRequests(selectedRequestStatus === 'all' ? undefined : selectedRequestStatus)"
            >
              <RefreshCw
                class="size-3.5"
                :class="{ 'animate-spin': adminStore.isLoadingUpgradeRequests }"
              />
              <span>Refresh</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent class="p-0">
        <!-- Loading state -->
        <div v-if="adminStore.isLoadingUpgradeRequests" class="space-y-3 p-6">
          <div v-for="i in 4" :key="i" class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <Skeleton class="size-9 rounded-full" />
              <div class="space-y-1">
                <Skeleton class="h-4 w-36" />
                <Skeleton class="h-3 w-48" />
              </div>
            </div>
            <Skeleton class="h-6 w-24" />
            <Skeleton class="h-8 w-28" />
          </div>
        </div>

        <!-- Empty state -->
        <div
          v-else-if="!adminStore.upgradeRequests.length"
          class="flex flex-col items-center justify-center py-16 text-center px-4"
        >
          <div class="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
            <ArrowUpCircle class="size-6" />
          </div>
          <h3 class="text-sm font-semibold text-foreground">No upgrade requests</h3>
          <p class="text-xs text-muted-foreground max-w-sm mt-1">
            No upgrade requests match the selected status filter.
          </p>
        </div>

        <!-- Upgrade Requests Table -->
        <div v-else class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-border/50 bg-muted/40 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <tr>
                <th class="py-3.5 pl-6 pr-3">Tenant</th>
                <th class="px-3 py-3.5">Restaurant</th>
                <th class="px-3 py-3.5">Current Plan</th>
                <th class="px-3 py-3.5">Requested Plan</th>
                <th class="px-3 py-3.5">Date & Note</th>
                <th class="px-3 py-3.5">Status</th>
                <th class="py-3.5 pl-3 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border/40">
              <tr
                v-for="req in adminStore.upgradeRequests"
                :key="req.id"
                class="hover:bg-muted/30 transition-colors"
              >
                <!-- Tenant User -->
                <td class="py-3.5 pl-6 pr-3">
                  <div class="flex items-center gap-3">
                    <Avatar class="size-8 rounded-full border border-border/60">
                      <AvatarImage :src="req.user.avatar || ''" :alt="req.user.name" />
                      <AvatarFallback class="text-xs font-semibold uppercase bg-primary/10 text-primary">
                        {{ getInitials(req.user.name) }}
                      </AvatarFallback>
                    </Avatar>
                    <div class="flex flex-col min-w-0">
                      <span class="font-medium text-foreground truncate">
                        {{ req.user.name }}
                      </span>
                      <span class="text-xs text-muted-foreground truncate">
                        {{ req.user.email }}
                      </span>
                    </div>
                  </div>
                </td>

                <!-- Restaurant -->
                <td class="px-3 py-3.5">
                  <div v-if="req.restaurant" class="flex flex-col min-w-0">
                    <span class="font-medium text-foreground truncate">
                      {{ req.restaurant.name }}
                    </span>
                    <span class="text-xs text-muted-foreground truncate">
                      /m/{{ req.restaurant.slug }}
                    </span>
                  </div>
                  <span v-else class="text-xs text-muted-foreground italic">None</span>
                </td>

                <!-- Current Plan -->
                <td class="px-3 py-3.5">
                  <Badge variant="secondary" class="text-xs font-normal">
                    {{ req.user.currentPlan.name }}
                    <span class="ml-1 opacity-70">(${{ req.user.currentPlan.price }})</span>
                  </Badge>
                </td>

                <!-- Requested Plan -->
                <td class="px-3 py-3.5">
                  <div class="flex flex-col items-start gap-0.5">
                    <Badge class="bg-primary text-primary-foreground text-xs font-semibold">
                      {{ req.requestedPlan.name }}
                      <span class="ml-1 opacity-80">(${{ req.requestedPlan.price }}/{{ req.requestedPlan.billingInterval || 'mo' }})</span>
                    </Badge>
                    <span class="text-[10px] text-muted-foreground">
                      Up to {{ req.requestedPlan.maxMenuItems === -1 ? 'unlimited' : req.requestedPlan.maxMenuItems }} items • {{ req.requestedPlan.maxBannerSlides }} slides
                    </span>
                  </div>
                </td>

                <!-- Date & Note -->
                <td class="px-3 py-3.5 text-xs">
                  <div class="flex items-center gap-1.5 text-muted-foreground">
                    <span>{{ formatDate(req.createdAt) }}</span>
                    <Badge
                      v-if="req.paymentMethod === 'ABA_PAYWAY'"
                      variant="secondary"
                      class="text-[10px] px-1.5 py-0 font-semibold bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20"
                    >
                      ABA PayWay
                    </Badge>
                    <Badge
                      v-else
                      variant="secondary"
                      class="text-[10px] px-1.5 py-0 font-medium"
                    >
                      Manual
                    </Badge>
                  </div>
                  <div v-if="req.tranId" class="text-[10px] font-mono text-muted-foreground mt-0.5">
                    Ref: {{ req.tranId }}
                  </div>
                  <p v-if="req.note" class="text-[11px] text-foreground font-medium italic mt-0.5 line-clamp-2 max-w-xs">
                    "{{ req.note }}"
                  </p>
                </td>

                <!-- Status Badge -->
                <td class="px-3 py-3.5">
                  <Badge
                    v-if="req.status === 'AWAITING_PAYMENT'"
                    variant="outline"
                    class="border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300 text-xs font-medium gap-1"
                  >
                    <QrCode class="size-2.5" />
                    <span>Awaiting Payment</span>
                  </Badge>
                  <Badge
                    v-else-if="req.status === 'PENDING'"
                    variant="outline"
                    class="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-medium gap-1"
                  >
                    <Clock class="size-2.5" />
                    <span>Pending Approval</span>
                  </Badge>
                  <Badge
                    v-else-if="req.status === 'APPROVED'"
                    variant="outline"
                    class="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-medium gap-1"
                  >
                    <CheckCircle2 class="size-2.5" />
                    <span>{{ req.paymentStatus === 'PAID' ? 'Paid & Upgraded' : 'Approved' }}</span>
                  </Badge>
                  <Badge
                    v-else-if="req.status === 'REJECTED'"
                    variant="outline"
                    class="border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium gap-1"
                  >
                    <XCircle class="size-2.5" />
                    <span>Rejected</span>
                  </Badge>
                  <Badge
                    v-else
                    variant="secondary"
                    class="text-xs font-normal text-muted-foreground"
                  >
                    {{ req.status }}
                  </Badge>
                </td>

                <!-- Actions -->
                <td class="py-3.5 pl-3 pr-6 text-right">
                  <div v-if="req.status === 'PENDING' || req.status === 'AWAITING_PAYMENT'" class="flex items-center justify-end gap-2">
                    <Button
                      size="sm"
                      class="h-8 gap-1 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
                      :disabled="adminStore.isUpdating"
                      @click="confirmApproveRequest(req)"
                    >
                      <CheckCircle2 class="size-3.5" />
                      <span>Approve</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      class="h-8 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30"
                      :disabled="adminStore.isUpdating"
                      @click="confirmRejectRequest(req)"
                    >
                      <span>Reject</span>
                    </Button>
                  </div>
                  <span v-else class="text-xs text-muted-foreground">
                    Resolved
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>

    <!-- ─── 4. User Detail Drawer (Sheet) ─────────────────────────────────── -->
    <Sheet v-model:open="adminStore.isDrawerOpen">
      <SheetContent side="right" class="w-full sm:max-w-md md:max-w-lg overflow-y-auto p-6 flex flex-col gap-6">
        <SheetHeader class="text-left border-b border-border/40 pb-4">
          <div class="flex items-center justify-between min-h-6">
            <template v-if="detailUser">
              <Badge
                :variant="detailUser.role === 'ADMIN' ? 'default' : 'secondary'"
                class="text-xs font-semibold"
                :class="detailUser.role === 'ADMIN' ? 'bg-primary text-primary-foreground' : ''"
              >
                {{ detailUser.role }}
              </Badge>

              <Badge
                v-if="detailUser.status === 'ACTIVE'"
                variant="outline"
                class="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 text-xs"
              >
                Active
              </Badge>
              <Badge
                v-else
                variant="outline"
                class="border-destructive/30 bg-destructive/10 text-destructive text-xs"
              >
                Suspended
              </Badge>
            </template>
          </div>
          <SheetTitle class="text-xl font-bold mt-2">
            {{ detailUser?.name || 'User Profile' }}
          </SheetTitle>
          <SheetDescription class="text-xs">
            User ID: {{ detailUser?.id || '-' }}
          </SheetDescription>
        </SheetHeader>

        <!-- Loading state in drawer -->
        <div v-if="adminStore.isLoadingUserDetail" class="space-y-4 py-4">
          <Skeleton class="h-16 w-full rounded-lg" />
          <Skeleton class="h-24 w-full rounded-lg" />
          <Skeleton class="h-32 w-full rounded-lg" />
        </div>

        <div v-else-if="detailUser" class="flex flex-col gap-6 flex-1">
          <!-- Profile Card with Editable Fields -->
          <div class="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3">
            <div class="flex items-center gap-3">
              <Avatar class="size-12 rounded-lg border border-border/60">
                <AvatarImage :src="detailUser.avatar || ''" :alt="detailUser.name" />
                <AvatarFallback class="text-base font-bold bg-primary/10 text-primary">
                  {{ getInitials(detailUser.name) }}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 class="font-semibold text-foreground text-sm">{{ detailUser.name }}</h3>
                <p class="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Mail class="size-3" />
                  {{ detailUser.email }}
                </p>
                <p v-if="detailUser.phone" class="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Phone class="size-3" />
                  {{ detailUser.phone }}
                </p>
              </div>
            </div>

            <!-- Edit Profile Inputs -->
            <div class="pt-2 border-t border-border/40 space-y-2.5">
              <h4 class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Edit User Details
              </h4>
              <div class="space-y-1">
                <Label class="text-xs">Full Name</Label>
                <Input v-model="editName" placeholder="Full name" class="h-8 text-xs" />
              </div>
              <div class="space-y-1">
                <Label class="text-xs">Email Address</Label>
                <Input v-model="editEmail" type="email" placeholder="Email address" class="h-8 text-xs" />
              </div>
              <div class="space-y-1">
                <Label class="text-xs">Phone (optional)</Label>
                <Input v-model="editPhone" placeholder="Phone number" class="h-8 text-xs" />
              </div>
              <div class="flex justify-end pt-1">
                <Button
                  size="sm"
                  class="h-8 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
                  :disabled="!hasProfileChanges || isSavingProfile"
                  @click="handleSaveProfile"
                >
                  <Loader2 v-if="isSavingProfile" class="size-3.5 animate-spin mr-1" />
                  Save Profile Changes
                </Button>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2 pt-2 border-t border-border/40 text-xs">
              <div>
                <span class="text-muted-foreground block">Registered</span>
                <span class="font-medium text-foreground">{{ formatDate(detailUser.createdAt) }}</span>
              </div>
              <div>
                <span class="text-muted-foreground block">Last Updated</span>
                <span class="font-medium text-foreground">{{ formatDate(detailUser.updatedAt) }}</span>
              </div>
            </div>
          </div>

          <!-- Restaurant & Usage Card -->
          <div class="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3">
            <div class="flex items-center justify-between">
              <h4 class="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Store class="size-3.5 text-primary" />
                Restaurant Details
              </h4>
              <a
                v-if="detailUser.restaurant"
                :href="`/m/${detailUser.restaurant.slug}`"
                target="_blank"
                class="text-xs text-primary hover:underline flex items-center gap-0.5 font-medium"
              >
                Visit Menu
                <ArrowUpRight class="size-3" />
              </a>
            </div>

            <div v-if="detailUser.restaurant" class="space-y-2">
              <div class="flex justify-between text-sm">
                <span class="text-muted-foreground text-xs">Name:</span>
                <span class="font-medium text-foreground text-xs">{{ detailUser.restaurant.name }}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-muted-foreground text-xs">Slug:</span>
                <span class="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">{{ detailUser.restaurant.slug }}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-muted-foreground text-xs">Currency:</span>
                <span class="font-medium text-foreground text-xs">{{ detailUser.restaurant.defaultCurrency }}</span>
              </div>

              <!-- Usage Counters -->
              <div class="grid grid-cols-3 gap-2 pt-2 border-t border-border/40 text-center">
                <div class="p-2 rounded-lg bg-background border border-border/40">
                  <span class="text-lg font-bold text-foreground block">{{ detailUser.restaurant._count.categories }}</span>
                  <span class="text-[10px] text-muted-foreground uppercase">Categories</span>
                </div>
                <div class="p-2 rounded-lg bg-background border border-border/40">
                  <span class="text-lg font-bold text-foreground block">{{ detailUser.restaurant._count.menuItems }}</span>
                  <span class="text-[10px] text-muted-foreground uppercase">Menu Items</span>
                </div>
                <div class="p-2 rounded-lg bg-background border border-border/40">
                  <span class="text-lg font-bold text-foreground block">{{ detailUser.restaurant._count.invoices }}</span>
                  <span class="text-[10px] text-muted-foreground uppercase">Invoices</span>
                </div>
              </div>
            </div>
            <div v-else class="text-xs text-muted-foreground py-2 text-center">
              No restaurant associated with this account.
            </div>
          </div>

          <!-- Role Management Section -->
          <div class="rounded-xl border border-border/60 p-4 space-y-3">
            <div class="flex items-center justify-between">
              <h4 class="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <ShieldCheck class="size-3.5 text-primary" />
                Account Role
              </h4>
              <Badge
                :variant="detailUser.role === 'ADMIN' ? 'default' : 'secondary'"
                class="text-xs font-semibold"
                :class="detailUser.role === 'ADMIN' ? 'bg-primary text-primary-foreground' : ''"
              >
                {{ detailUser.role }}
              </Badge>
            </div>

            <!-- Self-lockout prevention notice -->
            <div
              v-if="isSelf"
              class="rounded-lg bg-muted/60 p-2.5 text-xs text-muted-foreground flex items-center gap-2 border border-border/40"
            >
              <ShieldAlert class="size-4 shrink-0 text-amber-500" />
              <span>You cannot modify your own role to prevent locking yourself out of the Super-Admin panel.</span>
            </div>

            <!-- Role Change Controls -->
            <div v-else class="space-y-2">
              <Label class="text-xs">Change Role</Label>
              <div class="flex items-center gap-2">
                <Select v-model="selectedRole">
                  <SelectTrigger class="h-9 flex-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USER">User</SelectItem>
                    <SelectItem value="ADMIN">ADMIN</SelectItem>  
                  </SelectContent>
                </Select>

                <Button
                  size="sm"
                  class="h-9 text-xs"
                  :disabled="selectedRole === detailUser.role || isChangingRole"
                  @click="handleRoleChangeRequest"
                >
                  <Loader2 v-if="isChangingRole" class="size-3.5 animate-spin mr-1" />
                  Apply
                </Button>
              </div>

              <!-- Warning Banner when selecting ADMIN -->
              <div
                v-if="selectedRole === 'ADMIN' && detailUser.role !== 'ADMIN'"
                class="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-800 dark:text-amber-300 space-y-1"
              >
                <p class="font-medium flex items-center gap-1">
                  <AlertTriangle class="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  Promoting to Super-Admin:
                </p>
                <p class="leading-relaxed">
                  This grants Super-Admin panel access. By design, ADMIN accounts lose access to restaurant workspace features (Menu, Invoices, QR Generator, and Menu Design).
                </p>
              </div>
            </div>
          </div>

          <!-- Plan Management Section -->
          <div class="rounded-xl border border-border/60 p-4 space-y-3">
            <h4 class="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CreditCard class="size-3.5 text-primary" />
              Subscription Tier
            </h4>

            <div v-if="detailUser.role === 'ADMIN'" class="text-xs text-muted-foreground py-1">
              Super-Admin accounts do not have tenant subscription plans.
            </div>

            <div v-else class="space-y-3">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-sm font-semibold text-foreground">
                    Current Plan: <span class="text-primary">{{ detailUser.plan.name }}</span>
                  </p>
                  <p class="text-xs text-muted-foreground">
                    ${{ detailUser.plan.price }} / month
                  </p>
                </div>

                <Badge
                  :variant="detailUser.plan.price > 0 ? 'default' : 'secondary'"
                  class="text-xs"
                  :class="detailUser.plan.price > 0 ? 'bg-[#0A400C] text-white' : ''"
                >
                  {{ detailUser.plan.name }}
                </Badge>
              </div>

              <!-- Change Plan Dropdown -->
              <div class="pt-2 border-t border-border/40 space-y-2">
                <Label class="text-xs">Change Plan</Label>
                <div class="flex items-center gap-2">
                  <Select v-model="selectedNewPlan">
                    <SelectTrigger class="h-9 flex-1 text-xs">
                      <SelectValue :placeholder="detailUser.plan.name" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        v-for="p in adminStore.plans"
                        :key="p.id"
                        :value="p.name"
                      >
                        {{ p.name }} (${{ p.price }} / {{ p.billingInterval || 'month' }}){{ !p.isActive ? ' (Inactive)' : '' }}
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  <Button
                    size="sm"
                    class="h-9 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
                    :disabled="adminStore.isUpdating || selectedNewPlan === detailUser.plan.name"
                    @click="handlePlanUpdate"
                  >
                    <Loader2 v-if="adminStore.isUpdating" class="size-3.5 animate-spin mr-1" />
                    Apply
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <!-- Danger & Security Actions -->
          <div class="rounded-xl border border-destructive/20 bg-destructive/5 p-4 space-y-3 mt-auto">
            <h4 class="text-xs font-semibold uppercase tracking-wider text-destructive flex items-center gap-1.5">
              <AlertTriangle class="size-3.5" />
              Account Administration
            </h4>

            <div class="flex flex-col gap-2">
              <div v-if="isSelf" class="text-xs text-muted-foreground text-center py-1">
                Self-suspension and self-deletion are disabled on your active account.
              </div>
              <template v-else>
                <!-- Suspend / Reactivate Action with Confirmation Dialog -->
                <Dialog v-model:open="statusDialogOpen">
                  <DialogTrigger as-child>
                    <Button
                      variant="outline"
                      size="sm"
                      class="w-full justify-center h-9 text-xs"
                      :class="detailUser.status === 'ACTIVE' ? 'border-amber-500/40 text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/20' : 'border-emerald-500/40 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/20'"
                    >
                      <ShieldAlert v-if="detailUser.status === 'ACTIVE'" class="size-3.5 mr-1.5" />
                      <ShieldCheck v-else class="size-3.5 mr-1.5" />
                      {{ detailUser.status === 'ACTIVE' ? 'Suspend User Account' : 'Reactivate User Account' }}
                    </Button>
                  </DialogTrigger>
                  <DialogContent class="sm:max-w-[420px]">
                    <DialogHeader>
                      <DialogTitle>
                        {{ detailUser.status === 'ACTIVE' ? 'Suspend' : 'Reactivate' }} "{{ detailUser.name }}"?
                      </DialogTitle>
                      <DialogDescription class="text-xs">
                        <template v-if="detailUser.status === 'ACTIVE'">
                          Suspending this user will immediately revoke all active sessions and prevent them from logging into MenuGen Pro until reactivated.
                        </template>
                        <template v-else>
                          Reactivating this account will restore access and allow the user to log in again.
                        </template>
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter class="mt-3">
                      <Button variant="outline" size="sm" @click="statusDialogOpen = false">
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        :variant="detailUser.status === 'ACTIVE' ? 'destructive' : 'default'"
                        :disabled="adminStore.isUpdating"
                        @click="handleStatusUpdate"
                      >
                        <Loader2 v-if="adminStore.isUpdating" class="size-3.5 animate-spin mr-1" />
                        {{ detailUser.status === 'ACTIVE' ? 'Confirm Suspension' : 'Confirm Reactivation' }}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <!-- Delete User Action with AlertDialog (matching menu.vue pattern) -->
                <AlertDialog>
                  <AlertDialogTrigger as-child>
                    <Button
                      variant="destructive"
                      size="sm"
                      class="w-full justify-center h-9 text-xs gap-1.5"
                    >
                      <Trash2 class="size-3.5" />
                      Delete User
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete "{{ detailUser.name }}"?</AlertDialogTitle>
                      <AlertDialogDescription class="text-xs leading-relaxed">
                        Are you sure you want to delete this user? Their account will be soft-deleted, access revoked, and sessions terminated immediately.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        @click="handleDeleteUser"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </template>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>

    <!-- Dialog for Confirming Promotion to ADMIN -->
    <Dialog v-model:open="roleConfirmDialogOpen">
      <DialogContent class="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <AlertTriangle class="size-5" />
            Grant Super-Admin Access?
          </DialogTitle>
          <DialogDescription class="text-xs leading-relaxed mt-2">
            Are you sure you want to promote <strong>{{ detailUser?.name }}</strong> to <strong>ADMIN</strong>?
            <br /><br />
            This gives full platform administration permissions. Admin accounts lose access to restaurant workspaces (Menu, Invoices, QR Generator, and Menu Design). Active sessions will be refreshed.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter class="mt-3">
          <Button variant="outline" size="sm" @click="roleConfirmDialogOpen = false">
            Cancel
          </Button>
          <Button
            size="sm"
            class="bg-primary text-primary-foreground hover:bg-primary/90"
            :disabled="isChangingRole"
            @click="executeRoleChange"
          >
            <Loader2 v-if="isChangingRole" class="size-3.5 animate-spin mr-1" />
            Confirm Promotion
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- Create User Dialog -->
    <Dialog v-model:open="createDialogOpen">
      <DialogContent class="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2">
            <UserPlus class="size-5 text-primary" />
            Create User Account
          </DialogTitle>
          <DialogDescription class="text-xs">
            Add a new user directly to MenuGen Pro.
          </DialogDescription>
        </DialogHeader>

        <form @submit.prevent="handleCreateUser" class="space-y-4 py-2">
          <div class="space-y-1.5">
            <Label class="text-xs font-medium">Full Name</Label>
            <Input
              v-model="createForm.name"
              placeholder="e.g. Sokha Chan"
              class="h-9 text-xs"
              required
            />
          </div>

          <div class="space-y-1.5">
            <Label class="text-xs font-medium">Email Address</Label>
            <Input
              v-model="createForm.email"
              type="email"
              placeholder="e.g. sokha@example.com"
              class="h-9 text-xs"
              required
            />
          </div>

          <div class="space-y-1.5">
            <Label class="text-xs font-medium">Password</Label>
            <Input
              v-model="createForm.password"
              type="password"
              placeholder="Minimum 6 characters"
              class="h-9 text-xs"
              required
              minlength="6"
            />
          </div>

          <div class="space-y-1.5">
            <Label class="text-xs font-medium">Account Role</Label>
            <Select v-model="createForm.role">
              <SelectTrigger class="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USER">User</SelectItem>
                <SelectItem value="ADMIN">ADMIN</SelectItem>  
              </SelectContent>
            </Select>
          </div>

          <!-- Warning if Role is ADMIN -->
          <div
            v-if="createForm.role === 'ADMIN'"
            class="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300 space-y-1"
          >
            <div class="flex items-center gap-1.5 font-semibold">
              <AlertTriangle class="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>Super-Admin Access Warning</span>
            </div>
            <p class="leading-relaxed">
              Granting Super-Admin role provides full platform management access. Admin accounts do not have restaurant workspace features (Menu, Invoice Builder, QR Generator, and Menu Design).
            </p>
          </div>

          <!-- Optional restaurant name if USER -->
          <div v-if="createForm.role === 'USER'" class="space-y-1.5 pt-1">
            <div class="flex items-center justify-between">
              <Label class="text-xs font-medium">Restaurant Name</Label>
              <span class="text-[10px] text-muted-foreground uppercase">Optional</span>
            </div>
            <Input
              v-model="createForm.restaurantName"
              placeholder="e.g. Angkor Bistro (optional)"
              class="h-9 text-xs"
            />
            <p class="text-[11px] text-muted-foreground">
              If omitted, user can create their restaurant during their first login.
            </p>
          </div>

          <DialogFooter class="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              @click="createDialogOpen = false"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              class="bg-primary text-primary-foreground hover:bg-primary/90"
              :disabled="isCreatingUser"
            >
              <Loader2 v-if="isCreatingUser" class="size-3.5 animate-spin mr-1.5" />
              Create User
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <!-- ─── Plan Dialog (Create / Edit) ─────────────────────────────────── -->
    <Dialog v-model:open="planDialogOpen">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{{ isEditingPlan ? 'Edit Subscription Plan' : 'Create New Subscription Plan' }}</DialogTitle>
          <DialogDescription class="text-xs">
            {{ isEditingPlan ? 'Update plan rates, limits, and visibility.' : 'Add a new pricing tier and assign feature quotas.' }}
          </DialogDescription>
        </DialogHeader>

        <div class="space-y-4 py-2">
          <!-- Name -->
          <div class="space-y-1.5">
            <Label for="plan-name" class="text-xs">Plan Name <span class="text-destructive">*</span></Label>
            <Input
              id="plan-name"
              v-model="planForm.name"
              placeholder="e.g. Starter, Grow, Enterprise"
              class="h-9 text-xs"
            />
          </div>

          <!-- Price & Billing Interval -->
          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1.5">
              <Label for="plan-price" class="text-xs">Price ($ USD) <span class="text-destructive">*</span></Label>
              <Input
                id="plan-price"
                v-model.number="planForm.price"
                type="number"
                min="0"
                step="0.01"
                placeholder="0"
                class="h-9 text-xs"
              />
            </div>
            <div class="space-y-1.5">
              <Label for="plan-interval" class="text-xs">Billing Interval</Label>
              <Select v-model="planForm.billingInterval">
                <SelectTrigger id="plan-interval" class="h-9 text-xs">
                  <SelectValue placeholder="month" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="month">Monthly</SelectItem>
                  <SelectItem value="year">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <!-- Limits: maxMenuItems & maxBannerSlides -->
          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1.5">
              <Label for="plan-menu-items" class="text-xs">
                Max Menu Items
                <span class="text-[10px] text-muted-foreground font-normal">(-1 = unlimited)</span>
              </Label>
              <Input
                id="plan-menu-items"
                v-model.number="planForm.maxMenuItems"
                type="number"
                min="-1"
                placeholder="20"
                class="h-9 text-xs"
              />
            </div>
            <div class="space-y-1.5">
              <Label for="plan-banner-slides" class="text-xs">
                Max Banner Slides
                <span class="text-[10px] text-muted-foreground font-normal">(-1 = unlimited)</span>
              </Label>
              <Input
                id="plan-banner-slides"
                v-model.number="planForm.maxBannerSlides"
                type="number"
                min="-1"
                placeholder="3"
                class="h-9 text-xs"
              />
            </div>
          </div>

          <!-- Description -->
          <div class="space-y-1.5">
            <Label for="plan-description" class="text-xs">Description</Label>
            <Textarea
              id="plan-description"
              v-model="planForm.description"
              placeholder="Short description of this subscription plan..."
              rows="2"
              class="text-xs resize-none"
            />
          </div>

          <!-- Is Active Toggle -->
          <div class="flex items-center justify-between rounded-lg border border-border/60 p-3">
            <div class="space-y-0.5">
              <Label class="text-xs font-medium cursor-pointer">Active Plan</Label>
              <p class="text-[11px] text-muted-foreground">
                When active, tenants can be subscribed or upgraded to this tier.
              </p>
            </div>
            <Switch v-model:checked="planForm.isActive" />
          </div>

          <!-- POS Invoicing Feature Toggle -->
          <div class="flex items-center justify-between rounded-lg border border-border/60 p-3">
            <div class="space-y-0.5">
              <Label class="text-xs font-medium cursor-pointer">POS Invoicing</Label>
              <p class="text-[11px] text-muted-foreground">
                Enable POS invoice generation and receipt printing for this tier.
              </p>
            </div>
            <Switch v-model:checked="planForm.hasInvoicing" />
          </div>
        </div>

        <DialogFooter class="gap-2 sm:gap-0">
          <Button
            variant="outline"
            size="sm"
            class="h-9 text-xs"
            :disabled="isSavingPlan"
            @click="planDialogOpen = false"
          >
            Cancel
          </Button>
          <Button
            size="sm"
            class="h-9 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
            :disabled="isSavingPlan"
            @click="handleSavePlan"
          >
            <Loader2 v-if="isSavingPlan" class="size-3.5 animate-spin mr-1" />
            {{ isEditingPlan ? 'Save Changes' : 'Create Plan' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- ─── Delete Plan Alert Dialog ────────────────────────────────────── -->
    <AlertDialog v-model:open="deletePlanDialogOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Subscription Plan?</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to permanently remove <strong>{{ planToDelete?.name }}</strong>? This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel :disabled="isDeletingPlan">Cancel</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            :disabled="isDeletingPlan"
            @click="executeDeletePlan"
          >
            <Loader2 v-if="isDeletingPlan" class="size-3.5 animate-spin mr-1" />
            Delete Plan
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <!-- ─── Approve Upgrade Dialog ────────────────────────────────────────── -->
    <AlertDialog :open="approveConfirmDialogOpen" @update:open="(val) => approveConfirmDialogOpen = val">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle class="flex items-center gap-2">
            <CheckCircle2 class="size-5 text-primary" />
            <span>Approve Upgrade Request</span>
          </AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to approve the upgrade for
            <strong class="text-foreground">{{ requestToApprove?.user?.name }}</strong>
            ({{ requestToApprove?.restaurant?.name || 'Restaurant' }}) to the
            <strong class="text-primary">{{ requestToApprove?.requestedPlan?.name }}</strong> plan?
            This will immediately update the user's plan and entitlements.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel :disabled="isApprovingRequest">Cancel</AlertDialogCancel>
          <AlertDialogAction
            class="bg-primary text-primary-foreground hover:bg-primary/90"
            :disabled="isApprovingRequest"
            @click.prevent="executeApproveRequest"
          >
            {{ isApprovingRequest ? 'Approving...' : 'Confirm & Upgrade' }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <!-- ─── Reject Upgrade Dialog ─────────────────────────────────────────── -->
    <Dialog :open="rejectDialogOpen" @update:open="(val) => rejectDialogOpen = val">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle class="text-destructive flex items-center gap-2">
            <XCircle class="size-5 text-destructive" />
            <span>Reject Upgrade Request</span>
          </DialogTitle>
          <DialogDescription class="text-xs text-muted-foreground">
            Decline this upgrade request for
            <strong class="text-foreground">{{ requestToReject?.user?.name }}</strong>.
            You may optionally specify a reason for the rejection.
          </DialogDescription>
        </DialogHeader>

        <div class="space-y-2 py-2">
          <Label for="reject-note" class="text-xs font-medium">Rejection Reason (Optional)</Label>
          <Textarea
            id="reject-note"
            v-model="rejectNote"
            placeholder="e.g., Payment verification failed or tenant requested cancellation..."
            rows="3"
            class="text-xs resize-none"
          />
        </div>

        <DialogFooter>
          <Button variant="ghost" size="sm" class="text-xs" :disabled="isRejectingRequest" @click="rejectDialogOpen = false">
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            class="text-xs"
            :disabled="isRejectingRequest"
            @click="executeRejectRequest"
          >
            {{ isRejectingRequest ? 'Rejecting...' : 'Reject Request' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { toast } from 'vue-sonner'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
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
import {
  Users,
  CreditCard,
  UserPlus,
  ShieldCheck,
  ShieldAlert,
  Search,
  RefreshCw,
  Eye,
  Trash2,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Store,
  Mail,
  Phone,
  AlertTriangle,
  Loader2,
  Pencil,
  Plus,
  Layers,
  ArrowUpCircle,
  CheckCircle2,
  XCircle,
  Clock,
  QrCode,
} from '@lucide/vue'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useAdminStore } from '@/stores/admin'
import { useAuthStore } from '@/stores/auth'
import type { UserRole } from '@/types/auth'
import type { Plan, AdminUpgradeRequest } from '@/types/admin'

const adminStore = useAdminStore()
const authStore = useAuthStore()

const activeTab = ref<'users' | 'plans' | 'requests'>('users')
const searchQueryInput = ref('')
const selectedNewPlan = ref('Starter')
const statusDialogOpen = ref(false)

// Plan Management Dialog State
const planDialogOpen = ref(false)
const isEditingPlan = ref(false)
const editingPlanId = ref<string | null>(null)
const isSavingPlan = ref(false)
const deletePlanDialogOpen = ref(false)
const planToDelete = ref<Plan | null>(null)
const isDeletingPlan = ref(false)

// Upgrade Requests State
const selectedRequestStatus = ref('all')
const isApprovingRequest = ref(false)
const isRejectingRequest = ref(false)
const rejectNote = ref('')
const rejectDialogOpen = ref(false)
const requestToReject = ref<AdminUpgradeRequest | null>(null)
const approveConfirmDialogOpen = ref(false)
const requestToApprove = ref<AdminUpgradeRequest | null>(null)

const planForm = ref({
  name: '',
  price: 0,
  billingInterval: 'month',
  description: '',
  maxMenuItems: 20,
  maxBannerSlides: 3,
  isActive: true,
  hasInvoicing: true,
})

const detailUser = computed(() => adminStore.selectedUserDetail)
const isSelf = computed(() => !!detailUser.value && detailUser.value.id === authStore.user?.id)

// Edit Profile state
const editName = ref('')
const editEmail = ref('')
const editPhone = ref('')
const isSavingProfile = ref(false)

// Role Change state
const selectedRole = ref<UserRole>('USER')
const roleConfirmDialogOpen = ref(false)
const isChangingRole = ref(false)

// Create User state
const createDialogOpen = ref(false)
const isCreatingUser = ref(false)
const createForm = ref({
  name: '',
  email: '',
  password: '',
  role: 'USER' as UserRole,
  restaurantName: '',
})

const hasActiveFilters = computed(() => {
  return (
    !!adminStore.searchQuery ||
    (!!adminStore.selectedPlan && adminStore.selectedPlan !== 'all') ||
    (!!adminStore.selectedStatus && adminStore.selectedStatus !== 'all') ||
    (!!adminStore.selectedRole && adminStore.selectedRole !== 'all')
  )
})

const hasProfileChanges = computed(() => {
  if (!detailUser.value) return false
  return (
    editName.value.trim() !== (detailUser.value.name || '').trim() ||
    editEmail.value.trim().toLowerCase() !== (detailUser.value.email || '').trim().toLowerCase() ||
    editPhone.value.trim() !== (detailUser.value.phone || '').trim()
  )
})

const paginationStart = computed(() => {
  if (adminStore.total === 0) return 0
  return (adminStore.page - 1) * adminStore.limit + 1
})

const paginationEnd = computed(() => {
  return Math.min(adminStore.page * adminStore.limit, adminStore.total)
})

watch(
  () => detailUser.value,
  (user) => {
    if (user) {
      if (user.plan?.name) {
        selectedNewPlan.value = user.plan.name
      }
      editName.value = user.name || ''
      editEmail.value = user.email || ''
      editPhone.value = user.phone || ''
      selectedRole.value = user.role
    }
  },
  { immediate: true },
)

function getInitials(name: string): string {
  if (!name) return 'U'
  return name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function handleSearch() {
  adminStore.searchQuery = searchQueryInput.value.trim()
  adminStore.loadUsers(1)
}

function handleFilterChange() {
  adminStore.loadUsers(1)
}

function resetFilters() {
  searchQueryInput.value = ''
  adminStore.searchQuery = ''
  adminStore.selectedPlan = 'all'
  adminStore.selectedStatus = 'all'
  adminStore.selectedRole = 'all'
  adminStore.loadUsers(1)
}

function changePage(newPage: number) {
  adminStore.loadUsers(newPage)
}

function refreshData() {
  adminStore.loadSummary()
  adminStore.loadUsers()
  adminStore.loadPlans()
  adminStore.loadUpgradeRequests(selectedRequestStatus.value === 'all' ? undefined : selectedRequestStatus.value)
  toast.success('Dashboard data refreshed')
}

function openCreateUserDialog() {
  createForm.value = {
    name: '',
    email: '',
    password: '',
    role: 'USER',
    restaurantName: '',
  }
  createDialogOpen.value = true
}

async function handleCreateUser() {
  if (!createForm.value.name.trim() || !createForm.value.email.trim() || !createForm.value.password) {
    toast.error('Please fill in all required fields')
    return
  }
  if (createForm.value.password.length < 6) {
    toast.error('Password must be at least 6 characters')
    return
  }

  isCreatingUser.value = true
  try {
    await adminStore.createUser({
      name: createForm.value.name.trim(),
      email: createForm.value.email.trim(),
      password: createForm.value.password,
      role: createForm.value.role,
      restaurantName:
        createForm.value.role === 'USER' && createForm.value.restaurantName.trim()
          ? createForm.value.restaurantName.trim()
          : undefined,
    })
    createDialogOpen.value = false
    toast.success(`User "${createForm.value.name}" created successfully`)
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Failed to create user')
  } finally {
    isCreatingUser.value = false
  }
}

async function handleSaveProfile() {
  if (!detailUser.value) return
  if (!editName.value.trim() || !editEmail.value.trim()) {
    toast.error('Name and email are required')
    return
  }
  isSavingProfile.value = true
  try {
    await adminStore.updateUser(detailUser.value.id, {
      name: editName.value.trim(),
      email: editEmail.value.trim(),
      phone: editPhone.value.trim() || undefined,
    })
    toast.success('User profile updated successfully')
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Failed to update user profile')
  } finally {
    isSavingProfile.value = false
  }
}

function handleRoleChangeRequest() {
  if (!detailUser.value) return
  if (selectedRole.value === detailUser.value.role) return

  if (selectedRole.value === 'ADMIN') {
    roleConfirmDialogOpen.value = true
  } else {
    executeRoleChange()
  }
}

async function executeRoleChange() {
  if (!detailUser.value) return
  isChangingRole.value = true
  try {
    await adminStore.changeRole(detailUser.value.id, selectedRole.value)
    roleConfirmDialogOpen.value = false
    toast.success(`Role updated to ${selectedRole.value}`)
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Failed to update role')
  } finally {
    isChangingRole.value = false
  }
}

async function handlePlanUpdate() {
  if (!detailUser.value) return
  const newPlan = selectedNewPlan.value
  try {
    await adminStore.changePlan(detailUser.value.id, newPlan)
    toast.success(`Plan updated to ${newPlan}`)
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Failed to update plan')
  }
}

async function handleStatusUpdate() {
  if (!detailUser.value) return
  const newStatus = detailUser.value.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
  try {
    await adminStore.changeStatus(detailUser.value.id, newStatus)
    statusDialogOpen.value = false
    toast.success(
      newStatus === 'SUSPENDED'
        ? `User account suspended.`
        : `User account reactivated.`,
    )
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Failed to update user status')
  }
}

async function handleDeleteUser() {
  if (!detailUser.value) return
  const name = detailUser.value.name
  try {
    await adminStore.removeUser(detailUser.value.id)
    toast.success(`User "${name}" has been deleted`)
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Failed to delete user')
  }
}

const plansBreakdownSubtitle = computed(() => {
  if (!adminStore.plans.length) return 'Subscription tiers'
  return adminStore.plans
    .filter((p) => p.isActive)
    .map((p) => `${p.name} ($${p.price}/${p.billingInterval === 'year' ? 'yr' : 'mo'})`)
    .join(' • ')
})

function openCreatePlanDialog() {
  isEditingPlan.value = false
  editingPlanId.value = null
  planForm.value = {
    name: '',
    price: 0,
    billingInterval: 'month',
    description: '',
    maxMenuItems: 20,
    maxBannerSlides: 3,
    isActive: true,
    hasInvoicing: true,
  }
  planDialogOpen.value = true
}

function openEditPlanDialog(plan: Plan) {
  isEditingPlan.value = true
  editingPlanId.value = plan.id
  planForm.value = {
    name: plan.name,
    price: plan.price,
    billingInterval: plan.billingInterval || 'month',
    description: plan.description || '',
    maxMenuItems: plan.maxMenuItems,
    maxBannerSlides: plan.maxBannerSlides,
    isActive: plan.isActive,
    hasInvoicing: plan.hasInvoicing ?? true,
  }
  planDialogOpen.value = true
}

async function handleSavePlan() {
  if (!planForm.value.name.trim()) {
    toast.error('Plan name is required')
    return
  }
  if (planForm.value.price < 0) {
    toast.error('Price cannot be negative')
    return
  }

  isSavingPlan.value = true
  try {
    if (isEditingPlan.value && editingPlanId.value) {
      await adminStore.updatePlan(editingPlanId.value, {
        name: planForm.value.name.trim(),
        price: Number(planForm.value.price),
        billingInterval: planForm.value.billingInterval,
        description: planForm.value.description.trim() || undefined,
        maxMenuItems: Number(planForm.value.maxMenuItems),
        maxBannerSlides: Number(planForm.value.maxBannerSlides),
        isActive: planForm.value.isActive,
        hasInvoicing: planForm.value.hasInvoicing,
      })
      toast.success(`Plan "${planForm.value.name}" updated successfully`)
    } else {
      await adminStore.createPlan({
        name: planForm.value.name.trim(),
        price: Number(planForm.value.price),
        billingInterval: planForm.value.billingInterval,
        description: planForm.value.description.trim() || undefined,
        maxMenuItems: Number(planForm.value.maxMenuItems),
        maxBannerSlides: Number(planForm.value.maxBannerSlides),
        isActive: planForm.value.isActive,
        hasInvoicing: planForm.value.hasInvoicing,
      })
      toast.success(`Plan "${planForm.value.name}" created successfully`)
    }
    planDialogOpen.value = false
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Failed to save plan')
  } finally {
    isSavingPlan.value = false
  }
}

async function handleTogglePlanActive(plan: Plan) {
  const newActiveState = !plan.isActive
  try {
    await adminStore.updatePlan(plan.id, { isActive: newActiveState })
    toast.success(`Plan "${plan.name}" ${newActiveState ? 'activated' : 'deactivated'}`)
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Failed to update plan status')
  }
}

function confirmDeletePlan(plan: Plan) {
  planToDelete.value = plan
  deletePlanDialogOpen.value = true
}

async function executeDeletePlan() {
  if (!planToDelete.value) return
  isDeletingPlan.value = true
  try {
    await adminStore.deletePlan(planToDelete.value.id)
    toast.success(`Plan "${planToDelete.value.name}" deleted successfully`)
    deletePlanDialogOpen.value = false
  } catch (err: any) {
    toast.error(err?.response?.data?.message || 'Failed to delete plan')
  } finally {
    isDeletingPlan.value = false
  }
}

// ─── Upgrade Requests Action Handlers ────────────────────────────────────────
function handleRequestStatusFilter(status?: any) {
  const s = typeof status === 'string' ? status : String(status || '')
  adminStore.loadUpgradeRequests(s === 'all' || !s ? undefined : s)
}

function confirmApproveRequest(req: AdminUpgradeRequest) {
  requestToApprove.value = req
  approveConfirmDialogOpen.value = true
}

async function executeApproveRequest() {
  if (!requestToApprove.value) return
  isApprovingRequest.value = true
  try {
    await adminStore.approveUpgrade(requestToApprove.value.id)
    toast.success(
      `Successfully approved upgrade for ${requestToApprove.value.user.name} to ${requestToApprove.value.requestedPlan.name} plan.`,
    )
    approveConfirmDialogOpen.value = false
  } catch (err: any) {
    toast.error('Failed to approve upgrade request', {
      description: err?.response?.data?.message || err.message,
    })
  } finally {
    isApprovingRequest.value = false
  }
}

function confirmRejectRequest(req: AdminUpgradeRequest) {
  requestToReject.value = req
  rejectNote.value = ''
  rejectDialogOpen.value = true
}

async function executeRejectRequest() {
  if (!requestToReject.value) return
  isRejectingRequest.value = true
  try {
    await adminStore.rejectUpgrade(requestToReject.value.id, rejectNote.value)
    toast.success(`Upgrade request for ${requestToReject.value.user.name} rejected.`)
    rejectDialogOpen.value = false
  } catch (err: any) {
    toast.error('Failed to reject upgrade request', {
      description: err?.response?.data?.message || err.message,
    })
  } finally {
    isRejectingRequest.value = false
  }
}

onMounted(() => {
  adminStore.loadSummary()
  adminStore.loadPlans()
  adminStore.loadUsers()
  adminStore.loadUpgradeRequests()
})
</script>
