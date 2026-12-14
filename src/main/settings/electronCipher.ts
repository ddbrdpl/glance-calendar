import { safeStorage } from 'electron'
import type { Cipher } from './secretStore'

/** `Cipher` backed by Electron's safeStorage (DPAPI / Keychain / libsecret / KWallet). */
export const electronCipher: Cipher = {
  isAvailable: () => safeStorage.isAsyncEncryptionAvailable(),
  encrypt: (plainText) => safeStorage.encryptStringAsync(plainText),
  decrypt: async (data) => {
    const { result, shouldReEncrypt } = await safeStorage.decryptStringAsync(data)
    return { value: result, shouldReEncrypt }
  },
  linuxBackend: () =>
    process.platform === 'linux' ? safeStorage.getSelectedStorageBackend() : null,
}
