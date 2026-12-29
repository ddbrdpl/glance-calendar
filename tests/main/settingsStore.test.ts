import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { logger } from '../../src/main/logger'
import { SettingsStore } from '../../src/main/settings/settingsStore'
import { readFixture } from '../helpers'
import { tempDir } from '../tmp'

vi.mock('../../src/main/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

describe('settings.json from v0.1.0', () => {
  const old = JSON.parse(readFixture('settings-v0.1.0.json')) as Record<string, unknown>
  const openOld = async () => {
    const path = join(await tempDir(), 'settings.json')
    await writeFile(path, JSON.stringify(old))
    return { path, store: await SettingsStore.open(path) }
  }

  it('loads without warnings: old values stay, new ones get defaults', async () => {
    const { store } = await openOld()
    expect(store.get()).toEqual({
      ...old,
      categories: null,
      scheduleCategoryId: null,
      showHours: true,
    })
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('still has every old value after the new version saves the file', async () => {
    const { path, store } = await openOld()
    await store.update((s) => ({ ...s, categories: [] }))
    expect(JSON.parse(await readFile(path, 'utf8'))).toMatchObject(old)
    expect((await SettingsStore.open(path)).get().categories).toEqual([])
  })
})
