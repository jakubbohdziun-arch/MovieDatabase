import { prisma } from '../../db/prisma.js'
import { env } from '../../config/env.js'
import { fetchPopularMovies, fetchMovieDetails } from './tmdb.client.js'

async function upsertFromTmdb(tmdbId: number) {
  const d = await fetchMovieDetails(tmdbId)
  const releaseYear = d.release_date ? Number(d.release_date.slice(0, 4)) : null
  const movie = await prisma.movie.upsert({
    where: { tmdbId: d.id },
    update: {
      title: d.title,
      originalTitle: d.original_title ?? null,
      overview: d.overview ?? null,
      tagline: d.tagline ?? null,
      releaseDate: d.release_date || null,
      releaseYear,
      runtimeMinutes: d.runtime ?? null,
      posterPath: d.poster_path ?? null,
      backdropPath: d.backdrop_path ?? null,
      tmdbRating: d.vote_average ?? null,
      tmdbVoteCount: d.vote_count ?? null,
      originalLanguage: d.original_language ?? null
    },
    create: {
      tmdbId: d.id,
      title: d.title,
      originalTitle: d.original_title ?? null,
      overview: d.overview ?? null,
      tagline: d.tagline ?? null,
      releaseDate: d.release_date || null,
      releaseYear,
      runtimeMinutes: d.runtime ?? null,
      posterPath: d.poster_path ?? null,
      backdropPath: d.backdrop_path ?? null,
      tmdbRating: d.vote_average ?? null,
      tmdbVoteCount: d.vote_count ?? null,
      originalLanguage: d.original_language ?? null
    }
  })

  for (const g of d.genres || []) {
    const genre = await prisma.genre.upsert({ where: { tmdbId: g.id }, update: { name: g.name }, create: { tmdbId: g.id, name: g.name } })
    await prisma.movieGenre.upsert({ where: { movieId_genreId: { movieId: movie.id, genreId: genre.id } }, update: {}, create: { movieId: movie.id, genreId: genre.id } })
  }

  const credits = d.credits || {}
  const cast = (credits.cast || []).slice(0, 8)
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i]
    const person = await prisma.person.upsert({
      where: { tmdbId: p.id },
      update: { name: p.name, profilePath: p.profile_path ?? null },
      create: { tmdbId: p.id, name: p.name, profilePath: p.profile_path ?? null }
    })
    await prisma.movieCast.upsert({
      where: { movieId_personId: { movieId: movie.id, personId: person.id } },
      update: { characterName: p.character ?? null, castOrder: i },
      create: { movieId: movie.id, personId: person.id, characterName: p.character ?? null, castOrder: i }
    })
  }
  const directors = (credits.crew || []).filter((c: any) => c.job === 'Director').slice(0, 2)
  for (const p of directors) {
    const person = await prisma.person.upsert({
      where: { tmdbId: p.id },
      update: { name: p.name, profilePath: p.profile_path ?? null },
      create: { tmdbId: p.id, name: p.name, profilePath: p.profile_path ?? null }
    })
    await prisma.movieCrew.upsert({
      where: { movieId_personId_department_job: { movieId: movie.id, personId: person.id, department: 'Directing', job: 'Director' } },
      update: {},
      create: { movieId: movie.id, personId: person.id, department: 'Directing', job: 'Director' }
    })
  }

  await prisma.movieStats.upsert({
    where: { movieId: movie.id },
    update: { refreshedAt: new Date() },
    create: { movieId: movie.id, refreshedAt: new Date() }
  })
}

async function main() {
  if (!env.TMDB_API_KEY) {
    console.log('Brak TMDB_API_KEY. Pomijam sync TMDB (użyj seed demo: pnpm db:seed).')
    return
  }
  const pages = Number(process.env.TMDB_PAGES || '1')
  let count = 0
  for (let page = 1; page <= pages; page++) {
    const list = await fetchPopularMovies(page)
    for (const m of list) {
      await upsertFromTmdb(m.id)
      count++
      console.log(`Zsynchronizowano: ${m.title}`)
    }
  }
  console.log(`Gotowe. Zsynchronizowano filmów: ${count}`)
}

main().catch((e) => { console.error(e); process.exit(1) }).finally(async () => { await prisma.$disconnect() })
