import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../../db/prisma.js'
import { requireAuth, type AuthedRequest } from '../../middleware/auth.js'
import { AppError } from '../../shared/errors.js'

const bodySchema = z.object({ score: z.number().int().min(1).max(10) })

async function refreshMovieStats(movieId: number) {
  const agg = await prisma.rating.aggregate({ where: { movieId }, _avg: { score: true }, _count: { score: true } })
  const watchlistCount = await prisma.userMovieList.count({ where: { movieId } })
  await prisma.movieStats.upsert({
    where: { movieId },
    update: { ratingCount: agg._count.score, voteAverage: agg._avg.score ?? 0, watchlistCount, refreshedAt: new Date() },
    create: { movieId, ratingCount: agg._count.score, voteAverage: agg._avg.score ?? 0, watchlistCount, refreshedAt: new Date() }
  })
}

export async function ratingsRoutes(app: FastifyInstance) {
  app.put('/api/me/ratings/:movieId', { preHandler: requireAuth }, async (req) => {
    const user = (req as AuthedRequest).user!
    const movieId = Number((req.params as any).movieId)
    const { score } = bodySchema.parse(req.body)
    const movie = await prisma.movie.findUnique({ where: { id: movieId } })
    if (!movie) throw new AppError(404, 'NOT_FOUND', 'Nie znaleziono filmu.')
    const rating = await prisma.rating.upsert({
      where: { userId_movieId: { userId: user.id, movieId } },
      update: { score },
      create: { userId: user.id, movieId, score }
    })
    await refreshMovieStats(movieId)
    return { rating }
  })

  app.delete('/api/me/ratings/:movieId', { preHandler: requireAuth }, async (req) => {
    const user = (req as AuthedRequest).user!
    const movieId = Number((req.params as any).movieId)
    await prisma.rating.deleteMany({ where: { userId: user.id, movieId } })
    await refreshMovieStats(movieId)
    return { ok: true }
  })
}
