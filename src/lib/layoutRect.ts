/**
 * A drag element's bounding box, read once per gesture (IMP-098).
 *
 * Three drag surfaces used to call `getBoundingClientRect()` on every
 * pointermove. Each such read can force a synchronous layout — the browser
 * must flush pending style/layout work before it can answer — and
 * `EditorCanvas` rewrites the canvas transform every frame, so every move
 * paid a reflow to learn a rectangle that had not changed since
 * pointer-down.
 *
 * The cache is keyed by element and invalidated wholesale on window
 * `resize` or any `scroll` (capture phase, so nested scrollers count):
 * the two events that can move a laid-out box without the element itself
 * changing. A box read through here can therefore never be staler than
 * the last resize/scroll — the same freshness the per-event reads had,
 * at one read per gesture instead of hundreds.
 */

const cache = new Map<Element, DOMRect>()
let invalidating = false

function invalidate(): void {
  cache.clear()
}

function installInvalidation(): void {
  if (invalidating) return
  invalidating = true
  window.addEventListener('resize', invalidate)
  window.addEventListener('scroll', invalidate, true)
}

export function cachedRect(element: Element | null | undefined): DOMRect | null {
  if (!element) return null
  const hit = cache.get(element)
  if (hit) return hit
  const rect = element.getBoundingClientRect()
  cache.set(element, rect)
  installInvalidation()
  return rect
}

/** Test seam: drop every cached box as a resize/scroll would. */
export function invalidateRectCache(): void {
  cache.clear()
}
