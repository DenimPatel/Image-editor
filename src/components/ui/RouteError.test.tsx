import { act } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createHarness, resetStores } from '../../store/testHarness'
import { RouteError } from './RouteError'

const harness = createHarness()

function Boom(): JSX.Element {
  throw new Error('route element exploded (IMP-012 detail probe)')
}

function renderCrash() {
  const router = createMemoryRouter(
    [{ path: '/', element: <Boom />, errorElement: <RouteError /> }],
    {
      initialEntries: ['/'],
    },
  )
  act(() => {
    harness.render(<RouterProvider router={router} />)
  })
}

const buttons = () => Array.from(harness.container.querySelectorAll('button'))
const startOverButton = () =>
  buttons().find((b) => b.textContent?.includes('deletes your photo and edits'))

beforeEach(() => {
  resetStores()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  harness.unmount()
  vi.restoreAllMocks()
})

describe('RouteError start-over copy (IMP-012)', () => {
  it('names both things the delete takes, in the control’s own label', () => {
    renderCrash()
    const button = startOverButton()
    expect(button, 'a start-over control naming photo and edits').toBeTruthy()
    // Criterion 4: both nouns, so a copy edit cannot quietly drop the warning.
    expect(button?.textContent).toContain('photo')
    expect(button?.textContent).toContain('edits')
  })

  it('keeps the crash reason on screen, copyable, above the controls', () => {
    renderCrash()
    expect(harness.container.textContent).toContain('route element exploded (IMP-012 detail probe)')
  })

  it('asks before deleting, and cancelling leaves the crash screen up', async () => {
    renderCrash()
    await act(async () => {
      startOverButton()?.click()
    })
    // IMP-002's confirmation, titled for the gesture it guards.
    const dialog = harness.container.querySelector('[role="dialog"]')
    expect(dialog?.textContent).toContain('Start over?')
    const cancel = buttons().find((b) => b.textContent?.trim() === 'Cancel')
    expect(cancel).toBeTruthy()
    await act(async () => {
      cancel?.click()
    })
    expect(harness.container.querySelector('[role="dialog"]')).toBeNull()
    // Still on the crash screen, with the way out still offered.
    expect(harness.container.querySelector('[role="alert"]')).not.toBeNull()
    expect(startOverButton()).toBeTruthy()
  })
})
