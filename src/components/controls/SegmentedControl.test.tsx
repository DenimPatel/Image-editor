import { Profiler, act, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createHarness } from '../../store/testHarness'
import { SegmentedControl } from './SegmentedControl'

const harness = createHarness()

const OPTIONS = [
  { value: 'sliders', label: 'Sliders' },
  { value: 'curves', label: 'Curves' },
  { value: 'hsl', label: 'Color Mix' },
]

const buttons = () => Array.from(harness.container.querySelectorAll('button'))

function press(target: Element, k: string) {
  act(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
  })
}

function Controlled({ onChange }: { onChange: (value: string) => void }) {
  const [value, setValue] = useState('sliders')
  return (
    <SegmentedControl
      options={OPTIONS}
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
      ariaLabel="Section"
    />
  )
}

afterEach(() => harness.unmount())

describe('D8-F11: SegmentedControl is a group of toggles, not a tablist', () => {
  it('declares a group and no tab roles', () => {
    harness.render(
      <SegmentedControl
        options={OPTIONS}
        value="sliders"
        onChange={() => {}}
        ariaLabel="Section"
      />,
    )
    const group = harness.container.querySelector('[role="group"]')
    expect(group?.getAttribute('aria-label')).toBe('Section')
    expect(harness.container.querySelector('[role="tablist"]')).toBeNull()
    expect(harness.container.querySelector('[role="tab"]')).toBeNull()
    for (const button of buttons()) {
      expect(button.hasAttribute('aria-pressed')).toBe(true)
      expect(button.hasAttribute('aria-selected')).toBe(false)
    }
  })

  it('marks exactly the chosen value as pressed', () => {
    harness.render(
      <SegmentedControl options={OPTIONS} value="curves" onChange={() => {}} ariaLabel="Section" />,
    )
    const pressed = buttons().filter((button) => button.getAttribute('aria-pressed') === 'true')
    expect(pressed).toHaveLength(1)
    expect(pressed[0].textContent).toBe('Curves')
  })

  it('has one tab stop: the selected option', () => {
    harness.render(
      <SegmentedControl options={OPTIONS} value="curves" onChange={() => {}} ariaLabel="Section" />,
    )
    const tabIndexes = buttons().map((button) => button.tabIndex)
    expect(tabIndexes).toEqual([-1, 0, -1])
  })

  it('arrow keys move the selection and the focus together', () => {
    const changes: string[] = []
    harness.render(<Controlled onChange={(value) => changes.push(value)} />)
    press(buttons()[0], 'ArrowRight')
    expect(changes).toEqual(['curves'])
    expect(document.activeElement).toBe(buttons()[1])
    expect(buttons().map((button) => button.tabIndex)).toEqual([-1, 0, -1])

    press(buttons()[1], 'ArrowRight')
    expect(changes[changes.length - 1]).toBe('hsl')
    expect(document.activeElement).toBe(buttons()[2])

    press(buttons()[2], 'ArrowRight')
    expect(changes[changes.length - 1]).toBe('sliders')
    expect(document.activeElement).toBe(buttons()[0])

    press(buttons()[0], 'ArrowLeft')
    expect(changes[changes.length - 1]).toBe('hsl')

    press(buttons()[2], 'Home')
    expect(changes[changes.length - 1]).toBe('sliders')
    expect(document.activeElement).toBe(buttons()[0])

    press(buttons()[0], 'End')
    expect(changes[changes.length - 1]).toBe('hsl')
    expect(document.activeElement).toBe(buttons()[2])
  })

  it('ignores keys that are not part of the pattern', () => {
    const changes: string[] = []
    harness.render(
      <SegmentedControl
        options={OPTIONS}
        value="sliders"
        onChange={(value) => changes.push(value)}
        ariaLabel="Section"
      />,
    )
    for (const k of ['a', 'Enter', ' ', 'PageDown']) press(buttons()[0], k)
    expect(changes).toEqual([])
  })

  it('still selects on click', () => {
    const changes: string[] = []
    harness.render(
      <SegmentedControl
        options={OPTIONS}
        value="sliders"
        onChange={(value) => changes.push(value)}
        ariaLabel="Section"
      />,
    )
    act(() => buttons()[2].click())
    expect(changes).toEqual(['hsl'])
  })

  it('survives an empty option list', () => {
    harness.render(<SegmentedControl options={[]} value="none" onChange={() => {}} />)
    expect(harness.container.querySelector('[role="group"]')).not.toBeNull()
    expect(buttons()).toHaveLength(0)
  })
})

describe('re-measuring an unchanged layout does not re-render (IMP-098)', () => {
  it('fires of the ResizeObserver with the same layout cause zero commits', () => {
    // The counter is Profiler commits, not render-function executions: React
    // still runs the body once for a same-state update before bailing out,
    // and that discarded pass touches no DOM. What the guard buys — and what
    // this asserts — is that no commit follows an unchanged measure.
    let commits = 0
    let fire: (() => void) | null = null
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          fire = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    // Real widths, so `measure()` returns a layout and `rowsFor` builds a
    // fresh array per call — the case the content compare exists for. (With
    // jsdom's zero boxes measure returns null and React bails on null→null
    // regardless, which would let a missing guard pass.)
    const rectSpy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 100,
      height: 20,
      left: 0,
      top: 0,
      right: 100,
      bottom: 20,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect)
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => 400,
    })
    try {
      harness.render(
        <Profiler
          id="segmented"
          onRender={() => {
            commits += 1
          }}
        >
          <SegmentedControl
            options={OPTIONS}
            value="sliders"
            onChange={() => {}}
            ariaLabel="Section"
          />
        </Profiler>,
      )
      // Settle first: the mount's layout-effect rebalance commits once more
      // after the first paint render. The baseline is the settled mount.
      act(() => {})
      act(() => {})
      expect(commits).toBeGreaterThan(0)
      // One fire per act: with an empty queue React computes the functional
      // update eagerly and bails out without rendering at all when the rows
      // are unchanged — the exact saving the guard exists for. (Batching the
      // fires into one act would collapse guarded and unguarded alike.)
      // The first fire is not counted: it flushes passive work the mount
      // scheduled, which commits once either way. Fires two and three are
      // the steady state — unguarded, each commits; guarded, neither does.
      act(() => {
        fire?.()
      })
      const settled = commits
      act(() => {
        fire?.()
      })
      act(() => {
        fire?.()
      })
      expect(commits).toBe(settled)
    } finally {
      vi.unstubAllGlobals()
      rectSpy.mockRestore()
      delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth
    }
  })

  it('sameRows compares layouts by content, not identity', async () => {
    const { sameRows } = await import('./segmentRows')
    expect(sameRows([2, 2], [2, 2])).toBe(true)
    expect(sameRows([2, 2], [3, 1])).toBe(false)
    expect(sameRows([2, 2], [2])).toBe(false)
    expect(sameRows(null, null)).toBe(true)
    expect(sameRows([1], null)).toBe(false)
  })
})
