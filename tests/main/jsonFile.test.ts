import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { JsonFile } from '../../src/main/storage/jsonFile'
import { tempDir } from '../tmp'

const Schema = z.object({ count: z.number() })
const open = async () => {
  const path = join(await tempDir(), 'nested', 'data.json')
  return { path, file: new JsonFile(path, Schema, () => ({ count: 0 })) }
}

describe('JsonFile', () => {
  it('returns the fallback when the file does not exist', async () => {
    const { file } = await open()
    expect(await file.read()).toEqual({ count: 0 })
  })

  it('writes (creating folders) and reads back', async () => {
    const { file } = await open()
    await file.write({ count: 3 })
    expect(await file.read()).toEqual({ count: 3 })
  })

  it('falls back on invalid JSON or data that fails the schema', async () => {
    const { file, path } = await open()
    await file.write({ count: 1 })
    await writeFile(path, '{ broken')
    expect(await file.read()).toEqual({ count: 0 })
    await writeFile(path, '{"count":"many"}')
    expect(await file.read()).toEqual({ count: 0 })
  })

  it('applies concurrent writes in order', async () => {
    const { file, path } = await open()
    await Promise.all([1, 2, 3, 4, 5].map((count) => file.write({ count })))
    expect(JSON.parse(await readFile(path, 'utf8'))).toEqual({ count: 5 })
  })
})
