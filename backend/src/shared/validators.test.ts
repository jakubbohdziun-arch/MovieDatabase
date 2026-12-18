import { describe, it, expect } from 'vitest'
import { z } from 'zod'

const ratingSchema = z.object({ score: z.number().int().min(1).max(10) })

describe('rating schema', () => {
  it('akceptuje poprawną ocenę', () => {
    expect(ratingSchema.parse({ score: 8 })).toEqual({ score: 8 })
  })
  it('odrzuca ocenę poza zakresem', () => {
    expect(() => ratingSchema.parse({ score: 11 })).toThrow()
  })
})
