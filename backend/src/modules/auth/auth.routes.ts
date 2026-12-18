import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import { prisma } from '../../db/prisma.js'
import { AppError } from '../../shared/errors.js'
import { requireAuth, type AuthedRequest } from '../../middleware/auth.js'

const registerSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  displayName: z.string().max(100).optional()
})
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) })

function makeSessionId() { return crypto.randomBytes(32).toString('hex') }

export async function authRoutes(app: FastifyInstance) {
  app.post('/api/auth/register', async (req, reply) => {
    const body = registerSchema.parse(req.body)
    const email = body.email.toLowerCase().trim()
    const exists = await prisma.user.findFirst({ where: { OR: [{ email }, { username: body.username }] } })
    if (exists) throw new AppError(409, 'CONFLICT', 'Użytkownik o podanym emailu lub nazwie już istnieje.')
    const passwordHash = await bcrypt.hash(body.password, 10)
    const user = await prisma.user.create({ data: { username: body.username.trim(), email, passwordHash, displayName: body.displayName?.trim() || null } })
    const sid = makeSessionId()
    await prisma.session.create({ data: { id: sid, userId: user.id, expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7) } })
    reply.setCookie('sid', sid, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 })
    return { user: { id: user.id, email: user.email, username: user.username, displayName: user.displayName } }
  })

  app.post('/api/auth/login', async (req, reply) => {
    const body = loginSchema.parse(req.body)
    const email = body.email.toLowerCase().trim()
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user || !user.isActive) throw new AppError(401, 'INVALID_CREDENTIALS', 'Nieprawidłowy email lub hasło.')
    const ok = await bcrypt.compare(body.password, user.passwordHash)
    if (!ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'Nieprawidłowy email lub hasło.')
    const sid = makeSessionId()
    await prisma.session.create({ data: { id: sid, userId: user.id, expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7) } })
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
    reply.setCookie('sid', sid, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 })
    return { user: { id: user.id, email: user.email, username: user.username, displayName: user.displayName } }
  })

  app.post('/api/auth/logout', async (req, reply) => {
    const sid = req.cookies.sid
    if (sid) await prisma.session.delete({ where: { id: sid } }).catch(() => {})
    reply.clearCookie('sid', { path: '/' })
    return { ok: true }
  })

  app.get('/api/auth/me', async (req) => {
    const sid = (req as AuthedRequest).cookies.sid
    if (!sid) return { user: null }
    const session = await prisma.session.findUnique({ where: { id: sid }, include: { user: true } })
    if (!session || session.expiresAt < new Date()) return { user: null }
    const u = session.user
    return { user: { id: u.id, email: u.email, username: u.username, displayName: u.displayName } }
  })

  app.get('/api/auth/me/protected', { preHandler: requireAuth }, async (req) => {
    return { user: (req as AuthedRequest).user }
  })
}
