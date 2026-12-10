import { useCallback, useEffect, useState } from 'react'

/**
 * Bottom-fade state for a scrolling body (IMP-052, extracted from
 * `BottomSheet`'s IMP-046 implementation so the Appearance panel shares
 * the one mechanism).
 *
 * `showFade` is true exactly while more content sits below the fold:
 * `scrollTop + clientHeight < scrollHeight - 1`. It recomputes on scroll
 * and after every render (content changes heights without scrolling —
 * tool switches, panel content swaps).
 *
 * The element is held in state via a callback ref rather than returned
 * as a ref object: reading `ref.current` during render is banned by the
 * React Compiler lint, and consumers need the element for their own
 * scroll resets.
 *
 * `HelpOverlay` deliberately does not use this: its scroller is the panel
 * itself and its fades are sticky in-flow elements pinned to both edges,
 * a different mechanism for a different box.
 */
export function useScrollFade<T extends HTMLElement>() {
  const [element, setElement] = useState<T | null>(null)
  const [showFade, setShowFade] = useState(false)

  const sync = useCallback(() => {
    if (!element) return
    const next = element.scrollTop + element.clientHeight < element.scrollHeight - 1
    setShowFade((previous) => (previous === next ? previous : next))
  }, [element])

  /* eslint-disable react-hooks/set-state-in-effect -- syncing from the DOM
     scroll geometry, an external system; the bail-out above keeps it from
     cascading (same justification as useRenderLoop's create effect). */
  useEffect(() => {
    sync()
  })

  const resetScroll = useCallback(() => {
    // eslint-disable-next-line react-hooks/immutability -- scrollTop is DOM state, not React state; resetting it is the point of this helper.
    if (element) element.scrollTop = 0
  }, [element])

  return [element, setElement, showFade, sync, resetScroll] as const
}
