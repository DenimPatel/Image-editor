import type { Doc } from '../../model/types'
import { MAX_RECIPE_CHARS, looksLikeRecipe, serializeRecipe } from './recipes'

/**
 * A recipe as a shareable file (IMP-114).
 *
 * The clipboard and localStorage transports carry the document's look
 * between tabs of one browser. A file is the transport that survives
 * sending to another person: one `.ie-recipe.json` whose bytes are the
 * same recipe JSON `serializeRecipe` writes to the clipboard, minus the
 * two things a file must never carry — the source asset (the photo is
 * not the recipe) and the layer stack (image/text layers reference this
 * document's assets; a recipe is colour sections only). Output,
 * passport frame and appearance settings are already excluded by
 * `serializeRecipe` — appearance is chrome, not content, and a recipe
 * file must never smuggle a theme change into someone else's editor.
 */

export type RecipeFileParse = { ok: true; text: string } | { ok: false; reason: string }

/** A trimmed, filesystem-safe base name for a recipe file. */
export function recipeFileName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '')
  return `${cleaned.length > 0 ? cleaned : 'recipe'}.ie-recipe.json`
}

/** The file's bytes: the clipboard recipe JSON with layers stripped out. */
export function serializeRecipeFile(doc: Doc, name: string): { filename: string; text: string } {
  const parsed = JSON.parse(serializeRecipe(doc)) as Record<string, unknown>
  delete parsed.layers
  return { filename: recipeFileName(name), text: JSON.stringify(parsed) }
}

/**
 * Validate dropped file text as a recipe, naming the part that failed.
 * Success hands back the text for `applyRecipe`, which runs the whole
 * migration chain exactly as a clipboard paste does.
 */
export function parseRecipeFileText(text: string): RecipeFileParse {
  if (text.length > MAX_RECIPE_CHARS) {
    return { ok: false, reason: 'That file is too large to be a recipe.' }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'That file is not JSON, so it cannot be a recipe.' }
  }
  if (!looksLikeRecipe(text)) {
    return {
      ok: false,
      reason:
        'That JSON has no recipe fields (no schema, adjust or geometry), so nothing was applied.',
    }
  }
  void parsed
  return { ok: true, text }
}
