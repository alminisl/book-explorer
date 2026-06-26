import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AxiosError } from 'axios'
import { useAuth } from '../auth/AuthContext'

// DRF returns validation errors as { field: ["message", ...] }.
type FieldErrors = Record<string, string[]>

export default function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    navigate('/', { replace: true })
    return null
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrors({})

    if (password !== confirm) {
      setErrors({ confirm: ['Passwords do not match.'] })
      return
    }

    setSubmitting(true)
    try {
      await register(username, email, password)
      navigate('/', { replace: true })
    } catch (err) {
      if (err instanceof AxiosError && err.response?.status === 400) {
        setErrors(err.response.data as FieldErrors)
      } else {
        setErrors({ non_field_errors: ['Could not register. Is the backend running?'] })
      }
    } finally {
      setSubmitting(false)
    }
  }

  const fieldError = (field: string) =>
    errors[field]?.length ? (
      <span className="text-xs font-normal text-red-600">{errors[field].join(' ')}</span>
    ) : null

  return (
    <div className="grid min-h-[70vh] place-items-center">
      <form className="card flex w-[min(380px,90vw)] flex-col gap-3" onSubmit={onSubmit}>
        <h1 className="m-0 text-2xl font-bold">Create account</h1>

        {errors.non_field_errors && (
          <p className="m-0 font-semibold text-red-600">{errors.non_field_errors.join(' ')}</p>
        )}

        <label className="flex flex-col gap-1 text-sm font-semibold">
          Username {fieldError('username')}
          <input
            className="field"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Email <span className="font-normal text-gray-400">(optional)</span>
          {fieldError('email')}
          <input
            className="field"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Password {fieldError('password')}
          <input
            className="field"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Confirm password {fieldError('confirm')}
          <input
            className="field"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
        </label>

        <button className="btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className="m-0 text-center text-sm text-gray-500">
          Already have an account?{' '}
          <Link to="/login" className="btn-link">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  )
}
