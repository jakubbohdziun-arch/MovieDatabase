import { Link, NavLink } from 'react-router-dom'
import type { User } from '../../lib/api'

export function Header({ user, onLogout }: { user: User | null; onLogout: () => void }) {
  const linkStyle = ({ isActive }: { isActive: boolean }) => ({ opacity: isActive ? 1 : 0.85, textDecoration: isActive ? 'underline' : 'none' })
  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="brand">🎬 MovieDatabase</Link>
        <nav className="nav">
          <NavLink to="/" style={linkStyle}>Katalog</NavLink>
          {user && <NavLink to="/watchlist" style={linkStyle}>Watchlista</NavLink>}
          {user && <NavLink to="/watched" style={linkStyle}>Obejrzane</NavLink>}
          {user && <NavLink to="/favorites" style={linkStyle}>Ulubione</NavLink>}
        </nav>
        <div className="nav">
          {user ? (
            <>
              <span className="muted" style={{ color: '#cbd5e1' }}>Witaj, {user.displayName || user.username}</span>
              <button className="btn secondary" onClick={onLogout}>Wyloguj</button>
            </>
          ) : (
            <>
              <NavLink to="/login" style={linkStyle}>Logowanie</NavLink>
              <NavLink to="/register" style={linkStyle}>Rejestracja</NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
