import { act, useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDoc } from '../model/defaults'
import { makePixels } from '../render/cpu-passes'
import { installFake2d, sourceCanvas, type Fake2d } from '../render/fake2d'
import { useDocStore } from '../store/docStore'
import { useUiStore } from '../store/uiStore'
import { createHarness, resetStores } from '../store/testHarness'
import { compareDoc, useRenderLoop } from './useRenderLoop'

/**
 * The loop's wakeups, counted.
 *
 * The rAF callback used to re-arm itself before checking `dirty`, so the
 * browser woke at 60 Hz for the whole session even on a completely idle
 * editor. The fix is a producer contract — every `dirty = true` asks for a
 * frame, and a clean frame asks for none — and a contract like that is only
 * worth asserting at the boundary it promises: how many frames get
 * requested while the store is driven through N updates.
 *
 * The backend is Canvas2D over the fake 2D context (the GL renderer needs a
 * real WebGL2 context jsdom has not got), the ResizeObserver is a stub that
 * never fires, and rAF is a manual queue the test flushes by hand.
 */

const harness = createHarness()
let fake2d: Fake2d | null = null
let requests = 0
const pending = new Map<number, FrameRequestCallback>()
let nextId = 1

// One bitmap for the file's life: the loop rebuilds its effect whenever the
// source identity changes, so a fresh canvas per render would rebuild forever.
const SOURCE = sourceCanvas(makePixels(48, 36)) as unknown as ImageBitmap

function Probe() {
  const ref = useRef<HTMLDivElement>(null)
  useRenderLoop(ref, SOURCE, 'canvas2d')
  return <div ref={ref} />
}

function flushFrames() {
  const callbacks = [...pending.values()]
  pending.clear()
  act(() => {
    for (const callback of callbacks) callback(performance.now())
  })
  return callbacks.length
}

function loadDoc() {
  useDocStore.getState().load(
    createDoc({
      source: { assetId: 'asset_loop', width: 48, height: 36, name: 'loop', mime: 'image/png' },
    }),
  )
}

beforeEach(() => {
  resetStores()
  loadDoc()
  fake2d = installFake2d()
  requests = 0
  pending.clear()
  nextId = 1
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback): number => {
    requests += 1
    const id = nextId++
    pending.set(id, callback)
    return id
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    pending.delete(id)
  })
  class StubObserver {
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', StubObserver)
  harness.render(<Probe />)
})

afterEach(() => {
  harness.unmount()
  fake2d?.restore()
  fake2d = null
  vi.unstubAllGlobals()
})

describe('the render loop at rest (IMP-081)', () => {
  it('requests one frame for the first paint and none while idle', () => {
    expect(requests).toBe(1)
    expect(flushFrames()).toBe(1)
    // The bug being pinned: three more vsyncs must not have been asked for.
    expect(requests).toBe(1)
    expect(pending.size).toBe(0)
    expect(flushFrames()).toBe(0)
    expect(requests).toBe(1)
    // Mounting the loop in jsdom is seconds-scale under coverage load; the
    // 20 s default timeout is for assertions, not for environment creation.
    // 180 s because on a heavily loaded machine (the parity suites document
    // the same effect) mount+paint alone has taken over a minute.
  }, 180_000)

  it('coalesces a burst of store updates into one requested frame', () => {
    flushFrames()
    expect(requests).toBe(1)

    loadDoc()
    loadDoc()
    loadDoc()
    // Three updates, one pending frame: producers share the request rather
    // than queueing one frame each.
    expect(requests).toBe(2)
    expect(pending.size).toBe(1)

    expect(flushFrames()).toBe(1)
    expect(requests).toBe(2)
    expect(pending.size).toBe(0)

    loadDoc()
    expect(requests).toBe(3)
    expect(flushFrames()).toBe(1)
    expect(requests).toBe(3)
    expect(pending.size).toBe(0)
  }, 180_000)
})

describe('compareDoc (IMP-081)', () => {
  it('carries the live source and output over neutral defaults, sharing the template graphs', () => {
    const edited = createDoc({
      source: { assetId: 'asset_loop', width: 48, height: 36, name: 'loop', mime: 'image/png' },
    })
    edited.adjust.exposure = 0.8
    const first = compareDoc(edited)
    const second = compareDoc(edited)
    // The two things Compare must not lose.
    expect(first.source).toBe(edited.source)
    expect(first.output).toBe(edited.output)
    // Everything else is the unedited default, not the edit.
    expect(first.adjust.exposure).toBe(0)
    expect(first.adjust).toEqual(createDoc().adjust)
    expect(first.layers).toEqual([])
    // No per-frame document graph: consecutive calls share the template's
    // nested objects, and mutating one shallow copy cannot reach the next.
    expect(first.adjust).toBe(second.adjust)
    expect(first).not.toBe(second)
    expect(first).not.toBe(edited)
  })
})

describe('blink compare (IMP-119)', () => {
  it('is chrome only: toggling blink pushes no history and changes no document', () => {
    const pastBefore = useDocStore.getState().past.length
    const presentBefore = useDocStore.getState().present
    useUiStore.getState().setBlinkOn(true)
    useUiStore.getState().setBlinkOn(false)
    expect(useDocStore.getState().past.length).toBe(pastBefore)
    expect(useDocStore.getState().present).toBe(presentBefore)
  })

  it('keeps requesting frames while on, creates no interval, and stops when off', () => {
    flushFrames()
    const intervalSpy = vi.spyOn(window, 'setInterval')
    let now = 0
    const nowSpy = vi.spyOn(performance, 'now').mockImplementation(() => now)
    try {
      useUiStore.getState().setBlinkOn(true)
      const base = requests
      flushFrames()
      now = 400
      flushFrames()
      now = 600
      flushFrames()
      // The phase flipped at 500ms and the loop is STILL armed for the next
      // one — the entry guard must not kill the re-armed frame (IMP-119).
      expect(pending.size).toBe(1)
      now = 1100
      flushFrames()
      // The loop re-armed itself per frame while blink was on...
      expect(requests).toBeGreaterThan(base)
      // ...without any timer: the rAF loop is the only clock.
      expect(intervalSpy).not.toHaveBeenCalled()

      useUiStore.getState().setBlinkOn(false)
      flushFrames()
      flushFrames()
      const settled = requests
      flushFrames()
      expect(requests).toBe(settled)
    } finally {
      nowSpy.mockRestore()
      intervalSpy.mockRestore()
      useUiStore.getState().setBlinkOn(false)
    }
  })
})
