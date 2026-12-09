import { describe, expect, it } from 'vitest'
import { createDoc } from '../model/defaults'
import { createTextLayer } from '../features/layers/factory'
import type { Doc } from '../model/types'
import { describeEdit } from './historyLabels'

const base = (): Doc => createDoc()

describe('describeEdit', () => {
  it('names a new source', () => {
    const after = base()
    after.source = { assetId: 'asset_2', width: 8, height: 8, name: 'b', mime: 'image/png' }
    const before = base()
    before.source = { assetId: 'asset_1', width: 8, height: 8, name: 'a', mime: 'image/png' }
    expect(describeEdit(before, after)).toBe('New image')
  })

  it('names layer arrival and departure', () => {
    const before = base()
    const added = base()
    added.layers = [createTextLayer('Hi')]
    expect(describeEdit(before, added)).toBe('Layer added')
    expect(describeEdit(added, before)).toBe('Layer removed')
  })

  it('names crop, straighten and perspective from geometry', () => {
    const before = base()
    const cropped = base()
    cropped.geometry = {
      ...cropped.geometry,
      crop: { x: 0.1, y: 0.1, width: 0.5, height: 0.5 },
    }
    expect(describeEdit(before, cropped)).toBe('Crop')

    const straightened = base()
    straightened.geometry = { ...straightened.geometry, straighten: 3 }
    expect(describeEdit(before, straightened)).toBe('Straighten')

    const perspectived = base()
    perspectived.geometry = {
      ...perspectived.geometry,
      perspective: {
        ...perspectived.geometry.perspective,
        topLeft: { x: 0.1, y: 0.1 },
      },
    }
    expect(describeEdit(before, perspectived)).toBe('Perspective')
  })

  it('names colour sections in priority order', () => {
    const before = base()
    const curves = base()
    curves.curves = {
      ...curves.curves,
      rgb: curves.curves.rgb.map((point, i) => (i === 0 ? { ...point, y: point.y + 1 } : point)),
    }
    expect(describeEdit(before, curves)).toBe('Curves')

    const look = base()
    look.look = { id: 'kodak-portra', amount: 1 }
    expect(describeEdit(before, look)).toBe('Look')

    const adjusted = base()
    adjusted.adjust.exposure = 0.5
    expect(describeEdit(before, adjusted)).toBe('Adjustments')
  })

  it('falls back to Edit when nothing differs', () => {
    expect(describeEdit(base(), base())).toBe('Edit')
  })

  it('priority: layers beat curves when both changed', () => {
    const before = base()
    const after = base()
    after.layers = [createTextLayer('Hi')]
    after.curves = {
      ...after.curves,
      rgb: after.curves.rgb.map((point, i) => (i === 0 ? { ...point, y: point.y + 1 } : point)),
    }
    expect(describeEdit(before, after)).toBe('Layer added')
  })
})
