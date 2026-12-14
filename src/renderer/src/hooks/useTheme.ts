import { useEffect } from 'react'
import type { Settings } from '@shared/settings'

/**
 * Applies the theme setting. "system" removes the override so CSS follows the
 * OS through `color-scheme: light dark`; light/dark pin one side of light-dark().
 */
export function useTheme(theme: Settings['theme'] | undefined): void {
  useEffect(() => {
    const root = document.documentElement
    if (!theme || theme === 'system') delete root.dataset['theme']
    else root.dataset['theme'] = theme
  }, [theme])
}
