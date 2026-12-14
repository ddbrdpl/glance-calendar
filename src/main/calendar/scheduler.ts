/**
 * Runs `task` periodically. After a failure it retries sooner (but never more
 * often than the normal interval allows), so a laptop that wakes up offline
 * catches up within minutes once the network is back.
 *
 * `runNow` (manual refresh, wake from sleep) resets the timer instead of adding
 * a second one, and concurrent calls share the run already in progress.
 */
export class RefreshScheduler {
  private timer: ReturnType<typeof setTimeout> | undefined
  private running: Promise<void> | undefined
  private stopped = true

  constructor(
    private readonly task: () => Promise<boolean>,
    private readonly intervalMs: () => number,
    private readonly retryMs = 5 * 60_000,
  ) {}

  start(): Promise<void> {
    this.stopped = false
    return this.runNow()
  }

  stop(): void {
    this.stopped = true
    clearTimeout(this.timer)
    this.timer = undefined
  }

  runNow(): Promise<void> {
    this.running ??= this.run().finally(() => {
      this.running = undefined
    })
    return this.running
  }

  /** Re-plans the next run, e.g. after the user changed the interval. */
  reschedule(): void {
    if (!this.stopped) this.scheduleIn(this.intervalMs())
  }

  private async run(): Promise<void> {
    clearTimeout(this.timer)
    let ok: boolean
    try {
      ok = await this.task()
    } catch {
      ok = false
    }
    if (!this.stopped) {
      const interval = this.intervalMs()
      this.scheduleIn(ok ? interval : Math.min(interval, this.retryMs))
    }
  }

  private scheduleIn(ms: number): void {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.runNow(), ms)
  }
}
