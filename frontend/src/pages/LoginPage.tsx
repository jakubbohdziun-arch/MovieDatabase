import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api, type User } from '../lib/api'

export function LoginPage({ onAuthed }: { onAuthed: (u: User) => void }) {
  const nav = useNavigate()
  const [email, setEmail] = useState('user@moviedb.local')
  const [password, setPassword] = useState('Haslo123!')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  return (
    <div className="container section">
      <div className="panel">
        <h1>Logowanie</h1>
        <p className="muted">Konto demo: user@moviedb.local / Haslo123!</p>
        <form className="stack" onSubmit={async (e) => {
          e.preventDefault(); setError(''); setLoading(true)
          try { const r = await api.login({ email, password }); onAuthed(r.user); nav('/') }
          catch (err: any) { setError(err.message) } finally { setLoading(false) }
        }}>
          <label>Email<input value={email} onChange={e => setEmail(e.target.value)} type="email" required /></label>
          <label>Hasło<input value={password} onChange={e => setPassword(e.target.value)} type="password" required /></label>
          {error && <div className="alert">{error}</div>}
          <button className="btn" disabled={loading} type="submit">{loading ? 'Logowanie...' : 'Zaloguj się'}</button>
        </form>
        <p className="muted">Nie masz konta? <Link to="/register">Zarejestruj się</Link></p>
      </div>
    </div>
  )
}
