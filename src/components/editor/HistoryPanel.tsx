import { useEffect, useRef } from 'react'
import { describeEdit } from '../../lib/historyLabels'
import { jumpToHistory } from '../../store/actions'
import { useDocStore } from '../../store/docStore'
import controls from '../controls/controls.module.css'
import menu from '../ui/menu.module.css'

export type HistoryPanelProps = {
  onClose: () => void
}

/**
 * The edit timeline (IMP-113): every state the engine holds, oldest first,
 * the current one marked. Rows are named by `describeEdit` on consecutive
 * snapshots — the engine stores no labels, so the name is derived here from
 * the same pure diff a test can pin.
 *
 * Activating a row jumps through `jumpToHistory`, which restores that state
 * as ONE undoable step: Undo immediately afterwards returns to where the
 * user was before the jump. The panel never writes the store directly —
 * it reads `past`/`present`/`future` and calls the action.
 */
export function HistoryPanel({ onClose }: HistoryPanelProps) {
  const past = useDocStore((state) => state.past)
  const present = useDocStore((state) => state.present)
  const future = useDocStore((state) => state.future)
  const rootRef = useRef<HTMLDivElement>(null)
  const currentRef = useRef<HTMLButtonElement>(null)

  const states = [...past, present, ...future]
  const currentIndex = past.length

  useEffect(() => {
    currentRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onClose()
    }
    const onPointerDown = (event: Event) => {
      if (!(event.target instanceof Node)) return
      if (rootRef.current?.contains(event.target)) return
      onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown, true)
    }
  }, [onClose])

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-label="Edit history"
      className={`${menu.menu} ${menu.menuEnd}`}
      style={{ width: 300, maxHeight: '70vh', overflowY: 'auto' }}
    >
      <p className={controls.sectionTitle} style={{ margin: '2px 6px 6px' }}>
        Edit history
      </p>
      {states.map((state, index) => {
        const previous = index > 0 ? states[index - 1] : undefined
        const label = previous ? describeEdit(previous, state) : 'Original'
        const isCurrent = index === currentIndex
        return (
          <button
            key={index}
            ref={isCurrent ? currentRef : undefined}
            type="button"
            className={menu.menuItem}
            aria-current={isCurrent ? 'true' : undefined}
            aria-label={isCurrent ? `${label} (current)` : label}
            onClick={() => {
              jumpToHistory(index)
              onClose()
            }}
          >
            {label}
            {isCurrent ? ' · current' : ''}
          </button>
        )
      })}
    </div>
  )
}
