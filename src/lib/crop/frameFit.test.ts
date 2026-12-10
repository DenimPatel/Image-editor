import { describe, expect, it } from 'vitest'
import { FRAME_PADDING, cropFrameFit } from './frameFit'

/**
 * The crop overlay and the render loop both fit the image with this, and
 * `e2e/journey.crop-preview.spec.ts` measures the two against each other in a
 * browser. What jsdom cannot measure is pinned here instead: the arithmetic the
 * overlay and the canvas share, so the two cannot drift apart in a way that only
 * shows up as a crop box a few pixels off the photograph.
 */
describe('cropFrameFit', () => {
  it('fits the image to whichever axis runs out first', () => {
    const area = { width: 920, height: 600 }
    // Portrait, and the 1271 x 1920 of the baseline screenshot: height-bound, so
    // the frame takes every pixel of the height the padding leaves.
    const portrait = cropFrameFit({ width: 1271, height: 1920 }, area)
    expect(portrait.height).toBe(600 - 2 * FRAME_PADDING)
    expect(portrait.width / portrait.height).toBeCloseTo(1271 / 1920, 9)

    const landscape = cropFrameFit({ width: 1920, height: 1080 }, area)
    expect(landscape.width).toBe(area.width - 2 * FRAME_PADDING)
    expect(landscape.height / landscape.width).toBeCloseTo(1080 / 1920, 9)
  })

  it('keeps the aspect of the frame it was given', () => {
    const fit = cropFrameFit({ width: 1271, height: 1920 }, { width: 920, height: 600 })
    expect(fit.width).toBeCloseTo(fit.scale * 1271, 9)
    expect(fit.height).toBeCloseTo(fit.scale * 1920, 9)
  })

  it('reserves the padding on both axes, so the tighter axis alone decides the fit', () => {
    // The old form of this case fitted a square frame and asserted
    // width === height, which the aspect alone guarantees: it stayed green
    // even with the padding deleted entirely (IMP-142). Pin the reservation
    // itself instead — the fitted side is exactly what the tighter axis
    // leaves after padding on both of its sides, so dropping either axis's
    // padding moves the number.
    const square = cropFrameFit({ width: 1000, height: 1000 }, { width: 920, height: 600 })
    expect(square.width).toBe(600 - 2 * FRAME_PADDING)
    expect(square.height).toBe(600 - 2 * FRAME_PADDING)

    const wide = cropFrameFit({ width: 1000, height: 1000 }, { width: 600, height: 920 })
    expect(wide.width).toBe(600 - 2 * FRAME_PADDING)
    expect(wide.height).toBe(600 - 2 * FRAME_PADDING)
  })

  it('never draws outside the padded area, whatever the aspect', () => {
    // The overlay and the canvas share this fit, and the readout row reserves
    // its space by shrinking the area the stage reports — so the fitted box
    // the two agree on must sit inside the padding on every axis, for wide,
    // tall and square frames alike.
    const area = { width: 920, height: 600 }
    for (const frame of [
      { width: 4000, height: 300 },
      { width: 300, height: 4000 },
      { width: 1000, height: 1000 },
      { width: 1920, height: 1080 },
    ]) {
      const fit = cropFrameFit(frame, area)
      expect(fit.width).toBeLessThanOrEqual(area.width - 2 * FRAME_PADDING)
      expect(fit.height).toBeLessThanOrEqual(area.height - 2 * FRAME_PADDING)
    }
  })

  it('upscales a small frame until the padded area binds', () => {
    const fit = cropFrameFit({ width: 100, height: 100 }, { width: 920, height: 600 })
    expect(fit.width).toBe(600 - 2 * FRAME_PADDING)
    expect(fit.scale).toBeGreaterThan(1)
  })

  it('never returns a zero or negative box, however little room there is', () => {
    const fit = cropFrameFit({ width: 1600, height: 900 }, { width: 0, height: 0 })
    expect(fit.width).toBe(1)
    expect(fit.height).toBe(1)
    expect(Number.isFinite(fit.scale)).toBe(true)
  })

  it('treats a degenerate frame as one pixel rather than dividing by zero', () => {
    const area = { width: 400, height: 400 }
    const degenerate = cropFrameFit({ width: 0, height: 0 }, area)
    expect(degenerate).toEqual(cropFrameFit({ width: 1, height: 1 }, area))
    expect(Number.isFinite(degenerate.scale)).toBe(true)
  })
})
