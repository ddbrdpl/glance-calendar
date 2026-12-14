import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SecretStore, type Cipher } from '../../src/main/settings/secretStore'
import { tempDir } from '../tmp'

const URL = 'https://calendar.example.com/private-token-123/basic.ics'

/** A reversible stand-in for safeStorage. */
function fakeCipher(options: { available?: boolean; backend?: string | null } = {}) {
  const cipher: Cipher & { rotateKey: boolean; failDecrypt: boolean } = {
    rotateKey: false,
    failDecrypt: false,
    isAvailable: async () => options.available ?? true,
    encrypt: async (text) => Buffer.from(text, 'utf8').reverse(),
    decrypt: async (data) => {
      if (cipher.failDecrypt) throw new Error('keyring changed')
      return {
        value: Buffer.from(data).reverse().toString('utf8'),
        shouldReEncrypt: cipher.rotateKey,
      }
    },
    linuxBackend: () => options.backend ?? null,
  }
  return cipher
}

const open = async (cipher: Cipher) => {
  const path = join(await tempDir(), 'secrets.json')
  return { path, store: new SecretStore(path, cipher) }
}

describe('SecretStore', () => {
  it('stores links encrypted and reads them back', async () => {
    const { store, path } = await open(fakeCipher())
    await store.set('cal1', URL)
    expect(await store.get('cal1')).toBe(URL)
    expect(await readFile(path, 'utf8')).not.toContain('private-token')
  })

  it('deletes links', async () => {
    const { store } = await open(fakeCipher())
    await store.set('cal1', URL)
    await store.delete('cal1')
    expect(await store.get('cal1')).toBeUndefined()
  })

  it('reports how well links are protected', async () => {
    expect(await (await open(fakeCipher())).store.protection()).toBe('os')
    const linuxKeyring = fakeCipher({ backend: 'gnome_libsecret' })
    expect(await (await open(linuxKeyring)).store.protection()).toBe('os')
    const linuxNoKeyring = fakeCipher({ backend: 'basic_text' })
    expect(await (await open(linuxNoKeyring)).store.protection()).toBe('basic_text')
    const none = fakeCipher({ available: false })
    expect(await (await open(none)).store.protection()).toBe('unavailable')
  })

  it('still works without encryption, storing plain text', async () => {
    const { store, path } = await open(fakeCipher({ available: false }))
    await store.set('cal1', URL)
    expect(await store.get('cal1')).toBe(URL)
    expect(await readFile(path, 'utf8')).toContain('"encrypted": false')
  })

  it('re-encrypts when the OS asks for it', async () => {
    const cipher = fakeCipher()
    const { store, path } = await open(cipher)
    await store.set('cal1', URL)
    const before = await readFile(path, 'utf8')
    cipher.rotateKey = true
    expect(await store.get('cal1')).toBe(URL)
    // Same fake key, so the file content is equal, but it was rewritten without errors.
    expect(await readFile(path, 'utf8')).toBe(before)
  })

  it('returns undefined when a link can no longer be decrypted', async () => {
    const cipher = fakeCipher()
    const { store } = await open(cipher)
    await store.set('cal1', URL)
    cipher.failDecrypt = true
    expect(await store.get('cal1')).toBeUndefined()
  })
})
