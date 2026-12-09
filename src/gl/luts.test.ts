import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { decodeImageBlob } from '../lib/decode'
import {
  LUT_PRESETS,
  LutLoadError,
  clearLutCache,
  getLut,
  getLutFailure,
  loadLut,
  lutUrl,
} from './luts'

vi.mock('../lib/decode', () => ({
  decodeImageBlob: vi.fn(),
}))

const decode = vi.mocked(decodeImageBlob)

function fakeBitmap() {
  return {
    width: 1089,
    height: 33,
    close: vi.fn(),
  } as unknown as ImageBitmap
}

function stubFetchOk() {
  const fetchMock = vi.fn(async () => ({
    ok: true,
    status: 200,
    blob: async () => new Blob(['png'], { type: 'image/png' }),
  }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

beforeEach(() => {
  clearLutCache()
  decode.mockReset()
  decode.mockImplementation(async () => fakeBitmap())
})

afterEach(() => {
  vi.unstubAllGlobals()
  clearLutCache()
})

describe('lutUrl', () => {
  it('names the strip for a known preset id', () => {
    expect(lutUrl('kodak-portra')).toContain('luts/kodak-portra.png')
    expect(LUT_PRESETS.some((preset) => preset.id === 'kodak-portra')).toBe(true)
  })
})

describe('loadLut', () => {
  it('fetches, decodes with the strip limits, caches, and serves the second load from cache', async () => {
    const fetchMock = stubFetchOk()
    const bitmap = await loadLut('kodak-portra')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String((fetchMock.mock.calls as unknown[][])[0]?.[0])).toContain('luts/kodak-portra.png')
    expect(decode).toHaveBeenCalledWith(expect.any(Blob), {
      maxEdge: 1089,
      maxPixels: 33 * 33 * 33 * 4,
    })
    expect(getLut('kodak-portra')).toBe(bitmap)
    expect(getLutFailure('kodak-portra')).toBeUndefined()

    const again = await loadLut('kodak-portra')
    expect(again).toBe(bitmap)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('deduplicates concurrent loads of the same look into one fetch', async () => {
    let releaseFetch!: (value: unknown) => void
    const fetchMock = vi.fn(
      () =>
        new Promise<unknown>((resolve) => {
          releaseFetch = resolve
        }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const first = loadLut('noir')
    const second = loadLut('noir')
    releaseFetch({
      ok: true,
      status: 200,
      blob: async () => new Blob(['png']),
    })
    const [a, b] = await Promise.all([first, second])
    expect(a).toBe(b)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('rejects with a typed LutLoadError on an HTTP failure (an unknown look name)', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 404,
      blob: async () => new Blob([]),
    }))
    vi.stubGlobal('fetch', fetchMock)
    const failure = await loadLut('no-such-look').catch((error: unknown) => error)
    expect(failure).toBeInstanceOf(LutLoadError)
    expect(failure).toMatchObject({ id: 'no-such-look', status: 404 })
    expect((failure as Error).message).toContain('HTTP 404')
    expect(getLutFailure('no-such-look')).toBe(failure)
    expect(getLut('no-such-look')).toBeUndefined()
    expect(decode).not.toHaveBeenCalled()
  })

  it('wraps a decode failure as LutLoadError with a null status, and a retry may succeed', async () => {
    const fetchMock = stubFetchOk()
    decode.mockRejectedValueOnce(new Error('not an image'))
    const failure = await loadLut('sepia').catch((error: unknown) => error)
    expect(failure).toBeInstanceOf(LutLoadError)
    expect(failure).toMatchObject({ id: 'sepia', status: null })
    expect((failure as Error).message).toContain('not an image')
    expect(getLutFailure('sepia')).toBe(failure)

    const bitmap = await loadLut('sepia')
    expect(bitmap).toBeDefined()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(getLutFailure('sepia')).toBeUndefined()
  })

  it('clearLutCache closes every cached bitmap and forgets failures', async () => {
    stubFetchOk()
    const bitmap = (await loadLut('vivid')) as unknown as { close: ReturnType<typeof vi.fn> }
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 404, blob: async () => new Blob([]) })),
    )
    await expect(loadLut('missing')).rejects.toBeInstanceOf(LutLoadError)
    expect(getLutFailure('missing')).toBeDefined()
    clearLutCache()
    expect(bitmap.close).toHaveBeenCalledTimes(1)
    expect(getLut('vivid')).toBeUndefined()
    expect(getLutFailure('missing')).toBeUndefined()
  })
})
