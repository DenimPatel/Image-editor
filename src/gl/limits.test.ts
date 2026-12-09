import { describe, expect, it } from 'vitest'
import {
  DEFAULT_RENDER_LIMITS,
  exceedsRenderLimits,
  fitRenderSize,
  planRender,
  renderTargetEdge,
  sanitizeLimits,
  type RenderLimits,
} from './limits'

const LIMITS: RenderLimits = {
  maxTextureSize: 2048,
  maxRenderbufferSize: 1024,
  maxCanvasArea: 2048 * 2048,
}

describe('sanitizeLimits', () => {
  it('passes sane values through untouched', () => {
    expect(sanitizeLimits(LIMITS)).toEqual(LIMITS)
  })

  it.each([
    ['zero', 0],
    ['negative', -5],
    ['NaN', Number.NaN],
    ['infinite', Number.POSITIVE_INFINITY],
  ])('replaces a %s texture size with the default', (_label, value) => {
    expect(sanitizeLimits({ maxTextureSize: value }).maxTextureSize).toBe(
      DEFAULT_RENDER_LIMITS.maxTextureSize,
    )
  })

  it('falls back per-field when the whole limits object is missing', () => {
    expect(sanitizeLimits(undefined)).toEqual(DEFAULT_RENDER_LIMITS)
    expect(sanitizeLimits({})).toEqual(DEFAULT_RENDER_LIMITS)
  })
})

describe('fitRenderSize', () => {
  it('returns the size untouched when it fits, rounding only', () => {
    expect(fitRenderSize({ width: 800.4, height: 600.6 }, LIMITS)).toEqual({
      width: 800,
      height: 601,
    })
  })

  it.each([
    // [label, size, expected] — one below the texture edge, one at it, one above.
    ['below the texture edge', { width: 1024, height: 512 }, { width: 1024, height: 512 }],
    ['at the texture edge', { width: 2048, height: 512 }, { width: 2048, height: 512 }],
  ])('%s fits untouched', (_label, size, expected) => {
    expect(fitRenderSize(size, LIMITS)).toEqual(expected)
  })

  it('clamps width to the texture edge for a wider request', () => {
    const fitted = fitRenderSize({ width: 4096, height: 512 }, LIMITS)
    expect(fitted.width).toBe(2048)
    expect(fitted.height).toBe(256)
  })

  it('clamps height to the renderbuffer edge for a taller request', () => {
    const fitted = fitRenderSize({ width: 512, height: 4096 }, LIMITS)
    expect(fitted.width).toBe(128)
    expect(fitted.height).toBe(1024)
  })

  it('clamps by total canvas area when neither edge binds', () => {
    const areaLimits: RenderLimits = {
      maxTextureSize: 8192,
      maxRenderbufferSize: 8192,
      maxCanvasArea: 1000 * 1000,
    }
    const fitted = fitRenderSize({ width: 2000, height: 2000 }, areaLimits)
    expect(fitted.width * fitted.height).toBeLessThanOrEqual(1000 * 1000)
    expect(fitted.width).toBe(fitted.height)
  })

  it('never returns a zero side', () => {
    const fitted = fitRenderSize({ width: 100000, height: 1 }, LIMITS)
    expect(fitted.width).toBeGreaterThanOrEqual(1)
    expect(fitted.height).toBe(1)
  })
})

describe('exceedsRenderLimits', () => {
  it('is false at and below the limits, true above them', () => {
    expect(exceedsRenderLimits({ width: 2048, height: 1024 }, LIMITS)).toBe(false)
    expect(exceedsRenderLimits({ width: 2049, height: 1024 }, LIMITS)).toBe(true)
    expect(exceedsRenderLimits({ width: 100, height: 100 }, LIMITS)).toBe(false)
  })
})

describe('renderTargetEdge', () => {
  it('is the smaller of the texture and renderbuffer ceilings', () => {
    expect(renderTargetEdge(LIMITS)).toBe(1024)
    expect(renderTargetEdge({ ...LIMITS, maxRenderbufferSize: 4096 })).toBe(2048)
  })

  it('ignores a canvas-area ceiling (it says nothing about offscreen textures)', () => {
    expect(renderTargetEdge({ ...LIMITS, maxCanvasArea: 16 })).toBe(1024)
  })
})

describe('planRender', () => {
  it('plans one tile and no clamping for a small render', () => {
    const plan = planRender({ width: 640, height: 480 }, LIMITS, 16)
    expect(plan.clamped).toBe(false)
    expect(plan.canvas).toEqual({ width: 640, height: 480 })
    expect(plan.tiles).toHaveLength(1)
    expect(plan.tiles[0]).toMatchObject({ x: 0, y: 0, width: 640, height: 480 })
  })

  it('clamps the canvas and tiles it exactly when the request exceeds the limits', () => {
    const plan = planRender({ width: 4096, height: 4096 }, LIMITS, 16)
    expect(plan.clamped).toBe(true)
    expect(plan.canvas.width).toBeLessThanOrEqual(LIMITS.maxTextureSize)
    expect(plan.canvas.height).toBeLessThanOrEqual(LIMITS.maxRenderbufferSize)
    expect(plan.tiles.length).toBeGreaterThan(1)
    const covered = plan.tiles.reduce((sum, tile) => sum + tile.width * tile.height, 0)
    expect(covered).toBe(plan.canvas.width * plan.canvas.height)
  })
})
