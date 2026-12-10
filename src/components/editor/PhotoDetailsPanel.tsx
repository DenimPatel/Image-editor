import { useEffect, useRef, useState } from 'react'
import { readJpegColorSpace } from '../../lib/metadata/exif'
import {
  describeColourSpace,
  formatDimensions,
  formatFileSize,
  formatFromMime,
} from '../../lib/photoInfo'
import { useDocStore } from '../../store/docStore'
import { IconButton } from '../controls/IconButton'
import controls from '../controls/controls.module.css'
import { CloseGlyph } from '../ui/icons'
import menu from '../ui/menu.module.css'
import styles from './editor.module.css'

export type PhotoDetailsPanelProps = {
  /**
   * Reads the encoded source bytes the editor currently holds, or null when
   * none are held. A getter rather than the blob itself: the bytes live in a
   * ref in the editor (they change as photos load), and reading a ref during
   * render is the access the React Compiler lint forbids. The panel calls
   * this from an effect keyed on the document's source asset, which is the
   * moment a new blob can exist.
   *
   * The file size and the colour space come from these bytes — the document
   * carries neither — so a restored session that lost them shows "Not
   * recorded" rather than a made-up number.
   */
  getBytes: () => Blob | null
  onClose: () => void
}

/**
 * The "Photo details" disclosure (IMP-017), replacing the toast that used to
 * announce `4032×3024 source · 3 layers` and vanish. Reference data belongs
 * in a region the reader can reopen, re-read and tab through — not a
 * message with a 3.2 s lifetime.
 *
 * Everything except colour space is read from the live document through
 * selectors, so the panel tracks the image while it is open: load another
 * photo and the numbers change under the reader. Colour space is parsed
 * from the source bytes (JPEG Exif only — `readJpegColorSpace` returns null
 * for anything else, which the panel reports as "Not recorded").
 *
 * Dismissal follows HistoryPanel/PresetPopover: Escape, a press outside,
 * or the close button. Focus lands on the dialog itself on open so a
 * screen reader announces "Photo details" rather than whatever the menu
 * trigger held.
 */
export function PhotoDetailsPanel({ getBytes, onClose }: PhotoDetailsPanelProps) {
  const source = useDocStore((state) => state.present.source)
  const layerCount = useDocStore((state) => state.present.layers.length)
  const rootRef = useRef<HTMLDivElement>(null)
  // The parsed blob and its colour code travel together: the code is only
  // ever shown for the blob it was read from, and a new source asset clears
  // both by replacing the pair, never by a synchronous reset in the effect.
  const [parsed, setParsed] = useState<{ blob: Blob | null; code: number | null }>({
    blob: null,
    code: null,
  })

  useEffect(() => {
    rootRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onClose()
    }
    const onPointerDown = (event: Event) => {
      if (!(event.target instanceof Node)) return
      if (rootRef.current?.contains(event.target)) return
      // The More menu this panel hangs off is part of the same disclosure,
      // not an "outside" press: the trigger opens the menu that carries the
      // toggle row, so treating either as outside would close the panel on
      // the way to the very control that reports its state — the row would
      // toggle twice (once here, once on click) and land back open.
      if (event.target instanceof Element) {
        if (event.target.closest('[role="menu"], [aria-haspopup="menu"]')) return
      }
      onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown, true)
    }
  }, [onClose])

  const assetId = source?.assetId
  useEffect(() => {
    let cancelled = false
    const blob = getBytes()
    if (!blob) return
    void blob
      .arrayBuffer()
      .then((buffer) => {
        if (!cancelled) setParsed({ blob, code: readJpegColorSpace(new Uint8Array(buffer)) })
      })
      .catch(() => {
        if (!cancelled) setParsed({ blob, code: null })
      })
    return () => {
      cancelled = true
    }
  }, [getBytes, assetId])

  // The editor only opens this panel over a loaded photo, but the document
  // type allows a null source (the pre-import document) — render nothing
  // rather than crash if that invariant ever changes.
  if (!source) return null

  const rows: Array<[string, string]> = [
    ['Dimensions', formatDimensions(source.width, source.height)],
    ['File size', parsed.blob ? formatFileSize(parsed.blob.size) : 'Not recorded'],
    ['Format', formatFromMime(source.mime)],
    ['Colour space', describeColourSpace(parsed.code)],
    ['Layers', layerCount === 1 ? '1 layer' : `${layerCount} layers`],
  ]

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-label="Photo details"
      tabIndex={-1}
      className={`${menu.menu} ${menu.menuEnd} ${styles.photoDetails}`}
    >
      <div className={styles.photoDetailsHead}>
        <p className={controls.sectionTitle}>Photo details</p>
        <IconButton label="Close photo details" onClick={onClose}>
          <CloseGlyph />
        </IconButton>
      </div>
      <dl className={styles.photoInfoList}>
        {rows.map(([label, value]) => (
          <div key={label} className={styles.photoInfoRow}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
