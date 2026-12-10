import { act, useState } from 'react'
import { describe, expect, it } from 'vitest'
import { createHarness } from '../../store/testHarness'
import { Stepper } from './Stepper'

const harness = createHarness()

function WidthStepper() {
  const [value, setValue] = useState(800)
  return <Stepper label="Width" value={value} min={1} max={4000} onChange={setValue} />
}

const byLabel = (label: string) =>
  Array.from(harness.container.querySelectorAll('button')).find(
    (node) => node.getAttribute('aria-label') === label,
  )

describe('Stepper (IMP-049)', () => {
  it('the group is named by its visible label', () => {
    act(() => {
      harness.render(<WidthStepper />)
    })
    const group = harness.container.querySelector('[role="group"]')
    const labelId = group?.getAttribute('aria-labelledby')
    expect(labelId).toBeTruthy()
    expect(document.getElementById(labelId ?? '')?.textContent).toBe('Width')
  })

  it('Increase Width announces the new value in the live region', () => {
    act(() => {
      harness.render(<WidthStepper />)
    })
    const region = () =>
      Array.from(harness.container.querySelectorAll('[role="status"]')).find((node) =>
        node.textContent?.trim(),
      )
    expect(region()?.textContent).toBe('800')
    act(() => {
      byLabel('Increase Width')?.click()
    })
    expect(region()?.textContent).toBe('801')
    act(() => {
      byLabel('Decrease Width')?.click()
    })
    expect(region()?.textContent).toBe('800')
  })
})
