import { describe, expect, it } from 'vitest'
import { createHarness } from '../../store/testHarness'
import { IconButton } from './IconButton'

const harness = createHarness()

describe('IconButton (IMP-048)', () => {
  it('carries data-tap in the default variant', () => {
    harness.render(
      <IconButton label="More options">
        <span>x</span>
      </IconButton>,
    )
    const button = harness.container.querySelector('button')
    expect(button?.hasAttribute('data-tap')).toBe(true)
    expect(button?.getAttribute('aria-label')).toBe('More options')
  })

  it('carries data-tap in the active variant too', () => {
    harness.render(
      <IconButton label="Compare" active>
        <span>x</span>
      </IconButton>,
    )
    const button = harness.container.querySelector('button')
    expect(button?.hasAttribute('data-tap')).toBe(true)
    expect(button?.className).toContain('iconButtonActive')
  })
})
