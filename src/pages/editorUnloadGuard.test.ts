import { afterEach, describe, expect, it } from 'vitest'
import { createDoc } from '../model/defaults'
import type { Doc } from '../model/types'
import { installUnloadGuard, shouldPromptOnUnload } from './editorUnloadGuard'

const source = { assetId: 'asset_1', width: 8, height: 8, name: 'x.png', mime: 'image/png' }

function presentWith(exposure: number): Doc {
  const doc = createDoc({ source })
  doc.adjust.exposure = exposure
  return doc
}

describe('shouldPromptOnUnload (IMP-035)', () => {
  it('a freshly mirrored document leaves silently', () => {
    const present = presentWith(0)
    expect(
      shouldPromptOnUnload({
        present,
        mirroredDoc: JSON.parse(JSON.stringify(present)),
        hasHistory: true,
      }),
    ).toBe(false)
  })

  it('an edit the mirror has not caught yet prompts', () => {
    const present = presentWith(0.5)
    expect(shouldPromptOnUnload({ present, mirroredDoc: presentWith(0), hasHistory: true })).toBe(
      true,
    )
  })

  it('with no mirror, history is the signal: clean silent, edited prompts', () => {
    expect(
      shouldPromptOnUnload({ present: presentWith(0), mirroredDoc: null, hasHistory: false }),
    ).toBe(false)
    expect(
      shouldPromptOnUnload({ present: presentWith(0.5), mirroredDoc: null, hasHistory: true }),
    ).toBe(true)
  })
})

describe('installUnloadGuard', () => {
  let uninstall: (() => void) | null = null

  afterEach(() => {
    uninstall?.()
    uninstall = null
  })

  const dispatchUnload = () => {
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    return event.defaultPrevented
  }

  it('prevents the unload only when the guard decides to prompt', () => {
    const clean = presentWith(0)
    uninstall = installUnloadGuard(() => ({
      present: clean,
      mirroredDoc: JSON.parse(JSON.stringify(clean)),
      hasHistory: true,
    }))
    expect(dispatchUnload()).toBe(false)

    uninstall()
    uninstall = installUnloadGuard(() => ({
      present: presentWith(0.5),
      mirroredDoc: presentWith(0),
      hasHistory: true,
    }))
    expect(dispatchUnload()).toBe(true)
  })

  it('uninstalling removes the handler', () => {
    uninstall = installUnloadGuard(() => ({
      present: presentWith(0.5),
      mirroredDoc: presentWith(0),
      hasHistory: true,
    }))
    uninstall()
    uninstall = null
    expect(dispatchUnload()).toBe(false)
  })
})
