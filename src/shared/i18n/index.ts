import { createInstance, type i18n } from 'i18next'
import type { Settings } from '../settings'
import cs from './cs.json'
import en from './en.json'
import ru from './ru.json'

export const resources = {
  en: { translation: en },
  ru: { translation: ru },
  cs: { translation: cs },
} as const

export type Language = keyof typeof resources

// Makes `t('…')` accept only keys that exist in en.json.
declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en }
  }
}

const isLanguage = (code: string): code is Language => Object.hasOwn(resources, code)
const languageOf = (locale: string) => locale.toLowerCase().split('-')[0] ?? ''

/** The UI language: the user's choice, else the system language if we have it, else English. */
export function resolveLanguage(setting: Settings['language'], systemLocale: string): Language {
  if (setting !== 'system') return setting
  const code = languageOf(systemLocale)
  return isLanguage(code) ? code : 'en'
}

/**
 * The locale for dates and times, which is not the same as the UI language: "en-US" and
 * "en-GB" share texts but write time differently. The system's regional variant is kept
 * when it matches the language. Otherwise English means en-GB (24-hour clock), because a
 * user with, say, a Czech system does not expect "5:00 PM".
 */
export function resolveLocale(language: Language, systemLocale: string): string {
  if (languageOf(systemLocale) === language) return systemLocale
  return language === 'en' ? 'en-GB' : language
}

/** A ready-to-use i18next instance. Texts are bundled, so initialization is synchronous. */
export function createI18n(language: Language): i18n {
  const instance = createInstance()
  void instance.init({
    lng: language,
    fallbackLng: 'en',
    resources,
    initAsync: false,
    // React escapes output itself, and native menus are plain text.
    interpolation: { escapeValue: false },
  })
  return instance
}
