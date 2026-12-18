import type { FastifyReply, FastifyRequest } from 'fastify'
import { prisma } from '../db/prisma.js'
import { AppError } from '../shared/errors.js'

export type AuthedRequest = FastifyRequest & { user?: { id: number; email: string; username: string; displayName: string | null } }

export async function requireAuth(req: AuthedRequest, _reply: FastifyReply) {
  const sid = req.cookies.sid
  if (!sid) throw new AppError(401, 'UNAUTHORIZED', 'Musisz być zalogowany.')
  const session = await prisma.session.findUnique({ where: { id: sid }, include: { user: true } })
  if (!session || session.expiresAt < new Date()) {
    if (session) await prisma.session.delete({ where: { id: sid } }).catch(() => {})
    throw new AppError(401, 'UNAUTHORIZED', 'Sesja wygasła. Zaloguj się ponownie.')
  }
  if (!session.user.isActive) throw new AppError(403, 'FORBIDDEN', 'Konto jest nieaktywne.')
  req.user = { id: session.user.id, email: session.user.email, username: session.user.username, displayName: session.user.displayName }
}

export async function optionalAuth(req: AuthedRequest) {
  const sid = req.cookies.sid
  if (!sid) return
  const session = await prisma.session.findUnique({ where: { id: sid }, include: { user: true } })
  if (session && session.expiresAt > new Date() && session.user.isActive) {
    req.user = { id: session.user.id, email: session.user.email, username: session.user.username, displayName: session.user.displayName }
  }
}
