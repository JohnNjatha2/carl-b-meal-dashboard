import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSending(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setSending(false)
    if (error) {
      setError('That email and password combination did not work. Please try again.')
      return
    }
    navigate('/')
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--soil-100)',
      padding: 20,
    }}>
      <form onSubmit={handleSubmit} className="card" style={{ width: '100%', maxWidth: 380 }}>
        <div style={{ marginBottom: 18 }}>
          <strong style={{ fontSize: '1.15rem', color: 'var(--canopy-900)' }}>CARL-B MEAL Dashboard</strong>
          <div style={{ fontSize: '0.85rem', color: 'var(--status-none)', marginTop: 4 }}>
            Kwetu Training Centre &middot; Kilifi County
          </div>
        </div>

        <label className="field-label" htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          className="text-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          style={{ marginBottom: 14 }}
        />

        <label className="field-label" htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          className="text-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
          style={{ marginBottom: 14 }}
        />

        {error && <div className="error-text">{error}</div>}

        <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={sending}>
          {sending ? 'Signing in…' : 'Sign in'}
        </button>

        <p style={{ fontSize: '0.78rem', color: 'var(--status-none)', marginTop: 16 }}>
          Don't have an account yet? Ask your project coordinator to create one for you.
        </p>
      </form>
    </div>
  )
}
