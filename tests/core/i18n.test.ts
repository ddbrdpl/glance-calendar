import { describe, expect, it } from 'vitest'
import { createI18n, resolveLanguage, resolveLocale, resources } from '../../src/shared/i18n'

/** Flattens nested texts to `section.key` → text. */
function flatten(node: object, prefix = ''): Map<string, string> {
  const result = new Map<string, string>()
  for (const [key, value] of Object.entries(node) as [string, string | object][]) {
    if (typeof value === 'string') result.set(prefix + key, value)
    else for (const [k, v] of flatten(value, `${prefix}${key}.`)) result.set(k, v)
  }
  return result
}

const PLURAL = /_(zero|one|two|few|many|other)$/
const base = (key: string) => key.replace(PLURAL, '')
const placeholders = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort()
const english = flatten(resources.en.translation)

describe.each(['ru', 'cs'] as const)('%s texts', (language) => {
  const texts = flatten(resources[language].translation)

  it('have exactly the same keys as English', () => {
    const keys = (map: Map<string, string>) => [...new Set([...map.keys()].map(base))].sort()
    expect(keys(texts)).toEqual(keys(english))
  })

  it('have every plural form the language needs', () => {
    const forms = new Intl.PluralRules(language).resolvedOptions().pluralCategories
    const plurals = new Set([...english.keys()].filter((k) => PLURAL.test(k)).map(base))
    expect(plurals.size).toBeGreaterThan(0)
    for (const key of plurals) {
      for (const form of forms) expect(texts.has(`${key}_${form}`), `${key}_${form}`).toBe(true)
    }
  })

  it('use the same placeholders as English', () => {
    for (const [key, text] of texts) {
      if (PLURAL.test(key)) continue
      expect(placeholders(text), key).toEqual(placeholders(english.get(key) ?? ''))
    }
  })
})

describe('plurals', () => {
  const found = (language: 'ru' | 'cs', count: number) =>
    createI18n(language).t('form.linkWorks', { count })

  it('follow the rules of each language', () => {
    expect(found('ru', 1)).toContain('1 событие.')
    expect(found('ru', 3)).toContain('3 события.')
    expect(found('ru', 11)).toContain('11 событий.')
    expect(found('cs', 1)).toContain('1 událost.')
    expect(found('cs', 3)).toContain('3 události.')
    expect(found('cs', 5)).toContain('5 událostí.')
  })
})

describe('language and locale', () => {
  it('follows the system unless the user chose a language', () => {
    expect(resolveLanguage('system', 'cs-CZ')).toBe('cs')
    expect(resolveLanguage('system', 'de-DE')).toBe('en')
    expect(resolveLanguage('ru', 'cs-CZ')).toBe('ru')
  })

  it('keeps the regional variant, and uses 24-hour English elsewhere', () => {
    expect(resolveLocale('en', 'en-US')).toBe('en-US')
    expect(resolveLocale('en', 'cs-CZ')).toBe('en-GB')
    expect(resolveLocale('ru', 'cs-CZ')).toBe('ru')
  })
})
