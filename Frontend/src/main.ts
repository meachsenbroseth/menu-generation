import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createHead } from '@unhead/vue/client'
import './style.css'
import App from './App.vue'
import router from './router/index'
import VueGtag from 'vue-gtag-next'
import i18n, { initI18n } from '@/i18n'
import { useAuthStore } from '@/stores/auth'

async function bootstrap() {
  const app = createApp(App)
  const pinia = createPinia()
  const head = createHead()

  app.use(pinia)
  app.use(head)

  // Ensure active locale is lazily loaded before mounting
  await initI18n()
  app.use(i18n)

  const authStore = useAuthStore()
  await authStore.fetchMe()

  app.use(router)

  const gaMeasurementId = import.meta.env.VITE_GA_MEASUREMENT_ID
  if (gaMeasurementId) {
    ;(app.use as any)(
      VueGtag,
      {
        property: {
          id: gaMeasurementId,
        },
      },
      router
    )
  }

  await router.isReady()

  app.mount('#app')
}

bootstrap()
