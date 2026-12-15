import { useEffect, useMemo, type ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
import { createI18n, resolveLanguage, resolveLocale } from '@shared/i18n'
import type { Settings } from '@shared/settings'
import { LocaleContext } from '../hooks/useLocale'

interface Props {
  setting: Settings['language']
  children: ReactNode
}

/** Provides texts (`useTranslation`) and the date/time locale (`useLocale`) to the whole window. */
export function LocalizationProvider({ setting, children }: Props) {
  const language = resolveLanguage(setting, navigator.language)
  const i18n = useMemo(() => createI18n(language), [language])

  // Screen readers and hyphenation rely on the document language.
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  return (
    <I18nextProvider i18n={i18n}>
      <LocaleContext value={resolveLocale(language, navigator.language)}>{children}</LocaleContext>
    </I18nextProvider>
  )
}
