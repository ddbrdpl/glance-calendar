import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { CacheStore } from '../../src/main/calendar/cacheStore'
import { CalendarService } from '../../src/main/calendar/calendarService'
import { FetchError } from '../../src/main/calendar/fetcher'
import type { IcsSource } from '../../src/main/calendar/sources'
import { SettingsStore } from '../../src/main/settings/settingsStore'
import type { CalendarConfig } from '../../src/shared/settings'
import { at } from '../helpers'
import { tempDir } from '../tmp'

vi.mock('../../src/main/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const NOW = at('2026-03-10T12:00')

const ics = (title: string) =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    `UID:${title}@test`,
    'DTSTAMP:20260101T000000Z',
    'DTSTART:20260310T090000',
    'DTEND:20260310T100000',
    `SUMMARY:${title}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

const calendar = (id: string, enabled = true): CalendarConfig => ({
  id,
  name: id.toUpperCase(),
  color: '#112233',
  enabled,
})

/** A source whose answer per calendar can be changed between refreshes. */
function fakeSource(answers: Record<string, string | FetchError>) {
  const source: IcsSource = async (c) => {
    const answer = answers[c.id]
    if (answer === undefined) throw new FetchError('no-url')
    if (answer instanceof FetchError) throw answer
    return answer
  }
  return { source, answers }
}

async function setup(calendars: CalendarConfig[], answers: Record<string, string | FetchError>) {
  const dir = await tempDir()
  const settings = await SettingsStore.open(join(dir, 'settings.json'))
  await settings.update((s) => ({ ...s, calendars }))
  const cache = new CacheStore(join(dir, 'cache'))
  const fake = fakeSource(answers)
  const create = () => new CalendarService({ settings, cache, source: fake.source, now: () => NOW })
  return { service: create(), create, fake }
}

const titles = (service: CalendarService) =>
  service
    .getState()
    .events.map((e) => e.title)
    .sort()

describe('CalendarService', () => {
  it('loads every enabled calendar', async () => {
    const { service } = await setup([calendar('a'), calendar('b'), calendar('off', false)], {
      a: ics('Alpha'),
      b: ics('Beta'),
      off: ics('Hidden'),
    })
    expect(await service.refresh()).toBe(true)
    expect(titles(service)).toEqual(['Alpha', 'Beta'])
    expect(service.getState().calendars.map((c) => c.id)).toEqual(['a', 'b'])
    expect(service.getState().calendars[0]).toMatchObject({ name: 'A', lastSuccessAt: NOW })
  })

  it('keeps cached data and flags offline when a refresh fails', async () => {
    const { service, fake } = await setup([calendar('a'), calendar('b')], {
      a: ics('Alpha'),
      b: ics('Beta'),
    })
    await service.refresh()
    fake.answers['a'] = new FetchError('network')

    expect(await service.refresh()).toBe(false)
    expect(titles(service)).toEqual(['Alpha', 'Beta'])
    const state = service.getState()
    expect(state.offline).toBe(true)
    expect(state.calendars[0]).toMatchObject({ id: 'a', error: 'network', lastSuccessAt: NOW })
    expect(state.calendars[1]?.error).toBeUndefined()
  })

  it('shows cached data from disk right after a restart', async () => {
    const { service, create } = await setup([calendar('a')], { a: ics('Alpha') })
    await service.refresh()

    const restarted = create()
    await restarted.init()
    expect(titles(restarted)).toEqual(['Alpha'])
  })

  it('reports an error without data for a calendar that never loaded', async () => {
    const { service } = await setup([calendar('a')], { a: new FetchError('http', 403) })
    await service.refresh()
    expect(service.getState()).toMatchObject({
      events: [],
      offline: false,
      calendars: [{ id: 'a', error: 'http' }],
    })
  })

  it('announces refreshing state and results to listeners', async () => {
    const { service } = await setup([calendar('a')], { a: ics('Alpha') })
    const states: boolean[] = []
    service.onChange((s) => states.push(s.refreshing))
    await service.refresh()
    expect(states).toEqual([true, false])
  })

  it('forgets a removed calendar and its cache', async () => {
    const { service, create } = await setup([calendar('a')], { a: ics('Alpha') })
    await service.refresh()
    await service.forget('a')
    const restarted = create()
    await restarted.init()
    expect(titles(restarted)).toEqual([])
  })
})

describe('CacheStore', () => {
  it('refuses ids that could escape the cache folder', async () => {
    const cache = new CacheStore(await tempDir())
    await expect(cache.read('../settings')).rejects.toThrow('Invalid calendar id')
  })
})
