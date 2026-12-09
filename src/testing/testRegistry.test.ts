import { existsSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { UNTESTED_MODULES } from './testRegistry'

/**
 * The untested-module list, kept honest by walking the tree.
 *
 * A hand-maintained "modules without tests" list rots the moment a file is
 * added: the number stays written down while the tree moves on. So the
 * registry in `testRegistry.ts` is asserted in both directions — every
 * entry genuinely lacks a sibling test, and every module that lacks one is
 * in the registry — which makes adding an untested module fail here until
 * someone either tests it or writes its reason into the registry.
 */

const SRC = resolve(process.cwd(), 'src')

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(full)
    else yield full
  }
}

function isModuleFile(path: string): boolean {
  if (!/\.(ts|tsx)$/.test(path)) return false
  if (/\.(test\.ts|test\.tsx|d\.ts)$/.test(path)) return false
  if (path.endsWith('main.tsx') || path.endsWith('vite-env.d.ts')) return false
  return true
}

function relativeToSrc(path: string): string {
  return relative(SRC, path)
}

function siblingTest(moduleRelative: string): string | null {
  const absolute = join(SRC, moduleRelative)
  const stem = absolute.replace(/\.tsx?$/, '')
  for (const candidate of [`${stem}.test.ts`, `${stem}.test.tsx`]) {
    if (existsSync(candidate)) return candidate
  }
  return null
}

function untestedModules(): string[] {
  const found: string[] = []
  for (const file of walk(SRC)) {
    if (!isModuleFile(file)) continue
    const rel = `src/${relativeToSrc(file)}`
    if (!siblingTest(relativeToSrc(file))) found.push(rel)
  }
  return found.sort()
}

const registered = UNTESTED_MODULES.map((entry) => entry.module)
const lengthNote = `registry length: ${UNTESTED_MODULES.length}; actual untested modules: ${untestedModules().length}`

describe('the untested-module registry', () => {
  it('records a non-empty reason for every entry, with no duplicates', () => {
    for (const entry of UNTESTED_MODULES) {
      expect(entry.reason.trim(), `${entry.module}: ${lengthNote}`).not.toBe('')
    }
    expect(new Set(registered).size, lengthNote).toBe(registered.length)
  })

  it('contains no excluded file kinds (tests, declarations, entry points)', () => {
    for (const entry of UNTESTED_MODULES) {
      expect(isModuleFile(join(SRC, entry.module.replace(/^src\//, ''))), entry.module).toBe(true)
    }
  })

  it('lists only modules that genuinely have no sibling test', () => {
    for (const entry of UNTESTED_MODULES) {
      expect(existsSync(resolve(process.cwd(), entry.module)), entry.module).toBe(true)
      expect(
        siblingTest(entry.module.replace(/^src\//, '')),
        `${entry.module}: ${lengthNote}`,
      ).toBeNull()
    }
  })

  it('covers every module that lacks a sibling test, so a new one fails here', () => {
    const missing = untestedModules().filter((mod) => !registered.includes(mod))
    expect(missing, `${lengthNote}; unregistered untested modules`).toEqual([])
  })

  it('contains the src/gl modules not yet directly tested', () => {
    // IMP-099 graduated context/program/limits out of the registry; the
    // remaining six leave with IMP-100.
    for (const name of [
      'src/gl/texture.ts',
      'src/gl/framebuffer.ts',
      'src/gl/luts.ts',
      'src/gl/pass-colors.ts',
      'src/gl/pixel-scale.ts',
      'src/gl/quad.ts',
    ]) {
      expect(registered, `${name}: ${lengthNote}`).toContain(name)
    }
  })

  it('is sorted, so an added entry diffs in one place', () => {
    expect([...registered].sort(), lengthNote).toEqual(registered)
  })
})
