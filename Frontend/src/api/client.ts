import axios from 'axios'
import router from '@/router/index'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL as string,
  withCredentials: true,
})

let isRefreshing = false

client.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config as typeof error.config & { _retry?: boolean }

    // On 401 from any request that:
    //   - is NOT the refresh endpoint (avoids an infinite refresh loop)
    //   - is NOT the /auth/me hydration probe (a 401 there just means logged-out — the
    //     router guard handles that; we must not kick off a pointless refresh attempt
    //     on first load when there is genuinely no session)
    //   - is NOT a public menu endpoint (unauthenticated visitors must not trigger auth refresh/login redirect)
    //   - has not already been retried
    const isRefreshUrl = originalRequest.url?.includes('/auth/refresh')
    const isMeUrl = originalRequest.url?.includes('/auth/me')
    const isPublicMenuUrl = originalRequest.url?.includes('/menu/public')
    const isPublicPlansUrl = originalRequest.url?.includes('/plans')

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !isRefreshUrl &&
      !isMeUrl &&
      !isPublicMenuUrl &&
      !isPublicPlansUrl
    ) {
      originalRequest._retry = true

      if (!isRefreshing) {
        isRefreshing = true
        try {
          await client.post('/auth/refresh')
          isRefreshing = false
          return client(originalRequest)
        } catch {
          isRefreshing = false
          router.push('/login')
          return Promise.reject(error)
        }
      }
    }

    return Promise.reject(error)
  },
)

export default client
