import { DEFAULT_SETTINGS, SettingsSchema, type Settings } from '@shared/settings'
import { JsonFile } from '../storage/jsonFile'

type Listener = (settings: Settings) => void

/**
 * In-memory settings backed by `settings.json`. Reads are synchronous (the
 * window and tray need them at startup); every update is persisted and
 * announced to subscribers.
 */
export class SettingsStore {
  private current: Settings = DEFAULT_SETTINGS
  private readonly listeners = new Set<Listener>()

  private constructor(private readonly file: JsonFile<Settings>) {}

  static async open(path: string): Promise<SettingsStore> {
    const store = new SettingsStore(new JsonFile(path, SettingsSchema, () => DEFAULT_SETTINGS))
    store.current = await store.file.read()
    return store
  }

  get(): Settings {
    return this.current
  }

  async update(change: (current: Settings) => Settings): Promise<Settings> {
    const next = SettingsSchema.parse(change(this.current))
    this.current = next
    await this.file.write(next)
    for (const listener of this.listeners) listener(next)
    return next
  }

  onChange(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
}
