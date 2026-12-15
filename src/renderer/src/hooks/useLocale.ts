import { createContext, useContext } from 'react'

export const LocaleContext = createContext('en')

/** The locale for formatting dates and times (see `resolveLocale`). */
export const useLocale = (): string => useContext(LocaleContext)
