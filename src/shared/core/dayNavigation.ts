import { addDays, localMidnight } from './time'
import type { LocalDate } from './types'

/**
 * The day the user browsed to, or `null` for "today, whatever day that is".
 *
 * Storing `null` instead of today's date is what makes the widget roll over at midnight and
 * after sleep: nothing has to notice the change, because the shown day is derived from the
 * current time. A concrete date stays put until the user leaves it.
 */
export type SelectedDay = LocalDate | null

export const shownDay = (selected: SelectedDay, today: LocalDate): LocalDate => selected ?? today

/** Today's date always becomes `null`, so arriving at today by any route follows it again. */
export const selectDay = (day: LocalDate, today: LocalDate): SelectedDay =>
  day === today ? null : day

export const stepDay = (selected: SelectedDay, today: LocalDate, days: number): SelectedDay =>
  selectDay(addDays(shownDay(selected, today), days), today)

/** Calendar days from one date to another; negative when `to` is earlier. */
export function daysBetween(from: LocalDate, to: LocalDate): number {
  // Rounding absorbs the hour that DST adds to or removes from the difference.
  return Math.round((localMidnight(to) - localMidnight(from)) / 86_400_000)
}
