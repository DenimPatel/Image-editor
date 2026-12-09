import type { Doc } from '../model/types'

/**
 * Name an edit by the first section it changed (IMP-113).
 *
 * History entries are bare document snapshots — the engine stores no
 * labels — so the timeline derives each row's name by diffing consecutive
 * states. Priority order puts the change a user made deliberately first:
 * a new photo, a layer arriving or leaving, then the working sections
 * (crop, curves, colour) ahead of the bookkeeping (export settings,
 * passport frame) that often rides along in the same edit.
 */

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

export function describeEdit(before: Doc, after: Doc): string {
  if (before.source?.assetId !== after.source?.assetId) return 'New image'
  if (after.layers.length > before.layers.length) return 'Layer added'
  if (after.layers.length < before.layers.length) return 'Layer removed'
  if (!same(after.layers, before.layers)) return 'Layers'
  if (!same(after.masks, before.masks)) return 'Mask'
  // Orientation/crop before perspective: rotating remaps the perspective
  // corners too, and a quarter-turn is a Crop edit, not a perspective one.
  // A pure perspective adjust leaves both untouched and still lands below.
  if (
    !same(after.geometry.crop, before.geometry.crop) ||
    !same(after.geometry.orientation, before.geometry.orientation)
  ) {
    return 'Crop'
  }
  if (!same(after.geometry.perspective, before.geometry.perspective)) return 'Perspective'
  if (after.geometry.straighten !== before.geometry.straighten) return 'Straighten'
  if (!same(after.curves, before.curves)) return 'Curves'
  if (!same(after.hsl, before.hsl)) return 'HSL'
  if (!same(after.look, before.look)) return 'Look'
  if (!same(after.adjust, before.adjust)) return 'Adjustments'
  if (!same(after.effects, before.effects)) return 'Effects'
  if (!same(after.localAdjusts, before.localAdjusts)) return 'Local adjustment'
  if (!same(after.retouch, before.retouch)) return 'Retouch'
  if (!same(after.background, before.background)) return 'Background'
  if (!same(after.output, before.output)) return 'Export settings'
  if (!same(after.passport, before.passport)) return 'Passport'
  if (!same(after.identity, before.identity)) return 'Document details'
  return 'Edit'
}
