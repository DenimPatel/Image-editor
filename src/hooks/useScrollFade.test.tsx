import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { createHarness } from '../store/testHarness'
import { useScrollFade } from './useScrollFade'

const harness = createHarness()

function Probe() {
  const [, setElement, showFade, sync, resetScroll] = useScrollFade<HTMLDivElement>()
  return (
    <div>
      <div
        data-testid="scroller"
        ref={setElement}
        onScroll={sync}
        style={{ height: 100, overflowY: 'auto' }}
      >
        <div style={{ height: 400 }} />
      </div>
      <span>{showFade ? 'below' : 'bottom'}</span>
      <button type="button" onClick={resetScroll}>
        reset
      </button>
    </div>
  )
}

function stubGeometry(el: HTMLElement) {
  Object.defineProperties(el, {
    scrollHeight: { value: 400, configurable: true },
    clientHeight: { value: 100, configurable: true },
  })
}

describe('useScrollFade (IMP-052)', () => {
  it('shows the fade only while content remains below the fold', () => {
    act(() => {
      harness.render(<Probe />)
    })
    const scroller = harness.container.querySelector<HTMLElement>('[data-testid="scroller"]')!
    stubGeometry(scroller)
    const scroll = () => {
      act(() => {
        scroller.dispatchEvent(new Event('scroll'))
      })
    }
    scroll()
    expect(harness.container.textContent).toContain('below')

    act(() => {
      scroller.scrollTop = 300
    })
    scroll()
    expect(harness.container.textContent).toContain('bottom')

    act(() => {
      Array.from(harness.container.querySelectorAll('button'))
        .find((b) => b.textContent === 'reset')
        ?.click()
    })
    expect(scroller.scrollTop).toBe(0)
  })
})
