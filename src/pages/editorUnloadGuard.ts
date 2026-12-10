import type { Doc } from '../model/types'

/**
 * The tab-close guard's decision (IMP-035): prompt only for edits the
 * quick-recovery mirror has not caught yet.
 *
 * The mirror is written on every autosave (debounced), so "dirty" is
 * precise rather than approximate: the live document differs from the
 * mirrored one. A freshly saved document compares equal and leaves
 * silently; with no mirror at all, unsaved history is the only signal
 * there is. The prompt itself is the browser's own — this module decides
 * *whether* to ask, never what the asking says.
 */
export type UnloadGuardInput = {
  present: Doc
  /** The mirrored document (`MirrorEntry.doc`), or null when no mirror exists. */
  mirroredDoc: unknown
  /** Whether the store holds any undoable edit (the no-mirror fallback signal). */
  hasHistory: boolean
}

export function shouldPromptOnUnload(input: UnloadGuardInput): boolean {
  if (input.mirroredDoc) {
    return JSON.stringify(input.present) !== JSON.stringify(input.mirroredDoc)
  }
  return input.hasHistory
}

/**
 * Install the `beforeunload` guard; returns the uninstaller.
 *
 * In-app navigation never reaches this handler — the router owns it and
 * the autosave flush on unmount covers the write — so the prompt can
 * only ever mean "the tab itself is going away".
 */
export function installUnloadGuard(
  readState: () => UnloadGuardInput,
  target: Window = window,
): () => void {
  const onBeforeUnload = (event: BeforeUnloadEvent) => {
    if (!shouldPromptOnUnload(readState())) return
    event.preventDefault()
    event.returnValue = ''
  }
  target.addEventListener('beforeunload', onBeforeUnload)
  return () => target.removeEventListener('beforeunload', onBeforeUnload)
}
