import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

/**
 * The SPA-redirect shim lives as inline script in `index.html` (reader) and
 * `public/404.html` (writer): neither is generated, and neither can be
 * imported. So these tests execute the shipped reader bytes against fake
 * `sessionStorage`/`location`/`history` globals — the same extraction the
 * appearance bootstrap guard uses — and assert what the shim *does* with
 * each stored value, rather than asserting that its source contains words.
 */

const read = (relative: string) => readFileSync(resolve(process.cwd(), relative), 'utf8')

function readerScript(): string {
  const html = read('index.html')
  const marker = html.indexOf('sessionStorage.redirect')
  expect(marker, 'the redirect reader script is missing from index.html').toBeGreaterThan(-1)
  const start = html.lastIndexOf('<script>', marker)
  const end = html.indexOf('</script>', marker)
  return html.slice(start + '<script>'.length, end)
}

const ORIGIN = 'https://editor.example.test'

function runReader(stored: string | undefined) {
  const sessionStorage: Record<string, string> = {}
  if (stored !== undefined) sessionStorage.redirect = stored
  const location = { href: `${ORIGIN}/Image-editor/`, origin: ORIGIN }
  const replaceState = vi.fn()
  const history = { replaceState }
  new Function('sessionStorage', 'location', 'history', readerScript())(
    sessionStorage,
    location,
    history,
  )
  return { replaceState, sessionStorage }
}

describe('the SPA redirect reader in index.html', () => {
  it('accepts an in-base path with query and fragment', () => {
    const { replaceState } = runReader('/Image-editor/editor/crop?tool=1#top')
    expect(replaceState).toHaveBeenCalledTimes(1)
    expect(replaceState).toHaveBeenCalledWith(null, '', '/Image-editor/editor/crop?tool=1#top')
  })

  it('accepts an absolute same-origin URL under the base (the older stored format)', () => {
    const legacy = `${ORIGIN}/Image-editor/editor/crop`
    const { replaceState } = runReader(legacy)
    expect(replaceState).toHaveBeenCalledTimes(1)
    expect(replaceState).toHaveBeenCalledWith(null, '', legacy)
  })

  it('discards an out-of-base path', () => {
    const { replaceState, sessionStorage } = runReader('/somewhere-else/editor')
    expect(replaceState).not.toHaveBeenCalled()
    expect(sessionStorage.redirect).toBeUndefined()
  })

  it('discards an absolute cross-origin URL even under the base path', () => {
    const { replaceState } = runReader('https://evil.example.test/Image-editor/editor')
    expect(replaceState).not.toHaveBeenCalled()
  })

  it('discards an empty stored value and a missing key', () => {
    expect(runReader('').replaceState).not.toHaveBeenCalled()
    expect(runReader(undefined).replaceState).not.toHaveBeenCalled()
  })
})

describe('the SPA redirect writer in public/404.html', () => {
  it('stores path+query+fragment under the same key the reader consumes', () => {
    const writer = read('public/404.html')
    expect(writer).toContain('sessionStorage.redirect = l.pathname + l.search + l.hash')
    expect(writer).not.toContain('sessionStorage.redirect = l.href')
    expect(read('index.html')).toContain('sessionStorage.redirect')
  })
})
