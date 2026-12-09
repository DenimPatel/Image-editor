import { afterEach, describe, expect, it, vi } from 'vitest'
import { cachedRect, invalidateRectCache } from './layoutRect'

afterEach(() => {
  invalidateRectCache()
  vi.restoreAllMocks()
})

function stubRect(element: HTMLElement, width: number) {
  return vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    width,
    height: 100,
    left: 10,
    top: 20,
    right: 10 + width,
    bottom: 120,
    x: 10,
    y: 20,
    toJSON: () => ({}),
  } as DOMRect)
}

describe('cachedRect (IMP-098)', () => {
  it('reads the box once across 100 calls for the same element', () => {
    const element = document.createElement('div')
    const spy = stubRect(element, 400)
    let last: DOMRect | null = null
    for (let i = 0; i < 100; i += 1) last = cachedRect(element)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(last?.width).toBe(400)
  })

  it('a resize invalidates: the next read is the new box, not the cached one', () => {
    const element = document.createElement('div')
    const spy = stubRect(element, 400)
    expect(cachedRect(element)?.width).toBe(400)
    spy.mockReturnValue({
      width: 200,
      height: 100,
      left: 10,
      top: 20,
      right: 210,
      bottom: 120,
      x: 10,
      y: 20,
      toJSON: () => ({}),
    } as DOMRect)
    window.dispatchEvent(new Event('resize'))
    expect(cachedRect(element)?.width).toBe(200)
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('a scroll (captured from a nested scroller) invalidates too', () => {
    const element = document.createElement('div')
    const spy = stubRect(element, 300)
    cachedRect(element)
    window.dispatchEvent(new Event('scroll'))
    cachedRect(element)
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('returns null for a missing element', () => {
    expect(cachedRect(null)).toBeNull()
    expect(cachedRect(undefined)).toBeNull()
  })
})
