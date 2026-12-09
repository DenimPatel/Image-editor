import { describe, expect, it } from 'vitest'
import { NEUTRAL_FILL, hexToRgb } from './pass-colors'

describe('hexToRgb', () => {
  it.each([
    ['#ff0000', [1, 0, 0]],
    ['#00ff00', [0, 1, 0]],
    ['#0000ff', [0, 0, 1]],
    ['#ffffff', [1, 1, 1]],
    ['#000000', [0, 0, 0]],
    ['#808080', [128 / 255, 128 / 255, 128 / 255]],
    ['#f00', [1, 0, 0]],
    ['#0f8', [0, 1, 136 / 255]],
    ['FF8800', [1, 136 / 255, 0]],
  ])('parses %s into 0..1 components', (hex, expected) => {
    expect(hexToRgb(hex)).toEqual(expected)
  })

  it.each(['red', 'transparent', '', '#gg0000', '#12345', 'rgb(1,2,3)'])(
    'falls back to neutral white for %j',
    (value) => {
      expect(hexToRgb(value)).toEqual(NEUTRAL_FILL)
      expect(hexToRgb(value)).toEqual([1, 1, 1])
    },
  )

  it('honours a caller-supplied fallback', () => {
    expect(hexToRgb('transparent', [0.25, 0.5, 0.75])).toEqual([0.25, 0.5, 0.75])
  })
})
