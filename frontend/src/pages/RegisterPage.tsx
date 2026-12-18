import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api, type User } from '../lib/api'

export function RegisterPage({ onAuthed }: { onAuthed: (u: User) => void }) {
  const nav = useNavigate()
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  return (
    <div className="container section">
      <div className="panel">
        <h1>Rejestracja</h1>
        <form className="stack" onSubmit={async (e) => {
          e.preventDefault(); setError(''); setLoading(true)
          try { const r = await api.register({ username, email, password, displayName: displayName || undefined }); onAuthed(r.user); nav('/') }
          catch (err: any) { setError(err.message) } finally { setLoading(false) }
        }}>
          <label>Nazwa użytkownika<input value={username} onChange={e => setUsername(e.target.value)} required minLength={3} /></label>
          <label>Nazwa wyświetlana (opcjonalnie)<input value={displayName} onChange={e => setDisplayName(e.target.value)} /></label>
          <label>Email<input value={email} onChange={e => setEmail(e.target.value)} type="email" required /></label>
          <label>Hasło (min. 8 znaków)<input value={password} onChange={e => setPassword(e.target.value)} type="password" required minLength={8} /></label>
          {error && <div className="alert">{error}</div>}
          <button className="btn" disabled={loading} type="submit">{loading ? 'Tworzenie konta...' : 'Utwórz konto'}</button>
        </form>
        <p className="muted">Masz konto? <Link to="/login">Zaloguj się</Link></p>
      </div>
    </div>
  )
}
