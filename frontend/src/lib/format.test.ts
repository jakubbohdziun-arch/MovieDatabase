import { describe, it, expect } from 'vitest'
import { formatYear } from './format'

describe('formatYear', () => {
  it('zwraca rok lub myślnik', () => {
    expect(formatYear(2010)).toBe('2010')
    expect(formatYear(null)).toBe('—')
  })
})
