import { describe, expect, it } from 'vitest'
import { focusableWithin } from './focusable'

function fragment(html: string): HTMLDivElement {
  const root = document.createElement('div')
  root.innerHTML = html
  document.body.appendChild(root)
  return root
}

describe('focusableWithin (IMP-047)', () => {
  it('excludes tabIndex={-1} on any tag, plus disabled controls', () => {
    const root = fragment(`
      <button type="button" id="opted-out" tabindex="-1">Out</button>
      <button type="button" id="normal">Normal</button>
      <a href="#x" id="link-minus" tabindex="-1">Link out</a>
      <a href="#y" id="link">Link</a>
      <input id="field-minus" tabindex="-1" />
      <input id="field" />
      <button type="button" id="disabled" disabled>Off</button>
    `)
    const ids = focusableWithin(root).map((node) => node.id)
    expect(ids).toEqual(['normal', 'link', 'field'])
    root.remove()
  })

  it('returns an empty list when nothing participates', () => {
    const root = fragment(`<button type="button" tabindex="-1">Only out</button>`)
    expect(focusableWithin(root)).toEqual([])
    root.remove()
  })
})
