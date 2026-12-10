import { describe, expect, it } from 'vitest'
import { createDoc } from '../model/defaults'
import type { Doc } from '../model/types'
import { sectionChanged, sectionRestore, type DocSection } from './sectionRevert'

const clone = (doc: Doc): Doc => JSON.parse(JSON.stringify(doc)) as Doc

describe('sectionChanged / sectionRestore (IMP-120)', () => {
  it('every top-level section: a change is detected and restored exactly', () => {
    const before = createDoc()
    for (const key of Object.keys(before)) {
      const section = key as DocSection
      const changedDoc = clone(before)
      const cell = changedDoc as unknown as Record<string, unknown>
      if (key === 'schema') {
        cell.schema = 99
      } else if (section === 'source') {
        cell.source = { assetId: 'asset_probe', width: 1, height: 1, name: 'p', mime: 'image/png' }
      } else if (Array.isArray(cell[section])) {
        ;(cell[section] as unknown[]).push({ probe: true })
      } else if (typeof cell[section] === 'object' && cell[section] !== null) {
        ;(cell[section] as Record<string, unknown>).__probe = true
      } else {
        cell[section] = 'probe'
      }
      expect(sectionChanged(before, changedDoc, section), section).toBe(true)
      const restored = sectionRestore(changedDoc, section, before)
      expect(restored[section], section).toEqual(before[section])
      // Restoring one section never disturbs another.
      expect(restored.source).toEqual(before.source)
      expect(restored.adjust).toEqual(section === 'adjust' ? before.adjust : changedDoc.adjust)
    }
  })

  it('unchanged sections compare equal', () => {
    const before = createDoc()
    const sections: DocSection[] = ['adjust', 'curves', 'hsl', 'look', 'geometry', 'layers']
    for (const section of sections) {
      expect(sectionChanged(before, clone(before), section)).toBe(false)
    }
  })
})
