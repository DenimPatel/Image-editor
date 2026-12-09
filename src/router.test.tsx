import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_TITLE, RouteTitle } from './components/ui/RouteTitle'
import { createHarness } from './store/testHarness'
import { routes } from './router'

const harness = createHarness()

afterEach(() => {
  harness.unmount()
  vi.restoreAllMocks()
})

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

function Boom(): JSX.Element {
  throw new Error('route element exploded')
}

describe('D8-F14: per-route document.title', () => {
  it('RouteTitle sets document.title and updates it when the route changes', () => {
    act(() => {
      harness.render(
        <RouteTitle title="Editor — Interactive Image Editor">
          <p>panel</p>
        </RouteTitle>,
      )
    })
    expect(document.title).toBe('Editor — Interactive Image Editor')
    act(() => {
      harness.render(
        <RouteTitle title="Interactive Image Editor — crop, adjust and export in your browser">
          <p>panel</p>
        </RouteTitle>,
      )
    })
    expect(document.title).toBe(
      'Interactive Image Editor — crop, adjust and export in your browser',
    )
    // The page is still rendered; only the title changes.
    expect(harness.container.textContent).toBe('panel')
  })

  it('ships a default title for the first paint before React mounts', () => {
    expect(DEFAULT_TITLE).toBe('Interactive Image Editor')
    expect(readFileSync(resolve(process.cwd(), 'index.html'), 'utf8')).toContain(
      `<title>${DEFAULT_TITLE}</title>`,
    )
  })
})

describe('D8-F06: the route table', () => {
  it('gives every route an errorElement', () => {
    expect(routes.length).toBe(4)
    for (const route of routes) {
      expect(route.errorElement, `route ${route.path} has no errorElement`).toBeTruthy()
    }
  })

  it('gives the Hub and the Editor distinct document titles', () => {
    const elements = routes.map((route) => route.element)
    const titles = elements.map((element) => {
      // The title lives in a RouteTitle wrapper; read it off the element tree
      // rather than importing the pages, which would drag the whole editor in.
      const props = element as { props: { title: string; children: unknown } }
      return props.props.title
    })
    expect(new Set(titles).size).toBe(2)
    expect(titles[0]).toMatch(/crop, adjust and export/)
    expect(titles[1]).toMatch(/^Editor/)
  })

  it('a route element that throws lands on the crash screen with recovery', () => {
    const router = createMemoryRouter(
      [{ path: '/', element: <Boom />, errorElement: routes[0].errorElement }],
      { initialEntries: ['/'] },
    )
    act(() => {
      harness.render(<RouterProvider router={router} />)
    })
    expect(harness.container.querySelector('[role="alert"]')).not.toBeNull()
    const labels = Array.from(harness.container.querySelectorAll('button')).map(
      (button) => button.textContent,
    )
    expect(labels).toContain('Reload')
    // The destructive way out, and it says what it destroys. `RouteError` wires
    // it to `clearSession`, which drops the session row and every asset row —
    // the photo and the edits. A crash screen that offered that as a bare
    // "Start over", directly under a line promising the session was still
    // stored, was asking a user to make the worst available decision on the
    // grounds that the least important word was "over".
    expect(labels).toContain('Start over — deletes your photo and edits')
    expect(harness.container.textContent).toContain(
      'still stored on this device — until you start over, which deletes the photo and the edits together.',
    )
    expect(labels).toContain('Back to the home page')
  })

  it('a start-over whose delete is refused stays on the crash screen and says so (IMP-091)', async () => {
    // No IndexedDB is installed in this file, so the real delete behind
    // start-over is refused — the production failure this case exists for.
    const router = createMemoryRouter(
      [{ path: '/', element: <Boom />, errorElement: routes[0].errorElement }],
      { initialEntries: ['/'] },
    )
    act(() => {
      harness.render(<RouterProvider router={router} />)
    })
    const startOverButton = Array.from(harness.container.querySelectorAll('button')).find(
      (candidate) => candidate.textContent === 'Start over — deletes your photo and edits',
    )
    if (!startOverButton) throw new Error('no start-over button on the crash screen')
    await act(async () => {
      startOverButton.click()
      await Promise.resolve()
    })
    const confirm = Array.from(harness.container.querySelectorAll('button')).find(
      (candidate) => candidate.textContent === 'Start over',
    )
    if (!confirm) throw new Error('start over asked no confirmation')
    await act(async () => {
      confirm.click()
      await Promise.resolve()
      await Promise.resolve()
    })
    // Still on the crash screen, told the delete did not land, with the
    // same button available to try again — not navigated into an editor
    // still holding the photo it promised to delete.
    expect(harness.container.querySelector('[role="alert"]')).not.toBeNull()
    expect(harness.container.textContent).toContain('could not be deleted')
    const labels = Array.from(harness.container.querySelectorAll('button')).map(
      (button) => button.textContent,
    )
    expect(labels).toContain('Start over — deletes your photo and edits')
  })

  it('a 404 from a loader is reported as a 404 rather than a crash', async () => {
    const router = createMemoryRouter(
      [
        {
          path: '/editor/bogus',
          // React Router normalises a Response thrown by a loader into its own
          // ErrorResponse, which is what `isRouteErrorResponse` recognises.
          loader: () => {
            throw new Response('no such tool', { status: 404, statusText: 'Not Found' })
          },
          element: <p>never</p>,
          errorElement: routes[0].errorElement,
        },
      ],
      { initialEntries: ['/editor/bogus'] },
    )
    await act(async () => {
      harness.render(<RouterProvider router={router} />)
      await router.state.initialized
    })
    expect(harness.container.querySelector('[role="alert"]')).not.toBeNull()
    expect(harness.container.textContent).toContain('Page not found')
    expect(harness.container.textContent).toContain('Not Found')
  })
})

describe('the lazy route thunks (IMP-097)', () => {
  beforeAll(() => {
    // The Hub's reveal effect needs both; jsdom has neither. The stubs only
    // have to let the chunk mount — the observer's behaviour is Hub.test's.
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
  })

  afterAll(() => {
    vi.unstubAllGlobals()
  })

  async function renderAt(path: string) {
    const memory = createMemoryRouter(routes, { initialEntries: [path] })
    await act(async () => {
      harness.render(<RouterProvider router={memory} />)
      await memory.state.initialized
    })
    return memory
  }

  it('navigating to / loads the Hub chunk through its thunk', async () => {
    await renderAt('/')
    await vi.waitFor(
      () => {
        expect(harness.container.textContent).toContain('Crop & Straighten')
      },
      { timeout: 15_000 },
    )
  })

  it('navigating to /editor loads the Editor chunk through its thunk', async () => {
    await renderAt('/editor')
    // First-load transform of the editor chunk is seconds-scale in jsdom.
    await vi.waitFor(
      () => {
        expect(harness.container.textContent).toContain('Edit an image')
      },
      { timeout: 15_000 },
    )
  })

  it('an unknown path renders the Hub through the catch-all route', async () => {
    await renderAt('/no-such-page')
    await vi.waitFor(
      () => {
        expect(harness.container.textContent).toContain('Crop & Straighten')
      },
      { timeout: 15_000 },
    )
    expect(document.title).toBe(
      'Interactive Image Editor — crop, adjust and export in your browser',
    )
  })
})
