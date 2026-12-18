import Fastify from 'fastify'
import cors from '@fastify/cors'
import cookie from '@fastify/cookie'
import { ZodError } from 'zod'
import { env } from './config/env.js'
import { authRoutes } from './modules/auth/auth.routes.js'
import { moviesRoutes } from './modules/movies/movies.routes.js'
import { ratingsRoutes } from './modules/ratings/ratings.routes.js'
import { listsRoutes } from './modules/lists/lists.routes.js'
import { AppError } from './shared/errors.js'

export function buildApp() {
  const app = Fastify({ logger: false })

  app.register(cors, { origin: true, credentials: true })
  app.register(cookie, { secret: env.SESSION_SECRET })

  app.get('/api/health', async () => ({ ok: true, name: 'MovieDatabase API' }))

  app.register(authRoutes)
  app.register(moviesRoutes)
  app.register(ratingsRoutes)
  app.register(listsRoutes)

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ZodError) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Nieprawidłowe dane.', details: err.flatten() } })
    }
    if (err instanceof AppError) {
      return reply.status(err.statusCode).send({ error: { code: err.code, message: err.message } })
    }
    const message = err instanceof Error ? err.message : 'Błąd serwera'
    return reply.status(500).send({ error: { code: 'INTERNAL_ERROR', message } })
  })

  return app
}
