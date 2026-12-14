import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { CalendarConfig } from '@shared/settings'
import type { SecretStore } from '../settings/secretStore'
import { FetchError, fetchIcs, type FetchFn } from './fetcher'

/**
 * Where a calendar's .ics text comes from. The service does not care whether
 * that is the network or a bundled file, which is what makes demo mode and
 * tests possible without any special cases inside the service.
 */
export type IcsSource = (calendar: CalendarConfig) => Promise<string>

/** Real mode: decrypt the stored link and download it. */
export function networkSource(secrets: SecretStore, fetchFn: FetchFn): IcsSource {
  return async (calendar) => {
    const url = await secrets.get(calendar.id)
    if (!url) throw new FetchError('no-url')
    return fetchIcs(url, { fetchFn })
  }
}

/** Demo mode: read `<dir>/<calendar id>.ics`. No network, no secrets. */
export function demoSource(dir: string): IcsSource {
  return (calendar) => readFile(join(dir, `${calendar.id}.ics`), 'utf8')
}
