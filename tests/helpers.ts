import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { CalendarEvent } from '../src/shared/core/types'

/** Local wall-clock time → epoch ms. Tests run with TZ=Europe/Prague (see vitest.config.ts). */
export const at = (localDateTime: string): number => new Date(localDateTime).getTime()

let counter = 0

export function timed(title: string, start: string, end: string): CalendarEvent {
  return {
    id: `t${++counter}`,
    calendarId: 'test',
    title,
    timing: { kind: 'timed', start: at(start), end: at(end) },
  }
}

export function allDay(title: string, startDate: string, endDate: string): CalendarEvent {
  return {
    id: `a${++counter}`,
    calendarId: 'test',
    title,
    timing: { kind: 'allDay', startDate, endDate },
  }
}

export const readFixture = (name: string): string =>
  readFileSync(join(__dirname, 'fixtures', name), 'utf8')

export const readDemo = (name: string): string =>
  readFileSync(join(__dirname, '..', 'resources', 'demo', name), 'utf8')
