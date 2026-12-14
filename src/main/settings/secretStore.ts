import { z } from 'zod'
import type { SecretProtection } from '@shared/calendarState'
import { logger } from '../logger'
import { JsonFile } from '../storage/jsonFile'

/**
 * The encryption primitive, abstracted so the store can be unit-tested without
 * Electron. The real implementation wraps `safeStorage` (see electronCipher.ts).
 */
export interface Cipher {
  isAvailable(): Promise<boolean>
  encrypt(plainText: string): Promise<Buffer>
  decrypt(data: Buffer): Promise<{ value: string; shouldReEncrypt: boolean }>
  /** Linux only: the keyring backend Electron picked, e.g. `gnome_libsecret` or `basic_text`. */
  linuxBackend(): string | null
}

const StoredSecretSchema = z.discriminatedUnion('encrypted', [
  z.object({ encrypted: z.literal(true), data: z.string() }),
  z.object({ encrypted: z.literal(false), data: z.string() }),
])
const SecretsFileSchema = z.record(z.string(), StoredSecretSchema)
type SecretsFile = z.infer<typeof SecretsFileSchema>

/**
 * Stores calendar URLs, keyed by calendar id, in `secrets.json`.
 *
 * Values are encrypted with the OS keychain when available. If not (Linux with no
 * keyring), they are still stored so the app works, and `protection()` reports it
 * so the settings screen can warn the user.
 */
export class SecretStore {
  private readonly file: JsonFile<SecretsFile>

  constructor(
    path: string,
    private readonly cipher: Cipher,
  ) {
    this.file = new JsonFile(path, SecretsFileSchema, () => ({}))
  }

  async protection(): Promise<SecretProtection> {
    if (!(await this.cipher.isAvailable())) return 'unavailable'
    // With `basic_text`, Electron encrypts with a hard-coded password: not real protection.
    if (this.cipher.linuxBackend() === 'basic_text') return 'basic_text'
    return 'os'
  }

  async get(id: string): Promise<string | undefined> {
    const stored = (await this.file.read())[id]
    if (!stored) return undefined
    if (!stored.encrypted) return stored.data
    try {
      const { value, shouldReEncrypt } = await this.cipher.decrypt(
        Buffer.from(stored.data, 'base64'),
      )
      // The OS rotated the key; store the value again with the new one.
      if (shouldReEncrypt) await this.set(id, value)
      return value
    } catch {
      // E.g. the keyring changed. The user has to paste the link again.
      logger.warn(`Could not decrypt the link of calendar ${id}`)
      return undefined
    }
  }

  async set(id: string, value: string): Promise<void> {
    const all = await this.file.read()
    all[id] = (await this.cipher.isAvailable())
      ? { encrypted: true, data: (await this.cipher.encrypt(value)).toString('base64') }
      : { encrypted: false, data: value }
    await this.file.write(all)
  }

  async delete(id: string): Promise<void> {
    const all = await this.file.read()
    if (!(id in all)) return
    delete all[id]
    await this.file.write(all)
  }
}
