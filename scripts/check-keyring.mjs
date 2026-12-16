// Run by .github/workflows/linux-keyring.yml: electron scripts/check-keyring.mjs <expected backend>
import { app, safeStorage } from 'electron'

const expected = process.argv.at(-1)

app
  .whenReady()
  .then(async () => {
    const secret = 'https://calendar.example/secret.ics'
    const encrypted = await safeStorage.encryptStringAsync(secret)
    const { result } = await safeStorage.decryptStringAsync(encrypted)
    const backend = safeStorage.getSelectedStorageBackend()

    process.stdout.write(
      `backend: ${backend}, expected: ${expected}, round trip: ${result === secret}` + '\n',
    )
    app.exit(backend === expected && result === secret ? 0 : 1)
  })
  .catch((error) => {
    console.error(error)
    app.exit(1)
  })
