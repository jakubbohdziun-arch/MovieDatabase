import { useEffect, useState } from 'react'
import { api, type User } from '../lib/api'
import { MovieCard } from '../components/movies/MovieCard'
import { Link } from 'react-router-dom'

const titles: Record<string, string> = { watchlist: 'Moja watchlista', watched: 'Obejrzane', favorites: 'Ulubione' }

export function ListsPage({ type, user }: { type: 'watchlist' | 'watched' | 'favorites'; user: User | null }) {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) { setLoading(false); return }
    setLoading(true); setError('')
    api.myLists(type).then(r => setItems(r.items)).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [type, user])

  if (!user) return <div className="container section"><div className="panel">Musisz się <Link to="/login">zalogować</Link>, aby zobaczyć tę listę.</div></div>

  return (
    <div className="container">
      <div className="section"><h1>{titles[type]}</h1></div>
      {error && <div className="alert section">{error}</div>}
      {loading && <div className="section">Ładowanie...</div>}
      {!loading && items.length === 0 && <div className="panel section">Brak filmów na tej liście.</div>}
      {!loading && items.length > 0 && (
        <div className="grid section">
          {items.map((i: any) => <MovieCard key={i.movieId} movie={i.movie} />)}
        </div>
      )}
    </div>
  )
}
