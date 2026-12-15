import type { WindowBounds } from '@shared/settings'

export const WIDGET_SIZE = { width: 360, height: 560 } as const
const MARGIN = 24
/** How much of the widget's top edge must be on a screen for it to count as reachable. */
const MIN_VISIBLE = { width: 80, height: 40 } as const

type Rect = WindowBounds

function isReachable(bounds: Rect, area: Rect): boolean {
  const overlapX =
    Math.min(bounds.x + bounds.width, area.x + area.width) - Math.max(bounds.x, area.x)
  // Only the top strip matters: that is the part the user can grab.
  const topIsInside = bounds.y >= area.y && bounds.y + MIN_VISIBLE.height <= area.y + area.height
  return overlapX >= MIN_VISIBLE.width && topIsInside
}

/**
 * Where to put the widget: the saved position if it is still reachable on some
 * screen, otherwise the top-right corner of the primary one. A saved position
 * becomes unreachable when a monitor is unplugged or the resolution changes.
 */
export function placeWidget(
  saved: WindowBounds | undefined,
  workAreas: readonly Rect[],
  primary: Rect,
): WindowBounds {
  if (saved) {
    const bounds = { x: saved.x, y: saved.y, ...WIDGET_SIZE }
    if (workAreas.some((area) => isReachable(bounds, area))) return bounds
  }
  return {
    x: primary.x + primary.width - WIDGET_SIZE.width - MARGIN,
    y: primary.y + MARGIN,
    ...WIDGET_SIZE,
  }
}
