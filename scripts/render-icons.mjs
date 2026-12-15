// Renders every PNG icon from the two SVG sources: `npm run icons`.
// Uses the Electron we already depend on, so no image library is needed.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { app, BrowserWindow } from 'electron'

const root = join(import.meta.dirname, '..')
const icons = [
  // electron-builder derives .ico and .icns from this one.
  ['icon.svg', 'build/icon.png', 1024],
  ['icon.svg', 'resources/icons/tray.png', 16],
  ['icon.svg', 'resources/icons/tray@1.5x.png', 24],
  ['icon.svg', 'resources/icons/tray@2x.png', 32],
  ['tray-template.svg', 'resources/icons/trayTemplate.png', 16],
  ['tray-template.svg', 'resources/icons/trayTemplate@2x.png', 32],
]

app.whenReady().then(async () => {
  const window = new BrowserWindow({ show: false })
  await window.loadURL('data:text/html,<meta charset=utf-8>')
  for (const [source, target, size] of icons) {
    const svg = readFileSync(join(root, 'resources/icons', source), 'utf8')
    const base64 = await window.webContents.executeJavaScript(`(async () => {
      const image = new Image()
      image.src = 'data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}'
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = ${size}
      canvas.getContext('2d').drawImage(image, 0, 0, ${size}, ${size})
      return canvas.toDataURL('image/png').split(',')[1]
    })()`)
    mkdirSync(dirname(join(root, target)), { recursive: true })
    writeFileSync(join(root, target), Buffer.from(base64, 'base64'))
  }
  app.quit()
})
