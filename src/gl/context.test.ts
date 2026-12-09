import { afterEach, describe, expect, it, vi } from 'vitest'
import { attachContextLossHandlers, getWebgl2, webgl2Attributes } from './context'
import { installFakeGl2 } from './fakegl'

let restore: (() => void) | null = null

afterEach(() => {
  restore?.()
  restore = null
  vi.restoreAllMocks()
})

describe('getWebgl2', () => {
  it('returns the context the canvas hands out', () => {
    const harness = installFakeGl2()
    restore = harness.restore
    const canvas = document.createElement('canvas')
    expect(getWebgl2(canvas)).toBe(harness.gl as unknown as WebGL2RenderingContext)
  })

  it('returns null when the canvas returns null', () => {
    const canvas = document.createElement('canvas')
    vi.spyOn(canvas, 'getContext').mockReturnValue(null)
    expect(getWebgl2(canvas)).toBeNull()
  })

  it('returns null when getContext throws', () => {
    const canvas = document.createElement('canvas')
    vi.spyOn(canvas, 'getContext').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(getWebgl2(canvas)).toBeNull()
  })

  it('passes the straight-alpha attribute set, asserted on the recorded call', () => {
    const canvas = document.createElement('canvas')
    const getContext = vi.spyOn(canvas, 'getContext').mockReturnValue(null)
    getWebgl2(canvas)
    expect(getContext).toHaveBeenCalledWith('webgl2', {
      antialias: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
      desynchronized: false,
    })
  })

  it('honours preserveDrawingBuffer: false', () => {
    const canvas = document.createElement('canvas')
    const getContext = vi.spyOn(canvas, 'getContext').mockReturnValue(null)
    getWebgl2(canvas, { preserveDrawingBuffer: false })
    expect(getContext.mock.calls[0]?.[1]).toMatchObject({ preserveDrawingBuffer: false })
  })
})

describe('webgl2Attributes', () => {
  it('defaults to preserving the drawing buffer for the interactive preview', () => {
    expect(webgl2Attributes()).toEqual({
      antialias: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
      desynchronized: false,
    })
  })
})

describe('attachContextLossHandlers', () => {
  it('prevents the default on loss (required for restore) and forwards both events', () => {
    const canvas = document.createElement('canvas')
    const onLost = vi.fn()
    const onRestored = vi.fn()
    const detach = attachContextLossHandlers(canvas, { onLost, onRestored })

    const lost = new Event('webglcontextlost', { cancelable: true })
    canvas.dispatchEvent(lost)
    expect(lost.defaultPrevented).toBe(true)
    expect(onLost).toHaveBeenCalledTimes(1)

    canvas.dispatchEvent(new Event('webglcontextrestored'))
    expect(onRestored).toHaveBeenCalledTimes(1)

    detach()
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
    canvas.dispatchEvent(new Event('webglcontextrestored'))
    expect(onLost).toHaveBeenCalledTimes(1)
    expect(onRestored).toHaveBeenCalledTimes(1)
  })
})
