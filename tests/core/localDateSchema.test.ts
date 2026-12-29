import { describe, expect, it } from 'vitest'
import { LocalDateSchema } from '../../src/shared/localDateSchema'

const valid = (value: unknown) => LocalDateSchema.safeParse(value).success

describe('LocalDateSchema', () => {
  it.each(['1900-01-01', '2024-02-29', '2026-12-31', '9999-12-31'])('accepts %s', (date) => {
    expect(valid(date)).toBe(true)
  })

  it.each(['2026-02-29', '2026-13-01', '2026-00-10', '0050-01-01', '2026-1-1', '', null, 20260101])(
    'rejects %s',
    (value) => {
      expect(valid(value)).toBe(false)
    },
  )
})
