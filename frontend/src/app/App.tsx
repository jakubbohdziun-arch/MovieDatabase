import { useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Header } from '../components/layout/Header'
import { CatalogPage } from '../pages/CatalogPage'
import { MovieDetailsPage } from '../pages/MovieDetailsPage'
import { LoginPage } from '../pages/LoginPage'
import { RegisterPage } from '../pages/RegisterPage'
import { ListsPage } from '../pages/ListsPage'
import { api, type User } from '../lib/api'

export function App() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => { api.me().then(r => setUser(r.user)).finally(() => setReady(true)) }, [])

  const logout = async () => { await api.logout().catch(() => {}); setUser(null) }

  if (!ready) return <div className="container section">Ładowanie...</div>

  return (
    <>
      <Header user={user} onLogout={logout} />
      <Routes>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/movies/:id" element={<MovieDetailsPage user={user} />} />
        <Route path="/login" element={user ? <Navigate to="/" /> : <LoginPage onAuthed={setUser} />} />
        <Route path="/register" element={user ? <Navigate to="/" /> : <RegisterPage onAuthed={setUser} />} />
        <Route path="/watchlist" element={<ListsPage type="watchlist" user={user} />} />
        <Route path="/watched" element={<ListsPage type="watched" user={user} />} />
        <Route path="/favorites" element={<ListsPage type="favorites" user={user} />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  )
}
