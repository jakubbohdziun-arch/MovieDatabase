import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../../db/prisma.js'
import { optionalAuth, type AuthedRequest } from '../../middleware/auth.js'
import { AppError } from '../../shared/errors.js'

const listQuery = z.object({
  q: z.string().optional(),
  genre: z.string().optional(),
  year: z.coerce.number().int().optional(),
  minRating: z.coerce.number().min(0).max(10).optional(),
  sort: z.enum(['popularity', 'rating', 'release_date', 'title']).optional().default('popularity'),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(20)
})

export async function moviesRoutes(app: FastifyInstance) {
  app.get('/api/genres', async () => {
    const genres = await prisma.genre.findMany({ orderBy: { name: 'asc' } })
    return { items: genres }
  })

  app.get('/api/movies', async (req) => {
    const q = listQuery.parse(req.query)
    const where: any = {}
    if (q.q) where.title = { contains: q.q } // SQLite: case-insensitive for ASCII; acceptable for MVP
    if (q.year) where.releaseYear = q.year
    if (q.minRating !== undefined) where.tmdbRating = { gte: q.minRating }
    if (q.genre) where.genres = { some: { genre: { name: q.genre } } }

    const orderBy: any =
      q.sort === 'rating' ? { tmdbRating: 'desc' } :
      q.sort === 'release_date' ? { releaseDate: 'desc' } :
      q.sort === 'title' ? { title: 'asc' } :
      [{ tmdbVoteCount: 'desc' }, { tmdbRating: 'desc' }]

    const [total, items] = await Promise.all([
      prisma.movie.count({ where }),
      prisma.movie.findMany({
        where,
        orderBy,
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        include: { genres: { include: { genre: true } }, stats: true }
      })
    ])

    return {
      items: items.map(m => ({
        id: m.id,
        title: m.title,
        releaseDate: m.releaseDate,
        releaseYear: m.releaseYear,
        posterPath: m.posterPath,
        tmdbRating: m.tmdbRating,
        overview: m.overview,
        genres: m.genres.map(g => g.genre.name)
      })),
      pageInfo: { page: q.page, pageSize: q.pageSize, total, totalPages: Math.max(1, Math.ceil(total / q.pageSize)) }
    }
  })

  app.get('/api/movies/:id', async (req) => {
    await optionalAuth(req as AuthedRequest)
    const id = Number((req.params as any).id)
    if (!Number.isFinite(id)) throw new AppError(400, 'BAD_REQUEST', 'Nieprawidłowe ID filmu.')
    const movie = await prisma.movie.findUnique({
      where: { id },
      include: {
        genres: { include: { genre: true } },
        stats: true,
        cast: { include: { person: true }, orderBy: { castOrder: 'asc' }, take: 10 },
        crew: { include: { person: true } }
      }
    })
    if (!movie) throw new AppError(404, 'NOT_FOUND', 'Nie znaleziono filmu.')

    const user = (req as AuthedRequest).user
    let myState = null as null | { rating: number | null; status: string | null; isFavorite: boolean }
    if (user) {
      const [rating, list] = await Promise.all([
        prisma.rating.findUnique({ where: { userId_movieId: { userId: user.id, movieId: id } } }),
        prisma.userMovieList.findUnique({ where: { userId_movieId: { userId: user.id, movieId: id } } })
      ])
      myState = { rating: rating?.score ?? null, status: list?.status ?? null, isFavorite: list?.isFavorite ?? false }
    }

    const director = movie.crew.find(c => c.job === 'Director')
    return {
      movie: {
        id: movie.id,
        title: movie.title,
        originalTitle: movie.originalTitle,
        overview: movie.overview,
        tagline: movie.tagline,
        releaseDate: movie.releaseDate,
        releaseYear: movie.releaseYear,
        runtimeMinutes: movie.runtimeMinutes,
        status: movie.status,
        posterPath: movie.posterPath,
        backdropPath: movie.backdropPath,
        tmdbRating: movie.tmdbRating,
        tmdbVoteCount: movie.tmdbVoteCount,
        genres: movie.genres.map(g => g.genre.name),
        director: director ? { id: director.person.id, name: director.person.name } : null,
        cast: movie.cast.map(c => ({ id: c.person.id, name: c.person.name, characterName: c.characterName, profilePath: c.person.profilePath })),
        stats: movie.stats
      },
      myState
    }
  })
}
