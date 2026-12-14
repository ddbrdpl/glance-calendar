import { join } from 'node:path'
import { app } from 'electron'

/** Every file the app writes lives under userData (a separate folder in demo mode). */
export const userDataPaths = () => {
  const root = app.getPath('userData')
  return {
    settings: join(root, 'settings.json'),
    secrets: join(root, 'secrets.json'),
    cacheDir: join(root, 'calendar-cache'),
  }
}

/** Bundled read-only resources: the repo's `resources/` in dev, `<app>/resources/` when packaged. */
export const resourcePath = (...segments: string[]): string =>
  app.isPackaged
    ? join(process.resourcesPath, ...segments)
    : join(app.getAppPath(), 'resources', ...segments)
