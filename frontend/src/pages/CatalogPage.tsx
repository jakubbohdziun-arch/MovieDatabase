import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { MovieCard } from '../components/movies/MovieCard'

export function CatalogPage() {
  const [q, setQ] = useState('')
  const [genre, setGenre] = useState('')
  const [year, setYear] = useState('')
  const [minRating, setMinRating] = useState('')
  const [sort, setSort] = useState('popularity')
  const [page, setPage] = useState(1)
  const [genres, setGenres] = useState<{ id: number; name: string }[]>([])
  const [data, setData] = useState<{ items: any[]; pageInfo: any } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => { api.genres().then(r => setGenres(r.items)).catch(() => {}) }, [])

  useEffect(() => {
    setLoading(true); setError('')
    api.movies({ q: q || undefined, genre: genre || undefined, year: year || undefined, minRating: minRating || undefined, sort, page })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [q, genre, year, minRating, sort, page])

  return (
    <div className="container">
      <div className="section">
        <h1>Katalog filmów</h1>
        <p className="muted">Szukaj, filtruj i odkrywaj filmy. Zaloguj się, aby oceniać i tworzyć listy.</p>
      </div>

      <div className="panel section">
        <div className="row">
          <input placeholder="Szukaj po tytule..." value={q} onChange={e => { setPage(1); setQ(e.target.value) }} />
          <select value={genre} onChange={e => { setPage(1); setGenre(e.target.value) }}>
            <option value="">Wszystkie gatunki</option>
            {genres.map(g => <option key={g.id} value={g.name}>{g.name}</option>)}
          </select>
          <input placeholder="Rok" value={year} onChange={e => { setPage(1); setYear(e.target.value.replace(/\D/g, '')) }} style={{ width: 100 }} />
          <input placeholder="Min. ocena" value={minRating} onChange={e => { setPage(1); setMinRating(e.target.value) }} style={{ width: 110 }} />
          <select value={sort} onChange={e => { setPage(1); setSort(e.target.value) }}>
            <option value="popularity">Popularność</option>
            <option value="rating">Ocena</option>
            <option value="release_date">Data premiery</option>
            <option value="title">Tytuł</option>
          </select>
        </div>
      </div>

      {error && <div className="alert section">{error}</div>}
      {loading && <div className="section">Ładowanie...</div>}
      {!loading && data && data.items.length === 0 && <div className="panel section">Brak wyników. Spróbuj zmienić filtry.</div>}

      {!loading && data && data.items.length > 0 && (
        <>
          <div className="grid section">
            {data.items.map((m: any) => <MovieCard key={m.id} movie={m} />)}
          </div>
          <div className="row section" style={{ justifyContent: 'space-between' }}>
            <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Poprzednia</button>
            <span className="muted">Strona {data.pageInfo.page} z {data.pageInfo.totalPages} (łącznie: {data.pageInfo.total})</span>
            <button className="btn ghost" disabled={page >= data.pageInfo.totalPages} onClick={() => setPage(p => p + 1)}>Następna</button>
          </div>
        </>
      )}
    </div>
  )
}
