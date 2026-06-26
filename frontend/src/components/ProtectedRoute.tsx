import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading)
    return <div className="grid min-h-[70vh] place-items-center text-gray-500">Loading…</div>
  if (!user) return <Navigate to="/login" replace />
  return children
}
