import { app } from 'electron'
import type { TFunction } from 'i18next'
import { createI18n, resolveLanguage, resolveLocale, type Language } from '@shared/i18n'
import type { SettingsStore } from './settings/settingsStore'

/** Texts and formats for the native parts of the app (tray, window titles). */
export class Localization {
  private language: Language
  private translate: TFunction

  constructor(private readonly settings: SettingsStore) {
    this.language = this.resolve()
    this.translate = createI18n(this.language).t
  }

  /** Always in the current language: read it when needed, do not keep a copy. */
  get t(): TFunction {
    const language = this.resolve()
    if (language !== this.language) {
      this.language = language
      this.translate = createI18n(language).t
    }
    return this.translate
  }

  get locale(): string {
    return resolveLocale(this.resolve(), app.getLocale())
  }

  private resolve(): Language {
    return resolveLanguage(this.settings.get().language, app.getLocale())
  }
}
