import { env } from '../../config/env.js'

type TmdbMovie = {
  id: number
  title: string
  original_title?: string
  overview?: string
  tagline?: string
  release_date?: string
  runtime?: number
  poster_path?: string | null
  backdrop_path?: string | null
  vote_average?: number
  vote_count?: number
  original_language?: string
  genres?: { id: number; name: string }[]
}

export async function fetchPopularMovies(page = 1): Promise<TmdbMovie[]> {
  if (!env.TMDB_API_KEY) throw new Error('Brak TMDB_API_KEY')
  const url = `${env.TMDB_API_BASE_URL}/movie/popular?api_key=${env.TMDB_API_KEY}&language=pl-PL&page=${page}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`TMDB error ${res.status}`)
  const data = await res.json() as any
  return data.results || []
}

export async function fetchMovieDetails(tmdbId: number): Promise<TmdbMovie & { credits?: any }> {
  if (!env.TMDB_API_KEY) throw new Error('Brak TMDB_API_KEY')
  const url = `${env.TMDB_API_BASE_URL}/movie/${tmdbId}?api_key=${env.TMDB_API_KEY}&language=pl-PL&append_to_response=credits`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`TMDB error ${res.status}`)
  return await res.json() as any
}
