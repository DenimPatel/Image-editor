import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDoc } from '../../model/defaults'
import type { Doc } from '../../model/types'
import { useDocStore } from '../../store/docStore'
import { createHarness, resetStores } from '../../store/testHarness'
import { PhotoDetailsPanel } from './PhotoDetailsPanel'

const harness = createHarness()

function docWithSource(overrides: Partial<Doc> = {}): Doc {
  return {
    ...createDoc(),
    source: {
      assetId: 'asset-1',
      width: 4032,
      height: 3024,
      name: 'IMG_4821.jpg',
      mime: 'image/jpeg',
    },
    ...overrides,
  }
}

function renderPanel(bytes: Blob | null = null, onClose: () => void = () => {}) {
  harness.render(<PhotoDetailsPanel getBytes={() => bytes} onClose={onClose} />)
}

const dialog = () => harness.container.querySelector<HTMLElement>('[role="dialog"]')

beforeEach(() => {
  resetStores()
  useDocStore.getState().load(docWithSource())
})
afterEach(() => harness.unmount())

describe('PhotoDetailsPanel (IMP-017)', () => {
  it('shows the live document facts under a stable accessible name', () => {
    renderPanel()
    const panel = dialog()
    expect(panel?.getAttribute('aria-label')).toBe('Photo details')
    expect(panel?.textContent).toContain('4032 × 3024')
    expect(panel?.textContent).toContain('JPEG')
    expect(panel?.textContent).toContain('0 layers')
    // No bytes held: size and colour space say so rather than inventing.
    expect(panel?.textContent).toContain('Not recorded')
  })

  it('updates when the document changes under it', () => {
    renderPanel()
    expect(dialog()?.textContent).toContain('4032 × 3024')

    act(() => {
      useDocStore.getState().load(
        docWithSource({
          source: { assetId: 'asset-2', width: 800, height: 600, name: 'x.png', mime: 'image/png' },
        }),
      )
    })
    expect(dialog()?.textContent).toContain('800 × 600')
    expect(dialog()?.textContent).toContain('PNG')
  })

  it('formats the file size from the held bytes', async () => {
    renderPanel(new Blob([new Uint8Array(1536)], { type: 'image/jpeg' }))
    // The bytes are read in an effect (the panel never touches the editor's
    // ref during render), so the size lands a tick after mount.
    await vi.waitFor(() => {
      expect(dialog()?.textContent).toContain('1.5 KB')
    })
  })

  it('takes focus on open, so the dialog itself is announced', () => {
    renderPanel()
    expect(document.activeElement).toBe(dialog())
  })

  it('closes on Escape and on the close button', () => {
    const onClose = vi.fn()
    renderPanel(null, onClose)
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(onClose).toHaveBeenCalledTimes(1)

    const close = harness.container.querySelector<HTMLButtonElement>(
      'button[aria-label="Close photo details"]',
    )
    expect(close).not.toBeNull()
    act(() => close?.click())
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('renders nothing before a photo is loaded', () => {
    useDocStore.getState().load(createDoc())
    renderPanel()
    expect(dialog()).toBeNull()
  })

  it('does not treat the controlling menu as an outside press (IMP-017)', () => {
    const onClose = vi.fn()
    renderPanel(null, onClose)
    // The More menu (and its trigger) belong to this disclosure: a press
    // there is how the user reaches the toggle row, so it must not dismiss
    // the panel on the way in.
    const menuEl = document.createElement('div')
    menuEl.setAttribute('role', 'menu')
    document.body.appendChild(menuEl)
    act(() => {
      menuEl.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true }))
    })
    expect(onClose).not.toHaveBeenCalled()

    const elsewhere = document.createElement('div')
    document.body.appendChild(elsewhere)
    act(() => {
      elsewhere.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true }))
    })
    expect(onClose).toHaveBeenCalledOnce()
    menuEl.remove()
    elsewhere.remove()
  })
})
