import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
// Load root .env first (when running from repo root or backend)
dotenv.config({ path: path.resolve(__dirname, '../../../.env') })
dotenv.config()

const schema = z.object({
  PORT: z.coerce.number().default(3001),
  SESSION_SECRET: z.string().min(10).default('dev-session-secret-change-me'),
  // Domyślnie ścieżka względna do database/prisma/schema.prisma
  DATABASE_URL: z.string().default('file:../data/dev.db'),
  TMDB_API_KEY: z.string().optional().default(''),
  TMDB_API_BASE_URL: z.string().default('https://api.themoviedb.org/3'),
  NODE_ENV: z.string().default('development')
})

export const env = schema.parse(process.env)
