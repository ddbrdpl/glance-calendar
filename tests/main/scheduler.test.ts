import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RefreshScheduler } from '../../src/main/calendar/scheduler'

const MIN = 60_000

describe('RefreshScheduler', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('runs immediately on start, then every interval', async () => {
    const task = vi.fn(async () => true)
    const scheduler = new RefreshScheduler(task, () => 30 * MIN)
    await scheduler.start()
    expect(task).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(30 * MIN)
    expect(task).toHaveBeenCalledTimes(2)
    scheduler.stop()
  })

  it('retries sooner after a failure', async () => {
    const task = vi.fn(async () => false)
    const scheduler = new RefreshScheduler(task, () => 60 * MIN, 5 * MIN)
    await scheduler.start()
    await vi.advanceTimersByTimeAsync(5 * MIN)
    expect(task).toHaveBeenCalledTimes(2)
    scheduler.stop()
  })

  it('treats a thrown error as a failure', async () => {
    const task = vi.fn(async () => {
      throw new Error('boom')
    })
    const scheduler = new RefreshScheduler(task, () => 60 * MIN, 5 * MIN)
    await scheduler.start()
    await vi.advanceTimersByTimeAsync(5 * MIN)
    expect(task).toHaveBeenCalledTimes(2)
    scheduler.stop()
  })

  it('shares a run in progress and resets the timer on a manual run', async () => {
    let finish: (ok: boolean) => void = () => {}
    const task = vi.fn(() => new Promise<boolean>((resolve) => (finish = resolve)))
    const scheduler = new RefreshScheduler(task, () => 30 * MIN)
    const first = scheduler.start()
    const second = scheduler.runNow()
    finish(true)
    await Promise.all([first, second])
    expect(task).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(20 * MIN)
    const manual = scheduler.runNow()
    finish(true)
    await manual
    // The timer restarted from the manual run: nothing at the original 30-minute mark…
    await vi.advanceTimersByTimeAsync(15 * MIN)
    expect(task).toHaveBeenCalledTimes(2)
    // …but 30 minutes after the manual run.
    await vi.advanceTimersByTimeAsync(15 * MIN)
    expect(task).toHaveBeenCalledTimes(3)
    scheduler.stop()
  })

  it('stops scheduling after stop()', async () => {
    const task = vi.fn(async () => true)
    const scheduler = new RefreshScheduler(task, () => MIN)
    await scheduler.start()
    scheduler.stop()
    await vi.advanceTimersByTimeAsync(10 * MIN)
    expect(task).toHaveBeenCalledTimes(1)
  })
})
