import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api, type User } from '../lib/api'

export function MovieDetailsPage({ user }: { user: User | null }) {
  const { id } = useParams()
  const [movie, setMovie] = useState<any>(null)
  const [myState, setMyState] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  const load = () => {
    if (!id) return
    setLoading(true); setError('')
    api.movie(id).then(r => { setMovie(r.movie); setMyState(r.myState) }).catch(e => setError(e.message)).finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [id])

  const act = async (fn: () => Promise<any>, ok: string) => {
    setMsg(''); setError('')
    try { await fn(); setMsg(ok); load() } catch (e: any) { setError(e.message) }
  }

  if (loading) return <div className="container section">Ładowanie...</div>
  if (error && !movie) return <div className="container section"><div className="alert">{error}</div></div>
  if (!movie) return null

  return (
    <div className="container">
      <div className="section panel" style={{ display: 'grid', gridTemplateColumns: 'minmax(180px, 260px) 1fr', gap: 20 }}>
        <div>
          {movie.posterPath ? <img className="poster" style={{ borderRadius: 12 }} src={movie.posterPath} alt={`Plakat: ${movie.title}`} /> : <div className="poster" style={{ borderRadius: 12 }} />}
        </div>
        <div className="stack">
          <div>
            <h1 style={{ marginBottom: 4 }}>{movie.title}</h1>
            <div className="muted">{movie.releaseYear || '—'} {movie.runtimeMinutes ? `• ${movie.runtimeMinutes} min` : ''} {movie.tmdbRating ? `• ⭐ ${Number(movie.tmdbRating).toFixed(1)}` : ''}</div>
          </div>
          <div className="row">
            {movie.genres?.map((g: string) => <span key={g} className="panel" style={{ padding: '4px 8px' }}>{g}</span>)}
          </div>
          {movie.tagline && <p><em>{movie.tagline}</em></p>}
          <p>{movie.overview || 'Brak opisu.'}</p>
          {movie.director && <div><strong>Reżyser:</strong> {movie.director.name}</div>}

          <div className="panel stack">
            <strong>Twoja biblioteka</strong>
            {!user && <div className="muted">Zaloguj się, aby dodawać do list i oceniać.</div>}
            {user && (
              <>
                <div className="row">
                  <button className="btn" onClick={() => act(() => api.saveList(movie.id, { status: 'want_to_watch' }), 'Dodano do watchlisty.')}>+ Watchlista</button>
                  <button className="btn secondary" onClick={() => act(() => api.saveList(movie.id, { status: 'watched' }), 'Oznaczono jako obejrzane.')}>Obejrzane</button>
                  <button className="btn ghost" onClick={() => act(() => api.saveList(movie.id, { isFavorite: !(myState?.isFavorite) }), myState?.isFavorite ? 'Usunięto z ulubionych.' : 'Dodano do ulubionych.')}>{myState?.isFavorite ? '★ Ulubione' : '☆ Ulubione'}</button>
                  <button className="btn ghost" onClick={() => act(() => api.removeList(movie.id), 'Usunięto z listy.')}>Usuń z listy</button>
                </div>
                <div className="row">
                  <label>Twoja ocena (1-10):</label>
                  <select value={myState?.rating ?? ''} onChange={(e) => {
                    const v = e.target.value
                    if (!v) act(() => api.unrate(movie.id), 'Usunięto ocenę.')
                    else act(() => api.rate(movie.id, Number(v)), 'Zapisano ocenę.')
                  }}>
                    <option value="">Brak</option>
                    {Array.from({ length: 10 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                  <span className="muted">Status: {myState?.status === 'want_to_watch' ? 'Do obejrzenia' : myState?.status === 'watched' ? 'Obejrzane' : myState?.status === 'watching' ? 'W trakcie' : 'brak'} {myState?.isFavorite ? '• ulubione' : ''}</span>
                </div>
              </>
            )}
            {msg && <div className="success panel">{msg}</div>}
            {error && <div className="alert">{error}</div>}
          </div>
        </div>
      </div>

      <div className="section panel">
        <h2>Obsada (top)</h2>
        <div className="grid">
          {movie.cast?.length ? movie.cast.map((c: any) => (
            <div key={c.id} className="card"><div className="card-body"><strong>{c.name}</strong><div className="muted">{c.characterName || 'Rola'}</div></div></div>
          )) : <div className="muted">Brak danych o obsadzie.</div>}
        </div>
      </div>
    </div>
  )
}
