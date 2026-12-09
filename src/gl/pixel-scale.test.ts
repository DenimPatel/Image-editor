import { describe, expect, it } from 'vitest'
import {
  PROXY_LONG_EDGE,
  SAVE_DATA_LONG_EDGE,
  longEdge,
  pixelScale,
  previewLongEdge,
} from './pixel-scale'

describe('longEdge', () => {
  it('is the larger side', () => {
    expect(longEdge({ width: 800, height: 600 })).toBe(800)
    expect(longEdge({ width: 600, height: 800 })).toBe(800)
    expect(longEdge({ width: 500, height: 500 })).toBe(500)
  })
})

describe('pixelScale', () => {
  it.each([
    [{ width: 2048, height: 1024 }, 1],
    [{ width: 1024, height: 2048 }, 1],
    [{ width: 6144, height: 3072 }, 3],
    [{ width: 4096, height: 4096 }, 2],
    [{ width: 800, height: 600 }, 1],
    [{ width: 3072, height: 100 }, 1.5],
  ])('scales %j to %s', (size, expected) => {
    expect(pixelScale(size)).toBe(expected)
  })
})

describe('previewLongEdge', () => {
  it('is the proxy cap normally and the save-data budget when asked', () => {
    expect(previewLongEdge(false)).toBe(PROXY_LONG_EDGE)
    expect(previewLongEdge(true)).toBe(SAVE_DATA_LONG_EDGE)
    expect(SAVE_DATA_LONG_EDGE).toBeLessThan(PROXY_LONG_EDGE)
  })
})
