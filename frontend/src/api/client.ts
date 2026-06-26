import axios from 'axios'
import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios'

// Token storage keys (kept in localStorage so a refresh survives reloads).
const ACCESS_KEY = 'be_access'
const REFRESH_KEY = 'be_refresh'

export const tokenStore = {
  getAccess: (): string | null => localStorage.getItem(ACCESS_KEY),
  getRefresh: (): string | null => localStorage.getItem(REFRESH_KEY),
  set: (access: string | null, refresh: string | null): void => {
    if (access) localStorage.setItem(ACCESS_KEY, access)
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear: (): void => {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

// Mark a request that has already been retried once after a refresh.
interface RetriableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

interface TokenPair {
  access: string
  refresh: string
}

// Single shared axios instance. baseURL '/api' is proxied to Django by Vite.
export const api: AxiosInstance = axios.create({ baseURL: '/api' })

// Attach the access token to every request.
api.interceptors.request.use((config) => {
  const token = tokenStore.getAccess()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// On a 401, try to refresh the access token exactly once and replay the
// original request. If refresh fails, clear tokens and let the caller redirect.
// A shared promise de-dupes concurrent refreshes so we never refresh twice.
let refreshPromise: Promise<{ data: Pick<TokenPair, 'access'> }> | null = null

function onAuthFailure(): void {
  tokenStore.clear()
  // Hard signal the rest of the app can listen to (AuthContext) to log out.
  window.dispatchEvent(new Event('be:logout'))
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined
    const status = error.response?.status

    // Don't try to refresh the refresh call itself, or retry more than once.
    const isRefreshCall = original?.url?.includes('/auth/token/refresh')
    if (status !== 401 || !original || original._retry || isRefreshCall) {
      return Promise.reject(error)
    }

    const refresh = tokenStore.getRefresh()
    if (!refresh) {
      onAuthFailure()
      return Promise.reject(error)
    }

    try {
      original._retry = true
      if (!refreshPromise) {
        refreshPromise = axios
          .post<Pick<TokenPair, 'access'>>('/api/auth/token/refresh/', { refresh })
          .finally(() => {
            refreshPromise = null
          })
      }
      const { data } = await refreshPromise
      tokenStore.set(data.access, null)
      original.headers.Authorization = `Bearer ${data.access}`
      return api(original)
    } catch (refreshError) {
      onAuthFailure()
      return Promise.reject(refreshError)
    }
  },
)
