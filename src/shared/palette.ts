/** Calendar colors offered in settings. Chosen to stay readable on light and dark backgrounds. */
export const CALENDAR_COLORS = [
  '#4f7cff', // blue
  '#2fb47c', // green
  '#f0883e', // orange
  '#d65ca8', // pink
  '#8b6cf0', // violet
  '#e5484d', // red
  '#1fa5b8', // teal
  '#c79a1c', // amber
] as const

/** The first palette color no calendar uses yet; cycles through the palette when all are taken. */
export function pickNextColor(used: readonly string[]): string {
  const taken = new Set(used.map((c) => c.toLowerCase()))
  const free = CALENDAR_COLORS.find((c) => !taken.has(c))
  return free ?? CALENDAR_COLORS[used.length % CALENDAR_COLORS.length] ?? CALENDAR_COLORS[0]
}
