import { describe, expect, it, vi } from 'vitest'
import { isAbortError, raceAbort } from './abort'

/**
 * Net 'abort' listeners registered on a signal, counted through its public
 * add/remove API. `node:events`' `getEventListeners` would say the same
 * thing, but its `export =` typings do not resolve under this tsconfig.
 */
function abortListenerCount(signal: AbortSignal): { net: () => number; restore: () => void } {
  const add = vi.spyOn(signal, 'addEventListener')
  const remove = vi.spyOn(signal, 'removeEventListener')
  const callsFor = (spy: { mock: { calls: unknown[][] } }) =>
    spy.mock.calls.filter(([type]) => type === 'abort').length
  return {
    net: () => callsFor(add) - callsFor(remove),
    restore: () => {
      add.mockRestore()
      remove.mockRestore()
    },
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('raceAbort', () => {
  it('rejects with an AbortError when the signal aborted before the promise starts', async () => {
    const controller = new AbortController()
    controller.abort()
    const error = await raceAbort(Promise.resolve(1), controller.signal).catch(
      (caught: unknown) => caught,
    )
    expect(isAbortError(error)).toBe(true)
    expect(error).toBeInstanceOf(DOMException)
    expect((error as DOMException).name).toBe('AbortError')
  })

  it('rejects with an AbortError when the signal aborts while the promise is pending', async () => {
    const controller = new AbortController()
    const pending = deferred<number>()
    const raced = raceAbort(pending.promise, controller.signal)
    controller.abort()
    const error = await raced.catch((caught: unknown) => caught)
    expect(isAbortError(error)).toBe(true)
    // The underlying promise settling later cannot resurrect the result.
    pending.resolve(9)
    await expect(raced).rejects.toThrowError(/Export cancelled/)
  })

  it('resolves with the value when the promise settles before any abort', async () => {
    const controller = new AbortController()
    const pending = deferred<number>()
    const raced = raceAbort(pending.promise, controller.signal)
    pending.resolve(42)
    await expect(raced).resolves.toBe(42)
    controller.abort()
    await expect(raced).resolves.toBe(42)
  })

  it('propagates the underlying rejection unchanged', async () => {
    const controller = new AbortController()
    const sentinel = new Error('encode exploded')
    const pending = deferred<number>()
    const raced = raceAbort(pending.promise, controller.signal)
    pending.reject(sentinel)
    await expect(raced).rejects.toBe(sentinel)
  })

  it('passes the promise through when no signal is supplied', async () => {
    await expect(raceAbort(Promise.resolve(7), undefined)).resolves.toBe(7)
    const sentinel = new Error('encode exploded')
    await expect(raceAbort(Promise.reject(sentinel), undefined)).rejects.toBe(sentinel)
  })

  it('removes its abort listener from the signal after the promise settles', async () => {
    const controller = new AbortController()
    const listened = abortListenerCount(controller.signal)
    expect(listened.net()).toBe(0)
    const pending = deferred<number>()
    const raced = raceAbort(pending.promise, controller.signal)
    expect(listened.net()).toBe(1)
    pending.resolve(3)
    await expect(raced).resolves.toBe(3)
    expect(listened.net()).toBe(0)
    listened.restore()

    const rejecting = new AbortController()
    const rejectListened = abortListenerCount(rejecting.signal)
    const pendingReject = deferred<number>()
    const racedReject = raceAbort(pendingReject.promise, rejecting.signal)
    expect(rejectListened.net()).toBe(1)
    pendingReject.reject(new Error('boom'))
    await expect(racedReject).rejects.toThrowError('boom')
    expect(rejectListened.net()).toBe(0)
    rejectListened.restore()
  })
})
