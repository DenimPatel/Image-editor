import { describe, expect, it } from 'vitest'
import { createDoc } from '../../model/defaults'
import { createTextLayer } from '../../features/layers/factory'
import type { Doc } from '../../model/types'
import { parseRecipeFileText, recipeFileName, serializeRecipeFile } from './recipeFile'
import { applyRecipe } from './recipes'

function docWithLook(): Doc {
  const doc = createDoc({
    source: { assetId: 'asset_x', width: 640, height: 480, name: 'photo', mime: 'image/png' },
  })
  doc.adjust.exposure = 0.7
  doc.look = { id: 'kodak-portra', amount: 0.8 }
  doc.layers = [createTextLayer('Hello')]
  return doc
}

describe('serializeRecipeFile', () => {
  it('round-trips on the bytes: colour sections equal, layers and source excluded', () => {
    const doc = docWithLook()
    const { text } = serializeRecipeFile(doc, 'warm sunset')
    const parsed = JSON.parse(text) as Record<string, unknown>
    expect(parsed.layers).toBeUndefined()
    expect(parsed.source).toBeUndefined()
    expect(parsed.output).toBeUndefined()
    expect(parsed.passport).toBeUndefined()

    const applied = applyRecipe(doc, text)
    expect(applied).not.toBeNull()
    expect(applied?.adjust).toEqual(doc.adjust)
    expect(applied?.look).toEqual(doc.look)
    expect(applied?.layers).toEqual([])
    // The receiving document keeps its own source — a recipe is not a photo.
    expect(applied?.source).toEqual(doc.source)
  })

  it('carries no appearance key anywhere in the file', () => {
    const { text } = serializeRecipeFile(docWithLook(), 'x')
    const parsed = JSON.parse(text) as Record<string, unknown>
    for (const key of ['theme', 'density', 'textScale', 'motion', 'iconScale', 'accent']) {
      expect(parsed, key).not.toHaveProperty(key)
    }
    expect(text).not.toMatch(/"(theme|density|textScale|motion|iconScale|accent)"/)
  })
})

describe('recipeFileName', () => {
  it.each([
    ['warm sunset', 'warm-sunset.ie-recipe.json'],
    ['  My Photo (1).JPG  ', 'My-Photo-1-JPG.ie-recipe.json'],
    ['a/b\\c:d*e', 'a-b-c-d-e.ie-recipe.json'],
    ['', 'recipe.ie-recipe.json'],
    ['   ', 'recipe.ie-recipe.json'],
    ['...', 'recipe.ie-recipe.json'],
  ])('names %j as %s', (input, expected) => {
    expect(recipeFileName(input)).toBe(expected)
  })

  it('caps the base name length', () => {
    expect(recipeFileName('x'.repeat(200)).length).toBeLessThanOrEqual(
      60 + '.ie-recipe.json'.length,
    )
  })
})

describe('parseRecipeFileText', () => {
  it('accepts a serialised recipe file', () => {
    const { text } = serializeRecipeFile(docWithLook(), 'x')
    expect(parseRecipeFileText(text)).toEqual({ ok: true, text })
  })

  it('names the failure: not JSON', () => {
    expect(parseRecipeFileText('hello')).toEqual({
      ok: false,
      reason: 'That file is not JSON, so it cannot be a recipe.',
    })
  })

  it('names the failure: JSON without recipe fields', () => {
    const result = parseRecipeFileText('{"hello":"world"}')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toContain('no recipe fields')
  })

  it('names the failure: too large', () => {
    const huge = JSON.stringify({ schema: 3, pad: 'x'.repeat(200_000) })
    const result = parseRecipeFileText(huge)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toContain('too large')
  })
})
