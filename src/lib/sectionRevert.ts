import type { Doc } from '../model/types'

/**
 * Per-panel revert (IMP-120): pure section diff/restore over the document.
 *
 * A panel captures the whole `Doc` when it opens (documents are immutable
 * snapshots, so holding the reference costs nothing and can never drift).
 * `sectionChanged` compares one section of two snapshots; `sectionRestore`
 * returns a new document with exactly that section taken from the earlier
 * snapshot — everything else, including edits made in other panels since,
 * is left alone. The store applies it as one ordinary edit, so the revert
 * itself is one undo step.
 */

export type DocSection = Exclude<keyof Doc, 'schema'>

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

export function sectionChanged(before: Doc, after: Doc, section: DocSection): boolean {
  return !same(before[section], after[section])
}

export function sectionRestore(doc: Doc, section: DocSection, before: Doc): Doc {
  // Deep-cloned: the captured snapshot may be handed back again after
  // further edits, and must never alias the live document's section.
  const value = JSON.parse(JSON.stringify(before[section])) as Doc[DocSection]
  return { ...doc, [section]: value }
}
