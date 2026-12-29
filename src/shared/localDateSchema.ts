import { z } from 'zod'
import { addDays } from './core/time'

/**
 * A real calendar day as `YYYY-MM-DD`, for dates that cross the IPC boundary.
 *
 * The round trip through `addDays` rejects days that do not exist: `Date` would
 * silently turn February 30 into March 2. Years before 1900 are refused because
 * the `Date` constructor reads years 0–99 as 1900–1999.
 */
export const LocalDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((date) => date >= '1900-01-01' && addDays(date, 0) === date, 'invalid-date')
