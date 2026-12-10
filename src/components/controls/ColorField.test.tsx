import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createHarness } from '../../store/testHarness'
import { ColorField } from './ColorField'

const harness = createHarness()

const input = () => harness.container.querySelector<HTMLInputElement>('input[type="color"]')
const labelEl = () => harness.container.querySelector('label')

describe('ColorField (IMP-050)', () => {
  it('the visible word is a real label for the input', () => {
    act(() => {
      harness.render(<ColorField label="Colour" value="#3366FF" onChange={() => {}} />)
    })
    expect(labelEl()?.textContent).toBe('Colour')
    expect(labelEl()?.getAttribute('for')).toBeTruthy()
    expect(labelEl()?.getAttribute('for')).toBe(input()?.id)
  })

  it('aria-valuetext and the hex readout carry the hex form of the value', () => {
    act(() => {
      harness.render(<ColorField label="Colour" value="#3366FF" onChange={() => {}} />)
    })
    expect(input()?.getAttribute('aria-valuetext')).toBe('#3366ff')
    expect(harness.container.textContent).toContain('#3366ff')

    act(() => {
      harness.render(<ColorField label="Colour" value="#f00" onChange={() => {}} />)
    })
    expect(input()?.getAttribute('aria-valuetext')).toBe('#ff0000')
    expect(harness.container.textContent).toContain('#ff0000')
  })

  it('a change event reports the new hex to onChange', () => {
    const onChange = vi.fn()
    act(() => {
      harness.render(<ColorField label="Colour" value="#3366ff" onChange={onChange} />)
    })
    const el = input()
    if (!el) throw new Error('no color input')
    act(() => {
      // Native setter, so React's value tracker registers the change (a plain
      // assignment is invisible to it and onChange never fires).
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set?.call(
        el,
        '#00ff00',
      )
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(onChange).toHaveBeenCalledWith('#00ff00')
  })

  it('transparent reads as transparent, not as the white fallback swatch', () => {
    act(() => {
      harness.render(<ColorField label="Colour" value="transparent" onChange={() => {}} />)
    })
    expect(input()?.getAttribute('aria-valuetext')).toBe('transparent')
    expect(harness.container.textContent).toContain('transparent')
  })
})
