import { useState } from 'react'
import { sectionChanged, type DocSection } from '../../lib/sectionRevert'
import { revertSection } from '../../store/actions'
import { useDocStore } from '../../store/docStore'
import styles from './tools.module.css'

/**
 * "Revert this panel" (IMP-120): returns one section of the document to
 * the value it had when the panel opened, as a single undoable edit.
 *
 * The opened snapshot is captured in a `useState` initializer on first
 * render (documents are immutable, so holding the reference is both free
 * and drift-proof) and re-captured every time the panel remounts, which
 * is every time its tool is opened. Disabled while the section still
 * equals its opened value.
 */
export function PanelRevert({ section }: { section: DocSection }) {
  const present = useDocStore((state) => state.present)
  const [opened] = useState(() => useDocStore.getState().present)
  const changed = sectionChanged(opened, present, section)
  return (
    <button
      type="button"
      className={styles.textButton}
      disabled={!changed}
      onClick={() => revertSection(section, opened)}
    >
      Revert this panel
    </button>
  )
}
