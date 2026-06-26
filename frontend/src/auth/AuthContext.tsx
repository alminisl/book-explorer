import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { ReactNode } from 'react'
import { api, tokenStore } from '../api/client'
import type { User } from '../types'

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  register: (username: string, email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const loadUser = useCallback(async () => {
    if (!tokenStore.getAccess()) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const { data } = await api.get<User>('/auth/me/')
      setUser(data)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  // Restore the session on first load.
  useEffect(() => {
    loadUser()
  }, [loadUser])

  // The axios interceptor fires this when a refresh ultimately fails.
  useEffect(() => {
    const onLogout = () => setUser(null)
    window.addEventListener('be:logout', onLogout)
    return () => window.removeEventListener('be:logout', onLogout)
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const { data } = await api.post<{ access: string; refresh: string }>('/auth/token/', {
      username,
      password,
    })
    tokenStore.set(data.access, data.refresh)
    const me = await api.get<User>('/auth/me/')
    setUser(me.data)
  }, [])

  // Create an account, then immediately log the new user in for a smooth flow.
  const register = useCallback(
    async (username: string, email: string, password: string) => {
      await api.post('/auth/register/', { username, email, password })
      await login(username, password)
    },
    [login],
  )

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
