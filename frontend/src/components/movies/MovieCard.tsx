import { Link } from 'react-router-dom'

export function MovieCard({ movie }: { movie: any }) {
  return (
    <article className="card">
      <Link to={`/movies/${movie.id}`}>
        {movie.posterPath ? <img className="poster" src={movie.posterPath} alt={`Plakat: ${movie.title}`} loading="lazy" /> : <div className="poster" />}
        <div className="card-body">
          <div style={{ fontWeight: 600 }}>{movie.title}</div>
          <div className="muted">{movie.releaseYear || '—'} {movie.tmdbRating ? `• ⭐ ${Number(movie.tmdbRating).toFixed(1)}` : ''}</div>
        </div>
      </Link>
    </article>
  )
}
