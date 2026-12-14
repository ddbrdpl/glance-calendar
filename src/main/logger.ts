/**
 * The only way main-process code writes logs.
 *
 * Calendar links are secrets: anyone with the link can read the calendar. Errors
 * from fetch, URL parsing or Electron can quote the URL, so every message,
 * including error stacks, passes through `redact` before it is printed.
 */

const URL_PATTERN = /\b(?:https?|webcal):\/\/[^\s"'<>)]+/gi

export function redact(text: string): string {
  return text.replace(URL_PATTERN, '[url]')
}

function format(arg: unknown): string {
  if (arg instanceof Error) return redact(arg.stack ?? `${arg.name}: ${arg.message}`)
  if (typeof arg === 'string') return redact(arg)
  try {
    return redact(JSON.stringify(arg))
  } catch {
    return '[unserializable]'
  }
}

const write =
  (sink: (line: string) => void, level: string) =>
  (...args: unknown[]): void =>
    sink(`[${new Date().toISOString()}] ${level} ${args.map(format).join(' ')}`)

export const logger = {
  // eslint-disable-next-line no-console -- the logger is the one place allowed to print
  info: write((line) => console.log(line), 'INFO'),
  warn: write((line) => console.warn(line), 'WARN'),
  error: write((line) => console.error(line), 'ERROR'),
}
