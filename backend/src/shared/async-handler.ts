import type { FastifyReply, FastifyRequest } from 'fastify'

export const ah = <T extends (req: FastifyRequest<any>, reply: FastifyReply) => Promise<any>>(fn: T) =>
  (req: FastifyRequest<any>, reply: FastifyReply) => fn(req, reply)
