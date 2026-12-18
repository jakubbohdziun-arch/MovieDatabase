import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../../db/prisma.js'
import { requireAuth, type AuthedRequest } from '../../middleware/auth.js'
import { AppError } from '../../shared/errors.js'

const upsertSchema = z.object({
  status: z.enum(['want_to_watch', 'watching', 'watched']).optional(),
  isFavorite: z.boolean().optional()
})

export async function listsRoutes(app: FastifyInstance) {
  app.get('/api/me/lists', { preHandler: requireAuth }, async (req) => {
    const user = (req as AuthedRequest).user!
    const type = (req.query as any).type as string | undefined
    const where: any = { userId: user.id }
    if (type === 'favorites') where.isFavorite = true
    if (type === 'watchlist') where.status = 'want_to_watch'
    if (type === 'watched') where.status = 'watched'
    const items = await prisma.userMovieList.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: { movie: { include: { genres: { include: { genre: true } } } } }
    })
    return {
      items: items.map(i => ({
        movieId: i.movieId,
        status: i.status,
        isFavorite: i.isFavorite,
        updatedAt: i.updatedAt,
        movie: {
          id: i.movie.id,
          title: i.movie.title,
          posterPath: i.movie.posterPath,
          releaseYear: i.movie.releaseYear,
          tmdbRating: i.movie.tmdbRating,
          genres: i.movie.genres.map(g => g.genre.name)
        }
      }))
    }
  })

  app.put('/api/me/lists/:movieId', { preHandler: requireAuth }, async (req) => {
    const user = (req as AuthedRequest).user!
    const movieId = Number((req.params as any).movieId)
    const body = upsertSchema.parse(req.body)
    const movie = await prisma.movie.findUnique({ where: { id: movieId } })
    if (!movie) throw new AppError(404, 'NOT_FOUND', 'Nie znaleziono filmu.')
    const existing = await prisma.userMovieList.findUnique({ where: { userId_movieId: { userId: user.id, movieId } } })
    const entry = await prisma.userMovieList.upsert({
      where: { userId_movieId: { userId: user.id, movieId } },
      update: {
        status: body.status ?? existing?.status ?? 'want_to_watch',
        isFavorite: body.isFavorite ?? existing?.isFavorite ?? false
      },
      create: {
        userId: user.id,
        movieId,
        status: body.status ?? 'want_to_watch',
        isFavorite: body.isFavorite ?? false
      }
    })
    // refresh watchlist count
    const watchlistCount = await prisma.userMovieList.count({ where: { movieId } })
    await prisma.movieStats.upsert({
      where: { movieId },
      update: { watchlistCount, refreshedAt: new Date() },
      create: { movieId, watchlistCount, refreshedAt: new Date() }
    })
    return { entry }
  })

  app.delete('/api/me/lists/:movieId', { preHandler: requireAuth }, async (req) => {
    const user = (req as AuthedRequest).user!
    const movieId = Number((req.params as any).movieId)
    await prisma.userMovieList.deleteMany({ where: { userId: user.id, movieId } })
    const watchlistCount = await prisma.userMovieList.count({ where: { movieId } })
    await prisma.movieStats.upsert({
      where: { movieId },
      update: { watchlistCount, refreshedAt: new Date() },
      create: { movieId, watchlistCount, refreshedAt: new Date() }
    })
    return { ok: true }
  })
}
