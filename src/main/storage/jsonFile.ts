import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { z } from 'zod'
import { logger } from '../logger'

/**
 * A JSON document on disk, validated with a zod schema on every read.
 *
 * - Writes are atomic (temp file + rename), so a crash mid-write never leaves
 *   a half-written file behind.
 * - Writes are serialized through a promise chain, so two quick saves cannot
 *   interleave.
 * - A missing or corrupt file yields `fallback` instead of crashing the app.
 */
export class JsonFile<T> {
  private queue: Promise<unknown> = Promise.resolve()

  constructor(
    readonly path: string,
    private readonly schema: z.ZodType<T>,
    private readonly fallback: () => T,
  ) {}

  async read(): Promise<T> {
    let raw: string
    try {
      raw = await readFile(this.path, 'utf8')
    } catch {
      return this.fallback()
    }
    try {
      const result = this.schema.safeParse(JSON.parse(raw))
      if (result.success) return result.data
    } catch {
      // fall through: invalid JSON
    }
    logger.warn(`Ignoring invalid data in ${this.path}`)
    return this.fallback()
  }

  write(value: T): Promise<void> {
    const task = this.queue.then(async () => {
      await mkdir(dirname(this.path), { recursive: true })
      const tmp = `${this.path}.tmp`
      await writeFile(tmp, JSON.stringify(value, null, 2), 'utf8')
      await rename(tmp, this.path)
    })
    // Keep the chain alive even if this write fails; the caller still sees the error.
    this.queue = task.catch(() => undefined)
    return task
  }

  async delete(): Promise<void> {
    await this.queue
    await rm(this.path, { force: true })
  }
}
