import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AxiosError } from 'axios'
import { useAuth } from '../auth/AuthContext'

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('demo')
  const [password, setPassword] = useState('demo12345')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Already logged in? Skip the form.
  if (user) {
    navigate('/', { replace: true })
    return null
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(username, password)
      navigate('/', { replace: true })
    } catch (err) {
      const status = err instanceof AxiosError ? err.response?.status : undefined
      setError(
        status === 401
          ? 'Invalid username or password.'
          : 'Could not log in. Is the backend running?',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-[70vh] place-items-center">
      <form className="card flex w-[min(360px,90vw)] flex-col gap-3" onSubmit={onSubmit}>
        <h1 className="m-0 text-2xl font-bold">Sign in</h1>
        <p className="m-0 text-sm text-gray-500">
          Use the seeded demo account or your own.
        </p>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          Username
          <input
            className="field"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Password
          <input
            className="field"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {error && <p className="m-0 font-semibold text-red-600">{error}</p>}

        <button className="btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="m-0 text-center text-sm text-gray-500">demo / demo12345</p>
        <p className="m-0 text-center text-sm text-gray-500">
          No account?{' '}
          <Link to="/register" className="btn-link">
            Create one
          </Link>
        </p>
      </form>
    </div>
  )
}
