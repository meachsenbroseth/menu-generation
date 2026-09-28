<!-- views/LandingView.vue -->
<template>
  <div
    class="landing-page min-h-screen bg-background text-foreground flex flex-col selection:bg-primary/20 selection:text-primary scroll-smooth"
    :lang="currentLang"
    :class="{ 'font-khmer': currentLang === 'km' }"
  >
    <!-- ─── 1. Top Navigation Bar ─────────────────────────────────────────── -->
    <header class="sticky top-0 z-50 w-full border-b border-border/80 bg-background/90 backdrop-blur-md transition-all">
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <!-- Left: Logo & Brand -->
        <router-link to="/" class="flex items-center gap-3 transition hover:opacity-90">
          <div class="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/20 ring-2 ring-primary/20">
            <Store class="size-5" />
          </div>
          <div class="flex flex-col">
            <div class="flex items-center gap-1.5">
              <span class="font-bold text-base sm:text-lg tracking-tight text-foreground">MenuGen Pro</span>
              <Badge variant="outline" class="hidden sm:inline-flex text-[10px] px-1.5 py-0 font-medium border-primary/30 text-primary bg-primary/5">
                Cambodia
              </Badge>
            </div>
            <span class="text-[11px] text-muted-foreground -mt-1 hidden sm:block">Digital Menu & QR Platform</span>
          </div>
        </router-link>

        <!-- Center: Desktop Navigation Links -->
        <nav class="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
          <a href="#features" class="transition hover:text-foreground">
            {{ currentLang === 'en' ? 'Features' : 'លក្ខណៈពិសេស' }}
          </a>
          <a href="#how-it-works" class="transition hover:text-foreground">
            {{ currentLang === 'en' ? 'How it Works' : 'របៀបដំណើរការ' }}
          </a>
          <a href="#pricing" class="transition hover:text-foreground">
            {{ currentLang === 'en' ? 'Pricing' : 'តម្លៃសេវា' }}
          </a>
          <router-link
            to="/m/demo"
            class="transition hover:text-foreground flex items-center gap-1"
            @click="trackCtaClick('demo_menu', 'header_nav')"
          >
            <span>{{ currentLang === 'en' ? 'Demo Menu' : 'ម៉ឺនុយគំរូ' }}</span>
            <ExternalLink class="size-3.5 text-muted-foreground/70" />
          </router-link>
        </nav>

        <!-- Right: Language Toggle & Auth Actions -->
        <div class="flex items-center gap-2.5 sm:gap-3">
          <!-- Language Toggle Button -->
          <LanguageSwitcher variant="compact" />

          <!-- Guest vs Authenticated Actions -->
          <template v-if="authStore.isAuthenticated">
            <Button as-child size="sm" class="h-9 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm gap-1.5 font-medium">
              <router-link to="/dashboard">
                <LayoutDashboard class="size-4" />
                <span class="hidden sm:inline">{{ currentLang === 'en' ? 'Go to Dashboard' : 'ផ្ទាំងគ្រប់គ្រង' }}</span>
                <span class="sm:hidden">{{ currentLang === 'en' ? 'Dashboard' : 'ផ្ទាំង' }}</span>
              </router-link>
            </Button>
          </template>
          <template v-else>
            <router-link
              to="/login"
              class="hidden sm:inline-flex text-sm font-medium text-foreground/80 hover:text-foreground px-2 py-1.5 transition"
              @click="trackCtaClick('login', 'header')"
            >
              {{ currentLang === 'en' ? 'Log in' : 'ចូលគណនី' }}
            </router-link>
            <Button as-child size="sm" class="h-9 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm font-medium">
              <router-link to="/register" @click="trackCtaClick('get_started', 'header')">
                {{ currentLang === 'en' ? 'Get Started' : 'ចុះឈ្មោះឥតគិតថ្លៃ' }}
              </router-link>
            </Button>
          </template>
        </div>
      </div>
    </header>

    <!-- ─── Main Content Area ──────────────────────────────────────────────── -->
    <main class="flex-1">
      <!-- ─── 2. Hero Section ───────────────────────────────────────────────── -->
      <section class="relative overflow-hidden py-14 md:py-20 lg:py-28 border-b border-border/40 bg-gradient-to-b from-muted/30 via-background to-background">
      <!-- Subtle Decorative Background Circles -->
      <div class="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 blur-3xl rounded-full" />

      <div class="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          <!-- Hero Left: Text & CTAs -->
          <div class="lg:col-span-7 flex flex-col items-start text-left space-y-6">
            <!-- Pill Badge -->
            <Badge
              variant="outline"
              class="px-3.5 py-1 rounded-full text-xs font-medium border-primary/30 bg-primary/5 text-primary gap-2 shadow-xs"
            >
              <Sparkles class="size-3.5 text-primary animate-pulse" />
              <span>
                {{ currentLang === 'en' ? 'Smart Digital Menus for Cambodian Restaurants' : 'វេទិកាម៉ឺនុយឌីជីថលឆ្លាតវៃសម្រាប់ភោជនីយដ្ឋានកម្ពុជា' }}
              </span>
            </Badge>

            <!-- Large Bilingual Headline (Stacked EN/KH) -->
            <div class="space-y-3">
              <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.15]">
                {{ currentLang === 'en' ? 'Modernize Your Restaurant Menu with Smart QR Codes' : 'ធ្វើឱ្យម៉ឺនុយភោជនីយដ្ឋានរបស់អ្នកកាន់តែទំនើបជាមួយ QR Code' }}
              </h1>
              <p class="text-xl sm:text-2xl font-semibold text-primary tracking-tight leading-snug">
                {{ currentLang === 'en' ? 'ធ្វើឱ្យម៉ឺនុយភោជនីយដ្ឋានរបស់អ្នកកាន់តែទំនើបជាមួយ QR Code ឆ្លាតវៃ' : 'Modernize Your Restaurant Menu with Smart QR Codes' }}
              </p>
            </div>

            <!-- Supporting Paragraph -->
            <p class="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
              {{ currentLang === 'en'
                ? 'Effortlessly organize your food items, generate print-ready table QR codes, and delight diners with an instant bilingual digital menu featuring dual USD and KHR pricing — no app download required.'
                : 'គ្រប់គ្រងមុខម្ហូបយ៉ាងងាយស្រួល បង្កើត និងបោះពុម្ព QR Code តាមតុបានរហ័ស ផ្តល់ជូនអតិថិជននូវម៉ឺនុយឌីជីថលពីរភាសា (ខ្មែរ/អង់គ្លេស) និងតម្លៃជាប្រាក់ដុល្លារ/រៀល ដោយមិនចាំបាច់ទាញយកកម្មវិធីឡើយ។' }}
            </p>

            <!-- Two CTAs -->
            <div class="flex flex-wrap items-center gap-3.5 pt-2 w-full sm:w-auto">
              <Button as-child size="lg" class="h-12 px-6 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/20 font-medium text-base">
                <router-link
                  :to="authStore.isAuthenticated ? '/dashboard' : '/register'"
                  @click="trackCtaClick(authStore.isAuthenticated ? 'go_to_dashboard' : 'get_started_free', 'hero')"
                >
                  <span>{{ currentLang === 'en' ? 'Get Started Free' : 'ចាប់ផ្តើមដោយឥតគិតថ្លៃ' }}</span>
                  <ArrowRight class="ml-2 size-4" />
                </router-link>
              </Button>

              <Button as-child variant="outline" size="lg" class="h-12 px-6 rounded-xl border-border hover:bg-muted/60 font-medium text-base">
                <a href="#features" @click="trackCtaClick('explore_features', 'hero')">
                  <span>{{ currentLang === 'en' ? 'Explore Features' : 'មើលលក្ខណៈពិសេស' }}</span>
                </a>
              </Button>
            </div>

            <!-- Trust Highlights Row -->
            <div class="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-muted-foreground font-medium border-t border-border/50 w-full">
              <div class="flex items-center gap-1.5">
                <Check class="size-4 text-primary shrink-0" />
                <span>{{ currentLang === 'en' ? 'Dual USD & KHR Pricing' : 'តម្លៃដុល្លារ ($) និងរៀល (៛)' }}</span>
              </div>
              <div class="flex items-center gap-1.5">
                <Check class="size-4 text-primary shrink-0" />
                <span>{{ currentLang === 'en' ? 'Batch QR (1–50 Tables)' : 'បោះពុម្ព QR ពីតុ ១ ដល់ ៥០' }}</span>
              </div>
              <div class="flex items-center gap-1.5">
                <Check class="size-4 text-primary shrink-0" />
                <span>{{ currentLang === 'en' ? 'Instant Mobile Browsing' : 'ស្កេនមើលភ្លាមៗលើទូរស័ព្ទ' }}</span>
              </div>
            </div>
          </div>

          <!-- Hero Right: Stylized Pure-Tailwind Interactive Mockup -->
          <div class="lg:col-span-5 flex justify-center relative">
            <!-- Glowing Accent Background -->
            <div class="absolute -inset-4 bg-gradient-to-tr from-primary/20 to-emerald-500/10 rounded-3xl blur-2xl -z-10 opacity-70" />

            <!-- Stylized Mobile Menu Frame -->
            <div class="w-full max-w-sm rounded-[2.5rem] border-4 border-foreground/10 bg-card p-3 shadow-2xl ring-1 ring-border/80">
              <div class="rounded-[2rem] border border-border/80 bg-background overflow-hidden flex flex-col">
                <!-- Mobile Mockup Header / Notch -->
                <div class="bg-muted/40 px-4 py-2 border-b border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span class="font-medium text-foreground">9:41</span>
                  <div class="h-3 w-16 bg-muted-foreground/30 rounded-full" />
                  <div class="flex items-center gap-1">
                    <span class="font-bold">5G</span>
                  </div>
                </div>

                <!-- Mockup Restaurant Header -->
                <div class="p-4 border-b border-border/60 bg-gradient-to-b from-primary/5 to-transparent">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-2.5">
                      <div class="size-9 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-xs">
                        <Store class="size-4" />
                      </div>
                      <div>
                        <p class="font-bold text-sm text-foreground leading-tight">Mekong Bistro</p>
                        <p class="text-[11px] text-muted-foreground">ភោជនីយដ្ឋាន មេគង្គ • Table 08</p>
                      </div>
                    </div>
                    <Badge variant="outline" class="text-[10px] border-emerald-500/30 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40">
                      Open
                    </Badge>
                  </div>

                  <!-- Mockup Category Tabs -->
                  <div class="flex gap-1.5 mt-3 text-xs overflow-x-auto pb-1 scrollbar-none">
                    <span class="px-2.5 py-1 rounded-full bg-primary text-primary-foreground font-medium text-[11px]">All / ទាំងអស់</span>
                    <span class="px-2.5 py-1 rounded-full bg-muted text-muted-foreground font-medium text-[11px]">Mains / ម្ហូប</span>
                    <span class="px-2.5 py-1 rounded-full bg-muted text-muted-foreground font-medium text-[11px]">Drinks / ភេសជ្ជៈ</span>
                  </div>
                </div>

                <!-- Mockup Menu Items Preview Grid -->
                <div class="p-3.5 space-y-2.5 bg-muted/20">
                  <!-- Mockup Item 1 -->
                  <div class="rounded-xl border border-border/80 bg-card p-2.5 flex items-center gap-3 shadow-xs">
                    <div class="size-14 rounded-lg bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-950 dark:to-amber-900 flex items-center justify-center text-amber-700 shrink-0">
                      <UtensilsCrossed class="size-6 opacity-80" />
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="flex items-center gap-1.5">
                        <span class="font-bold text-xs truncate">Fish Amok / អាម៉ុកត្រី</span>
                        <span class="text-[9px] bg-primary/10 text-primary font-semibold px-1 rounded">Chef</span>
                      </div>
                      <p class="text-[10px] text-muted-foreground truncate">Steamed fish curry with coconut & kroeung</p>
                      <div class="flex items-center gap-2 mt-1">
                        <span class="font-bold text-xs text-primary">$6.50</span>
                        <span class="text-[10px] text-muted-foreground font-medium">26,000 KHR</span>
                      </div>
                    </div>
                  </div>

                  <!-- Mockup Item 2 -->
                  <div class="rounded-xl border border-border/80 bg-card p-2.5 flex items-center gap-3 shadow-xs">
                    <div class="size-14 rounded-lg bg-gradient-to-br from-orange-100 to-amber-100 dark:from-orange-950 dark:to-amber-950 flex items-center justify-center text-orange-700 shrink-0">
                      <Coffee class="size-6 opacity-80" />
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="flex items-center gap-1.5">
                        <span class="font-bold text-xs truncate">Khmer Coffee / កាហ្វេទឹកដោះគោ</span>
                        <span class="text-[9px] bg-emerald-500/10 text-emerald-600 font-semibold px-1 rounded">Popular</span>
                      </div>
                      <p class="text-[10px] text-muted-foreground truncate">Dark roasted beans with sweet condensed milk</p>
                      <div class="flex items-center gap-2 mt-1">
                        <span class="font-bold text-xs text-primary">$2.00</span>
                        <span class="text-[10px] text-muted-foreground font-medium">8,000 KHR</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Mockup Bottom Footer Bar -->
                <div class="p-2.5 bg-background border-t border-border/60 flex items-center justify-between text-[11px]">
                  <span class="text-muted-foreground">Powered by MenuGen Pro</span>
                  <span class="text-primary font-semibold flex items-center gap-1">
                    <QrCode class="size-3" />
                    Table 08
                  </span>
                </div>
              </div>
            </div>

            <!-- Floating Notification Badge 1: Table QR Connected -->
            <div class="absolute -bottom-4 -left-4 sm:-left-8 rounded-2xl border border-border/80 bg-card/95 p-3 shadow-xl backdrop-blur-md flex items-center gap-3">
              <div class="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <QrCode class="size-5" />
              </div>
              <div class="text-left pr-2">
                <div class="flex items-center gap-1.5">
                  <span class="size-2 rounded-full bg-emerald-500 animate-ping" />
                  <p class="font-bold text-xs text-foreground">Table 08 • QR Active</p>
                </div>
                <p class="text-[11px] text-muted-foreground">Direct scan to live menu</p>
              </div>
            </div>

            <!-- Floating Notification Badge 2: Instant Dual Currency Sync -->
            <div class="hidden sm:flex absolute -top-3 -right-4 rounded-2xl border border-border/80 bg-card/95 px-3.5 py-2 shadow-lg backdrop-blur-md items-center gap-2">
              <span class="flex size-6 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 text-xs font-bold">
                ៛
              </span>
              <p class="text-xs font-semibold text-foreground">USD + KHR Auto Sync</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ─── 3. Features Section ───────────────────────────────────────────── -->
    <section id="features" class="py-16 md:py-24 border-b border-border/40 bg-muted/20">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <!-- Section Header -->
        <div class="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <Badge variant="outline" class="px-3 py-0.5 rounded-full text-xs font-medium border-primary/30 text-primary bg-primary/5">
            {{ currentLang === 'en' ? 'Core Platform Capabilities' : 'មុខងារស្នូលរបស់ប្រព័ន្ធ' }}
          </Badge>
          <h2 class="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-foreground">
            {{ currentLang === 'en' ? 'Smart Solutions for Your Kitchen' : 'ដំណោះស្រាយឆ្លាតវៃសម្រាប់ភោជនីយដ្ឋានរបស់អ្នក' }}
          </h2>
          <p class="text-base text-muted-foreground leading-relaxed">
            {{ currentLang === 'en'
              ? 'Everything Cambodian restaurant owners need to manage dishes, print table QR codes, and delight customers with seamless mobile menus.'
              : 'អ្វីគ្រប់យ៉ាងដែលម្ចាស់ភោជនីយដ្ឋានត្រូវការ ដើម្បីគ្រប់គ្រងមុខម្ហូប បោះពុម្ព QR Code តាមតុ និងផ្ដល់បទពិសោធន៍ដ៏ល្អបំផុតដល់អតិថិជន។' }}
          </p>
        </div>

        <!-- 3-Column Feature Cards Grid -->
        <div class="grid md:grid-cols-3 gap-6 lg:gap-8">
          <!-- Feature 1: Menu Management -->
          <Card class="border-border/80 bg-card hover:border-primary/40 hover:shadow-lg transition-all duration-300 rounded-2xl">
            <CardHeader class="space-y-4">
              <div class="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-xs ring-1 ring-primary/20">
                <UtensilsCrossed class="size-6" />
              </div>
              <div class="space-y-1">
                <CardTitle class="text-xl font-bold text-foreground">
                  {{ currentLang === 'en' ? 'Visual Menu Management' : 'ការគ្រប់គ្រងមុខម្ហូប' }}
                </CardTitle>
                <p class="text-xs font-semibold text-primary">
                  {{ currentLang === 'en' ? 'ការគ្រប់គ្រងមុខម្ហូបយ៉ាងងាយស្រួល' : 'Visual Menu Management' }}
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <p class="text-sm text-muted-foreground leading-relaxed">
                {{ currentLang === 'en'
                  ? 'Organize dishes into custom categories, upload appetizing food photos, and set dual pricing in both US Dollars ($) and Khmer Riel (៛) with live updates.'
                  : 'រៀបចំមុខម្ហូបតាមផ្នែកនីមួយៗ ដាក់រូបភាពម្ហូបដ៏ទាក់ទាញ និងកំណត់តម្លៃជាដុល្លារ ($) និងរៀល (៛) ជាមួយនឹងការកែប្រែបានភ្លាមៗដោយគ្មានការរង់ចាំ។' }}
              </p>
            </CardContent>
          </Card>

          <!-- Feature 2: Table QR Generator -->
          <Card class="border-border/80 bg-card hover:border-primary/40 hover:shadow-lg transition-all duration-300 rounded-2xl">
            <CardHeader class="space-y-4">
              <div class="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-xs ring-1 ring-primary/20">
                <QrCode class="size-6" />
              </div>
              <div class="space-y-1">
                <CardTitle class="text-xl font-bold text-foreground">
                  {{ currentLang === 'en' ? 'Batch Table QR Codes' : 'បង្កើត QR Code តាមតុ' }}
                </CardTitle>
                <p class="text-xs font-semibold text-primary">
                  {{ currentLang === 'en' ? 'បង្កើត QR Code តាមតុយ៉ាងរហ័ស' : 'Custom Table QR Codes' }}
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <p class="text-sm text-muted-foreground leading-relaxed">
                {{ currentLang === 'en'
                  ? 'Generate crisp, print-ready QR codes for 1 to 50 tables at once. Personalize table numbers, export high-resolution PNGs, and print table tent cards in minutes.'
                  : 'បង្កើត QR Code សម្រាប់តុពីលេខ ១ ដល់ ៥០ ក្នុងពេលតែមួយបានយ៉ាងច្បាស់ល្អ អាចទាញយកជារូបភាព PNG កម្រិតច្បាស់សម្រាប់បោះពុម្ពដាក់លើតុភ្លាមៗ។' }}
              </p>
            </CardContent>
          </Card>

          <!-- Feature 3: Customer Mobile Menu -->
          <Card class="border-border/80 bg-card hover:border-primary/40 hover:shadow-lg transition-all duration-300 rounded-2xl">
            <CardHeader class="space-y-4">
              <div class="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-xs ring-1 ring-primary/20">
                <Smartphone class="size-6" />
              </div>
              <div class="space-y-1">
                <CardTitle class="text-xl font-bold text-foreground">
                  {{ currentLang === 'en' ? 'Customer Mobile Menu' : 'ម៉ឺនុយឌីជីថលលើទូរស័ព្ទ' }}
                </CardTitle>
                <p class="text-xs font-semibold text-primary">
                  {{ currentLang === 'en' ? 'ម៉ឺនុយឌីជីថលលើទូរស័ព្ទដៃរបស់ភ្ញៀវ' : 'Instant Customer Browsing' }}
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <p class="text-sm text-muted-foreground leading-relaxed">
                {{ currentLang === 'en'
                  ? 'Diners scan to browse a fast, responsive web menu at /m/:slug. Features sticky category navigation, bilingual dish titles, dish badges, and zero app download required.'
                  : 'ភ្ញៀវគ្រាន់តែស្កេន QR Code ដើម្បីមើលម៉ឺនុយលើទូរស័ព្ទដៃបានភ្លាមៗ ងាយស្រួលរើសមុខម្ហូបតាមប្រភេទ មានពីរភាសា និងមិនចាំបាច់ដំឡើង App ឡើយ។' }}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>

    <!-- ─── 4. How It Works Section ───────────────────────────────────────── -->
    <section id="how-it-works" class="py-16 md:py-24 border-b border-border/40 bg-background">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <Badge variant="outline" class="px-3 py-0.5 rounded-full text-xs font-medium border-primary/30 text-primary bg-primary/5">
            {{ currentLang === 'en' ? 'Simple 3-Step Setup' : 'ងាយស្រួលត្រឹមតែ ៣ ជំហាន' }}
          </Badge>
          <h2 class="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-foreground">
            {{ currentLang === 'en' ? 'From Sign-Up to Printed QR in Minutes' : 'ពីការចុះឈ្មោះរហូតដល់ការបោះពុម្ព QR Code ក្នុងប៉ុន្មាននាទី' }}
          </h2>
          <p class="text-base text-muted-foreground">
            {{ currentLang === 'en' ? 'No complicated POS hardware or lengthy training needed.' : 'មិនត្រូវការឧបករណ៍ស្មុគស្មាញ ឬការបណ្តុះបណ្តាលពិបាកឡើយ។' }}
          </p>
        </div>

        <div class="grid md:grid-cols-3 gap-8 relative">
          <!-- Step 1 -->
          <div class="flex flex-col items-center text-center space-y-3 p-4">
            <div class="size-14 rounded-2xl bg-primary text-primary-foreground font-extrabold text-xl flex items-center justify-center shadow-md shadow-primary/20">
              1
            </div>
            <h3 class="text-lg font-bold text-foreground">
              {{ currentLang === 'en' ? 'Create Your Menu' : '១. បង្កើតមុខម្ហូបរបស់អ្នក' }}
            </h3>
            <p class="text-sm text-muted-foreground leading-relaxed">
              {{ currentLang === 'en'
                ? 'Add your categories, dish photos, English/Khmer descriptions, and set dual USD & KHR prices.'
                : 'បញ្ចូលប្រភេទមុខម្ហូប រូបភាព ការពិពណ៌នាជាភាសាខ្មែរ/អង់គ្លេស និងតម្លៃជាដុល្លារ និងរៀល។' }}
            </p>
          </div>

          <!-- Step 2 -->
          <div class="flex flex-col items-center text-center space-y-3 p-4">
            <div class="size-14 rounded-2xl bg-primary text-primary-foreground font-extrabold text-xl flex items-center justify-center shadow-md shadow-primary/20">
              2
            </div>
            <h3 class="text-lg font-bold text-foreground">
              {{ currentLang === 'en' ? 'Generate Table QR Codes' : '២. បង្កើត QR Code តាមតុ' }}
            </h3>
            <p class="text-sm text-muted-foreground leading-relaxed">
              {{ currentLang === 'en'
                ? 'Select how many tables your venue has and export high-resolution QR codes ready to print for each table.'
                : 'ជ្រើសរើសចំនួនតុក្នុងភោជនីយដ្ឋានរបស់អ្នក ហើយទាញយករូបភាព QR Code ច្បាស់ៗសម្រាប់បោះពុម្ព។' }}
            </p>
          </div>

          <!-- Step 3 -->
          <div class="flex flex-col items-center text-center space-y-3 p-4">
            <div class="size-14 rounded-2xl bg-primary text-primary-foreground font-extrabold text-xl flex items-center justify-center shadow-md shadow-primary/20">
              3
            </div>
            <h3 class="text-lg font-bold text-foreground">
              {{ currentLang === 'en' ? 'Guests Scan & Browse' : '៣. ភ្ញៀវស្កេន និងមើលម៉ឺនុយ' }}
            </h3>
            <p class="text-sm text-muted-foreground leading-relaxed">
              {{ currentLang === 'en'
                ? 'Diners sit down, scan the code with their smartphone camera, and instantly view your menu in real-time.'
                : 'ភ្ញៀវចូលអង្គុយលើតុ លើកទូរស័ព្ទស្កេនកូដ ហើយមើលមុខម្ហូបទាំងអស់ភ្លាមៗតាមទូរស័ព្ទរបស់ពួកគេ។' }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- ─── 5. Pricing Section (Placeholder Content) ──────────────────────── -->
    <!-- NOTE: The pricing plans, rates, and entitlement limits below are static placeholder content and must be signed off by business stakeholders prior to production release. -->
    <section id="pricing" class="py-16 md:py-24 border-b border-border/40 bg-muted/20">
      <div class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <!-- Section Header -->
        <div class="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <Badge variant="outline" class="px-3 py-0.5 rounded-full text-xs font-medium border-primary/30 text-primary bg-primary/5">
            {{ currentLang === 'en' ? 'Simple, Transparent Pricing' : 'តម្លៃសមរម្យ និងច្បាស់លាស់' }}
          </Badge>
          <h2 class="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-foreground">
            {{ currentLang === 'en' ? 'Choose the Plan That Fits Your Restaurant' : 'ជ្រើសរើសគម្រោងដែលស័ក្តិសមសម្រាប់អាជីវកម្មរបស់អ្នក' }}
          </h2>
          <p class="text-base text-muted-foreground">
            {{ currentLang === 'en'
              ? 'Start free to explore digital menus, or upgrade to Pro for multi-table batch QR and advanced features.'
              : 'ចាប់ផ្តើមដោយឥតគិតថ្លៃ ឬជ្រើសរើសគម្រោង Pro សម្រាប់ភោជនីយដ្ឋានដែលមានតុច្រើន និងមុខងារពេញលេញ។' }}
          </p>
        </div>

        <!-- Dynamic Pricing Cards with Skeleton Loader and Error Fallback -->
        <!-- 1. Loading Skeleton -->
        <div v-if="isLoadingPlans" class="grid md:grid-cols-2 gap-8 items-stretch max-w-4xl mx-auto">
          <div v-for="s in 2" :key="s" class="border border-border/70 bg-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between animate-pulse min-h-[480px]">
            <div class="space-y-6">
              <div class="space-y-2">
                <div class="h-4 w-20 bg-muted rounded"></div>
                <div class="h-8 w-36 bg-muted rounded"></div>
                <div class="h-3 w-48 bg-muted rounded"></div>
              </div>
              <div class="h-10 w-28 bg-muted rounded"></div>
              <div class="h-px w-full bg-border/60"></div>
              <div class="space-y-3">
                <div v-for="i in 5" :key="i" class="flex items-center gap-2.5">
                  <div class="size-4 rounded-full bg-muted"></div>
                  <div class="h-4 w-44 bg-muted rounded"></div>
                </div>
              </div>
            </div>
            <div class="h-11 w-full bg-muted rounded-xl mt-8"></div>
          </div>
        </div>

        <!-- 2. Error Fallback Card: Contact Us for Pricing -->
        <div
          v-else-if="plansError || plans.length === 0"
          class="max-w-xl mx-auto border border-border/80 bg-card rounded-3xl p-8 text-center shadow-sm space-y-6"
        >
          <div class="size-12 mx-auto rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <Sparkles class="size-6" />
          </div>
          <div class="space-y-2">
            <h3 class="text-2xl font-bold text-foreground">
              {{ currentLang === 'en' ? 'Flexible Plans for Every Restaurant' : 'គម្រោងតម្លៃស័ក្តិសមសម្រាប់គ្រប់ភោជនីយដ្ឋាន' }}
            </h3>
            <p class="text-sm text-muted-foreground leading-relaxed">
              {{ currentLang === 'en'
                ? 'We offer tailored digital menu plans starting from free forever up to custom multi-table and multi-branch setups. Contact our team for pricing and instant onboarding.'
                : 'យើងខ្ញុំមានកញ្ចប់សេវាកម្មម៉ឺនុយឌីជីថលចាប់ពីឥតគិតថ្លៃរហូតដល់កញ្ចប់តុច្រើន។ សូមទាក់ទងមកកាន់ក្រុមការងារយើងខ្ញុំដើម្បីទទួលបានតម្លៃសមរម្យ និងការដំឡើងភ្លាមៗ។' }}
            </p>
          </div>
          <div class="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Button
              v-if="companyContact.social.telegram"
              as-child
              class="w-full sm:w-auto h-11 px-6 rounded-xl bg-primary text-primary-foreground font-semibold"
            >
              <a :href="companyContact.social.telegram" target="_blank" rel="noopener noreferrer">
                <Send class="size-4 mr-2" />
                {{ currentLang === 'en' ? 'Contact Us on Telegram' : 'ទាក់ទងមកយើងខ្ញុំតាម Telegram' }}
              </a>
            </Button>
            <Button
              v-else-if="companyContact.email"
              as-child
              class="w-full sm:w-auto h-11 px-6 rounded-xl bg-primary text-primary-foreground font-semibold"
            >
              <a :href="`mailto:${companyContact.email}`">
                <Mail class="size-4 mr-2" />
                {{ currentLang === 'en' ? 'Contact Us via Email' : 'ទាក់ទងមកយើងខ្ញុំតាមអ៊ីមែល' }}
              </a>
            </Button>
            <Button as-child variant="outline" class="w-full sm:w-auto h-11 px-6 rounded-xl font-medium">
              <router-link to="/register">
                {{ currentLang === 'en' ? 'Get Started Free' : 'ចុះឈ្មោះដោយឥតគិតថ្លៃ' }}
              </router-link>
            </Button>
          </div>
        </div>

        <!-- 3. Dynamic Pricing Cards -->
        <div
          v-else
          class="grid gap-8 items-stretch max-w-5xl mx-auto"
          :class="plans.length === 1 ? 'max-w-md' : plans.length === 2 ? 'md:grid-cols-2 max-w-4xl' : 'md:grid-cols-3'"
        >
          <div
            v-for="plan in plans"
            :key="plan.id"
            :class="[
              plan.isPopular
                ? 'relative rounded-3xl bg-[#1B4332] text-white p-6 sm:p-8 flex flex-col justify-between shadow-2xl ring-2 ring-[#1B4332]/40 overflow-hidden'
                : 'border-border/80 bg-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between shadow-sm'
            ]"
          >
            <!-- Top Right Recommended Badge -->
            <div v-if="plan.isPopular" class="absolute top-4 right-4">
              <Badge class="bg-white/20 hover:bg-white/25 text-white font-semibold text-xs backdrop-blur-sm border-none px-3 py-1 rounded-full">
                {{ currentLang === 'en' ? 'Recommended' : 'ពេញនិយមបំផុត' }}
              </Badge>
            </div>

            <div class="space-y-6">
              <div>
                <span
                  class="text-xs font-bold uppercase tracking-wider"
                  :class="plan.isPopular ? 'text-emerald-200' : 'text-muted-foreground'"
                >
                  {{ getPlanTierLabel(plan, currentLang) }}
                </span>
                <h3
                  class="text-2xl font-bold mt-1"
                  :class="plan.isPopular ? 'text-white' : 'text-foreground'"
                >
                  {{ getPlanDisplayName(plan, currentLang) }}
                </h3>
                <p
                  class="text-xs mt-1"
                  :class="plan.isPopular ? 'text-emerald-100/80' : 'text-muted-foreground'"
                >
                  {{ plan.description || getPlanSubtitle(plan, currentLang) }}
                </p>
              </div>

              <div class="flex items-baseline gap-1">
                <span
                  class="text-4xl font-extrabold"
                  :class="plan.isPopular ? 'text-white' : 'text-foreground'"
                >
                  ${{ plan.price }}
                </span>
                <span
                  class="text-sm"
                  :class="plan.isPopular ? 'text-emerald-200' : 'text-muted-foreground'"
                >
                  / {{ currentLang === 'en' ? 'month' : 'ខែ' }}
                </span>
                <span
                  v-if="plan.price > 0"
                  class="text-xs ml-2"
                  :class="plan.isPopular ? 'text-emerald-300' : 'text-muted-foreground'"
                >
                  ({{ currentLang === 'en' ? 'Billed monthly' : 'គិតជាខែ' }})
                </span>
              </div>

              <div :class="plan.isPopular ? 'h-px w-full bg-white/20' : 'h-px w-full bg-border'" />

              <!-- Feature List -->
              <ul
                class="space-y-3 text-sm"
                :class="plan.isPopular ? 'text-white/90' : 'text-foreground/80'"
              >
                <li
                  v-for="(feature, idx) in getPlanFeatures(plan, currentLang)"
                  :key="idx"
                  class="flex items-center gap-2.5"
                >
                  <Check
                    class="size-4 shrink-0"
                    :class="plan.isPopular ? 'text-emerald-300' : 'text-primary'"
                  />
                  <span>{{ feature }}</span>
                </li>
              </ul>
            </div>

            <div class="pt-8">
              <Button
                as-child
                :variant="plan.isPopular ? 'default' : 'outline'"
                :class="[
                  'w-full h-11 rounded-xl font-bold transition',
                  plan.isPopular
                    ? 'bg-white text-[#1B4332] hover:bg-white/95 shadow-md'
                    : 'border-border hover:bg-muted/80 text-foreground font-medium'
                ]"
              >
                <router-link
                  :to="authStore.isAuthenticated ? '/billing' : { path: '/register', query: { plan: plan.id } }"
                  @click="trackCtaClick(`choose_plan_${plan.id}`, 'pricing_card')"
                >
                  {{
                    plan.price === 0
                      ? (currentLang === 'en' ? 'Get Started Free' : 'ចុះឈ្មោះឥតគិតថ្លៃ')
                      : (currentLang === 'en' ? `Choose ${plan.name}` : `ជ្រើសរើស ${plan.name}`)
                  }}
                </router-link>
              </Button>
            </div>
          </div>
        </div>

        <!-- Pricing Disclaimer Note -->
        <p class="text-center text-xs text-muted-foreground mt-8">
          {{ currentLang === 'en'
            ? '* Prices shown are introductory placeholders. Special launch discounts available for early partner restaurants in Cambodia.'
            : '* តម្លៃដែលបានបង្ហាញជាតម្លៃគំរូ។ មានការបញ្ចុះតម្លៃពិសេសសម្រាប់ភោជនីយដ្ឋានដៃគូដំបូងក្នុងប្រទេសកម្ពុជា។' }}
        </p>
      </div>
    </section>
  </main>

    <!-- ─── 6. Footer ─────────────────────────────────────────────────────── -->
    <footer class="border-t border-border/80 bg-background pt-14 pb-10 text-muted-foreground">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="grid grid-cols-2 md:grid-cols-5 gap-8 pb-12">
          <!-- Brand Column -->
          <div class="col-span-2 space-y-4">
            <div class="flex items-center gap-2.5">
              <div class="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                <Store class="size-4" />
              </div>
              <span class="font-bold text-lg text-foreground">{{ companyContact.name }}</span>
            </div>
            <p class="text-xs text-muted-foreground max-w-sm leading-relaxed">
              {{ currentLang === 'en'
                ? 'The dedicated digital menu and QR generation platform empowering restaurants across Cambodia with modern dining experiences.'
                : 'វេទិកាម៉ឺនុយឌីជីថល និង QR Code ឈានមុខគេ ជួយលើកកម្ពស់អាជីវកម្មភោជនីយដ្ឋាននៅកម្ពុជាឱ្យកាន់តែទំនើប។' }}
            </p>
            <div class="flex items-center gap-3 pt-1">
              <a
                v-if="companyContact.social.googleMaps"
                :href="companyContact.social.googleMaps"
                target="_blank"
                rel="noopener noreferrer"
                class="text-xs font-semibold text-foreground hover:text-primary transition flex items-center gap-1.5"
              >
                <MapPin class="size-3.5 text-primary shrink-0" />
                <span>{{ companyContact.address }}</span>
              </a>
              <div v-else class="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <MapPin class="size-3.5 text-primary shrink-0" />
                <span>{{ companyContact.address }}</span>
              </div>
            </div>

            <!-- Social Links Icons Row -->
            <div v-if="activeSocialLinks.length > 0" class="flex items-center gap-2 pt-1">
              <a
                v-for="link in activeSocialLinks"
                :key="link.platform"
                :href="link.url"
                target="_blank"
                rel="noopener noreferrer"
                :title="link.label"
                class="size-8 rounded-lg border border-border/70 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/30 hover:bg-muted/50 transition"
              >
                <SocialIcon :name="link.platform" class="size-4" />
              </a>
            </div>
          </div>

          <!-- Product Links -->
          <div class="space-y-3">
            <p class="text-xs font-bold uppercase tracking-wider text-foreground">
              {{ currentLang === 'en' ? 'Product' : 'ផលិតផល' }}
            </p>
            <ul class="space-y-2 text-xs">
              <li><a href="#features" class="hover:text-foreground transition">{{ currentLang === 'en' ? 'Features' : 'លក្ខណៈពិសេស' }}</a></li>
              <li><a href="#pricing" class="hover:text-foreground transition">{{ currentLang === 'en' ? 'Pricing' : 'តម្លៃសេវា' }}</a></li>
              <li><router-link to="/m/demo" class="hover:text-foreground transition" @click="trackCtaClick('customer_menu_demo', 'footer')">{{ currentLang === 'en' ? 'Customer Menu Demo' : 'ម៉ឺនុយគំរូ' }}</router-link></li>
              <li><router-link to="/register" class="hover:text-foreground transition" @click="trackCtaClick('create_free_menu', 'footer')">{{ currentLang === 'en' ? 'Create Free Menu' : 'បង្កើតម៉ឺនុយឥតគិតថ្លៃ' }}</router-link></li>
            </ul>
          </div>

          <!-- Legal & Privacy -->
          <div class="space-y-3">
            <p class="text-xs font-bold uppercase tracking-wider text-foreground">
              {{ currentLang === 'en' ? 'Legal & Privacy' : 'ច្បាប់ និងឯកជនភាព' }}
            </p>
            <ul class="space-y-2 text-xs">
              <li><a href="#privacy" class="hover:text-foreground transition">{{ currentLang === 'en' ? 'Privacy Policy' : 'គោលការណ៍ឯកជនភាព' }}</a></li>
              <li><a href="#terms" class="hover:text-foreground transition">{{ currentLang === 'en' ? 'Terms of Service' : 'លក្ខខណ្ឌប្រើប្រាស់' }}</a></li>
              <li><a href="#security" class="hover:text-foreground transition">{{ currentLang === 'en' ? 'Security Overview' : 'សុវត្ថិភាពទិន្នន័យ' }}</a></li>
            </ul>
          </div>

          <!-- Support & Contact -->
          <div class="space-y-3">
            <p class="text-xs font-bold uppercase tracking-wider text-foreground">
              {{ currentLang === 'en' ? 'Contact & Support' : 'ទំនាក់ទំនង' }}
            </p>
            <ul class="space-y-2 text-xs">
              <li v-if="companyContact.email" class="flex items-center gap-1.5">
                <Mail class="size-3.5 text-primary shrink-0" />
                <a :href="`mailto:${companyContact.email}`" class="hover:text-foreground transition break-all">{{ companyContact.email }}</a>
              </li>
              <li v-if="companyContact.phone" class="flex items-center gap-1.5">
                <Phone class="size-3.5 text-primary shrink-0" />
                <a :href="`tel:${companyContact.phone.replace(/[^+\d]/g, '')}`" class="hover:text-foreground transition">{{ companyContact.phone }}</a>
              </li>
              <li v-if="companyContact.social.telegram" class="flex items-center gap-1.5">
                <Send class="size-3.5 text-primary shrink-0" />
                <a :href="companyContact.social.telegram" target="_blank" rel="noopener noreferrer" class="hover:text-foreground transition">
                  Telegram: {{ companyContact.social.telegramHandle }}
                </a>
              </li>
              <li v-if="companyContact.supportHours" class="text-muted-foreground pt-1">
                {{ currentLang === 'en' ? companyContact.supportHours : companyContact.supportHoursKh }}
              </li>
            </ul>
          </div>
        </div>

        <!-- Lightweight Privacy / Cookie Notice Line -->
        <div class="pb-6 text-center text-xs text-muted-foreground/80 leading-relaxed">
          <p v-if="currentLang === 'en'">
            🍪 This website uses lightweight analytics cookies to evaluate traffic and improve the dining experience.
          </p>
          <p v-else class="font-khmer">
            🍪 គេហទំព័រនេះប្រើប្រាស់ខូគី (Cookies) វិភាគទិន្នន័យដើម្បីស្វែងយល់ពីចំនួនអ្នកចូលមើល និងបង្កើនបទពិសោធន៍ប្រើប្រាស់របស់អ្នក។
          </p>
        </div>

        <Separator />

        <!-- Bottom Copyright Row -->
        <div class="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© {{ new Date().getFullYear() }} {{ companyContact.name }}. All rights reserved.</p>
          <div class="flex items-center gap-4 text-muted-foreground">
            <span>English / ភាសាខ្មែរ</span>
            <span>•</span>
            <span>Built for Cambodia</span>
          </div>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Store,
  UtensilsCrossed,
  QrCode,
  Smartphone,
  Check,
  ArrowRight,
  Sparkles,
  LayoutDashboard,
  ExternalLink,
  Coffee,
  Mail,
  Send,
  Phone,
  MapPin,
} from '@lucide/vue'

import { useI18n } from 'vue-i18n'
import { useHead, useSeoMeta } from '@unhead/vue'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'
import SocialIcon from '@/components/SocialIcon.vue'
import { trackCtaClick, trackLanguageSwitched } from '@/lib/analytics'
import { fetchPublicPlans, type PublicPlan } from '@/api/plans'
import { companyContact } from '@/config/contact'

const authStore = useAuthStore()
const { locale } = useI18n()
const currentLang = computed(() => (locale.value as 'en' | 'km') || 'en')

watch(locale, (newLang, oldLang) => {
  if (newLang !== oldLang) {
    trackLanguageSwitched(newLang, oldLang, { page: 'landing' })
  }
})

// ─── Dynamic Plans State & Loading ──────────────────────────────────────────
const plans = ref<PublicPlan[]>([])
const isLoadingPlans = ref(true)
const plansError = ref<string | null>(null)

async function loadPlans() {
  isLoadingPlans.value = true
  plansError.value = null
  try {
    const data = await fetchPublicPlans()
    // Sort by price ascending
    plans.value = (data || []).slice().sort((a, b) => a.price - b.price)
  } catch (err: unknown) {
    console.error('Failed to load public plans:', err)
    plansError.value = 'Failed to load plans'
  } finally {
    isLoadingPlans.value = false
  }
}

onMounted(() => {
  loadPlans()
})

function getPlanDisplayName(plan: PublicPlan, lang: 'en' | 'km'): string {
  if (lang === 'km') {
    if (plan.name.toLowerCase().includes('starter')) return 'កញ្ចប់សាកល្បង (Starter)'
    if (plan.name.toLowerCase().includes('grow') || plan.name.toLowerCase().includes('pro')) return 'គម្រោងភោជនីយដ្ឋាន Grow/Pro'
  }
  return plan.name
}

function getPlanSubtitle(plan: PublicPlan, lang: 'en' | 'km'): string {
  if (plan.price === 0) {
    return lang === 'en'
      ? 'Ideal for cafes and single-table testing.'
      : 'ស័ក្តិសមសម្រាប់ហាងកាហ្វេតូច ឬការសាកល្បងដំបូង។'
  }
  return lang === 'en'
    ? 'Full toolkit for busy restaurants with multiple tables.'
    : 'មុខងារពេញលេញសម្រាប់ភោជនីយដ្ឋានដែលមានតុច្រើន។'
}

function getPlanTierLabel(plan: PublicPlan, lang: 'en' | 'km'): string {
  if (plan.price === 0) {
    return lang === 'en' ? 'Starter' : 'កញ្ចប់ដំបូង'
  }
  return lang === 'en' ? 'Professional' : 'កញ្ចប់អាជីវកម្ម'
}

function getPlanFeatures(plan: PublicPlan, lang: 'en' | 'km'): string[] {
  if (lang === 'km') {
    return plan.features.map((f) => {
      if (f.includes('Up to') && f.includes('Menu Items')) return `មុខម្ហូបរហូតដល់ ${plan.maxMenuItems} មុខ`
      if (f.includes('Unlimited Menu Items')) return 'មុខម្ហូប និងប្រភេទមុខម្ហូបមិនកំណត់'
      if (f.includes('1 Printable QR Code')) return 'QR Code សម្រាប់តុ ១'
      if (f.includes('Batch QR Generator')) return 'បង្កើត QR Code ពីតុ ១ ដល់ ៥០'
      if (f.includes('Dual USD')) return 'បង្ហាញតម្លៃ $ និង ៛ (គណនាស្វ័យប្រវត្តិ)'
      if (f.includes('Public /m/:slug')) return 'តំណភ្ជាប់ម៉ឺនុយតាមទូរស័ព្ទ /m/:slug'
      if (f.includes('Standard Resolution')) return 'ការទាញយកកម្រិតធម្មតា'
      if (f.includes('High-Resolution')) return 'ទាញយក PNG កម្រិតខ្ពស់សម្រាប់បោះពុម្ព'
      if (f.includes('Hero Banners')) return `រូបភាព Banner លើម៉ឺនុយ (រហូតដល់ ${plan.maxBannerSlides}) & Logo`
      if (f.includes('Invoicing') || f.includes('Invoice')) return 'មុខងារចេញវិក្កយបត្រ'
      if (f.includes('Fast Priority Support') || f.includes('Support')) return 'សេវាគាំទ្ររហ័សតាម Telegram'
      return f
    })
  }
  return plan.features
}

// ─── Company Social Links ───────────────────────────────────────────────────
const activeSocialLinks = computed(() => {
  const links: { platform: string; url: string; label: string }[] = []
  if (companyContact.social.facebook) {
    links.push({ platform: 'facebook', url: companyContact.social.facebook, label: 'Facebook' })
  }
  if (companyContact.social.telegram) {
    links.push({ platform: 'telegram', url: companyContact.social.telegram, label: 'Telegram' })
  }
  if (companyContact.social.instagram) {
    links.push({ platform: 'instagram', url: companyContact.social.instagram, label: 'Instagram' })
  }
  if (companyContact.social.line) {
    links.push({ platform: 'line', url: companyContact.social.line, label: 'LINE' })
  }
  if (companyContact.social.tiktok) {
    links.push({ platform: 'tiktok', url: companyContact.social.tiktok, label: 'TikTok' })
  }
  if (companyContact.social.googleMaps) {
    links.push({ platform: 'googlemaps', url: companyContact.social.googleMaps, label: 'Google Maps' })
  }
  return links
})

// ─── SEO Metadata ───────────────────────────────────────────────────────────
const pageTitle = computed(() =>
  currentLang.value === 'en'
    ? `${companyContact.name} — Smart Digital Menus & QR Ordering for Restaurants in Cambodia`
    : `${companyContact.name} — ម៉ឺនុយឌីជីថលឆ្លាតវៃ & QR Code សម្រាប់ភោជនីយដ្ឋានកម្ពុជា`
)

const pageDescription = computed(() =>
  currentLang.value === 'en'
    ? 'Create modern, bilingual digital menus with smart QR codes for your restaurant in Cambodia. Instant updates, KHQR payments, dual USD & KHR pricing, and receipt printing without expensive hardware.'
    : 'បង្កើតម៉ឺនុយឌីជីថលទាន់សម័យជាពីរភាសាជាមួយ QR Code ឆ្លាតវៃសម្រាប់ភោជនីយដ្ឋាននៅកម្ពុជា។ ធ្វើបច្ចុប្បន្នភាពភ្លាមៗ ទូទាត់តាម KHQR និងបោះពុម្ពវិក្កយបត្រដោយមិនបាច់ប្រើម៉ាស៊ីនថ្លៃ។'
)

const canonicalUrl = computed(() => {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/`
  }
  return 'https://menugen.pro/'
})

const ogImage = computed(() => {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/icons.svg`
  }
  return 'https://menugen.pro/icons.svg'
})

useSeoMeta({
  title: () => pageTitle.value,
  description: () => pageDescription.value,
  ogTitle: () => pageTitle.value,
  ogDescription: () => pageDescription.value,
  ogImage: () => ogImage.value,
  ogType: 'website',
  ogUrl: () => canonicalUrl.value,
  ogLocale: () => (currentLang.value === 'km' ? 'km_KH' : 'en_US'),
  twitterCard: 'summary_large_image',
  twitterTitle: () => pageTitle.value,
  twitterDescription: () => pageDescription.value,
  twitterImage: () => ogImage.value,
})

useHead({
  link: [
    {
      rel: 'canonical',
      href: () => canonicalUrl.value,
    },
  ],
})
</script>

<style scoped>
.landing-page {
  /* Ensure consistent forest green palette matching the app */
  --primary: #1B4332;
  --primary-foreground: #F5F5F5;
  --ring: #1B4332;
}
</style>
