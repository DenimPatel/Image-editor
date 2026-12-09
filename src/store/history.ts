/**
 * Pure undo/redo engine with coalescing.
 *
 * Kept free of React and zustand so it can be exhaustively unit-tested, and
 * so the same logic backs `docStore`. The engine never mutates its inputs.
 */

export type History<T> = {
  past: T[]
  present: T
  future: T[]
}

export const MAX_HISTORY = 50
export const COALESCE_MS = 600

/**
 * Transient coalescing state. An "interaction" is an explicit begin/end span
 * (e.g. a dial drag): the first mutation pushes one past entry and every
 * later mutation in the span only replaces `present`, so 40 pointermove
 * events across one drag become a single undo step.
 */
export type InteractionState = {
  key: string | null
  pastPushed: boolean
  lastKey: string | null
  lastAt: number
}

export const initialInteraction: InteractionState = {
  key: null,
  pastPushed: false,
  lastKey: null,
  lastAt: 0,
}

export type EditOptions = {
  /** Implicit-coalescing key; same key inside `COALESCE_MS` merges into one step. */
  key?: string | null
  /**
   * A transient edit updates `present` and drops `future` but never becomes an
   * undo step. For state that is not an image edit — export settings, the
   * render-loop scratch pad — where a 50-entry history of quality/dpi nudges
   * would evict the user's actual work.
   */
  transient?: boolean
  /**
   * The caller guarantees the recipe changed the document, so the store
   * skips its `structurallyEqual` walk (IMP-090). Only for hot paths whose
   * recipe constructs the change by construction — the draw stroke appends
   * pre-check existence, then appends. A wrong hint here does not lose the
   * edit (applyEdit still records it); it can only record a no-op step, so
   * callers must pre-check the precondition the recipe relies on.
   */
  assumesChanged?: boolean
  now?: number
}

export function createHistory<T>(present: T): History<T> {
  return { past: [], present, future: [] }
}

function pushPast<T>(past: T[], present: T): T[] {
  return [...past, present].slice(-MAX_HISTORY)
}

export function beginInteraction(interaction: InteractionState, key: string): InteractionState {
  // Only a span that starts from a closed state clears `pastPushed`. A nested
  // begin (a composite action that opens its own span inside another) is still
  // the same gesture, so it must not unlock a second `past` entry.
  const pastPushed = interaction.key === null ? false : interaction.pastPushed
  return { ...interaction, key, pastPushed }
}

export function endInteraction(interaction: InteractionState): InteractionState {
  return { ...interaction, key: null, pastPushed: false, lastKey: null }
}

/**
 * Apply a new present value, deciding whether it starts a new undo step.
 * Returns the next history + interaction state (both new objects).
 */
export function applyEdit<T>(
  history: History<T>,
  interaction: InteractionState,
  next: T,
  options: EditOptions = {},
): { history: History<T>; interaction: InteractionState } {
  if (Object.is(next, history.present)) {
    return { history, interaction }
  }

  if (options.transient === true) {
    // Applied, but not undoable: `future` is still dropped because the document
    // genuinely moved on, and the interaction bookkeeping is untouched so the
    // enclosing span still pushes its own single entry.
    return {
      history: { past: history.past, present: next, future: [] },
      interaction,
    }
  }

  const now = options.now ?? Date.now()
  const key = options.key ?? null

  let shouldPush: boolean
  if (interaction.key !== null) {
    // Inside an explicit interaction: push only the first mutation.
    shouldPush = !interaction.pastPushed
  } else {
    const merging =
      key !== null && interaction.lastKey === key && now - interaction.lastAt < COALESCE_MS
    shouldPush = !merging
  }

  const historyNext: History<T> = {
    past: shouldPush ? pushPast(history.past, history.present) : history.past,
    present: next,
    future: [],
  }

  const interactionNext: InteractionState = {
    ...interaction,
    pastPushed: interaction.key !== null ? true : interaction.pastPushed,
    lastKey: interaction.key !== null ? null : key,
    lastAt: now,
  }

  return { history: historyNext, interaction: interactionNext }
}

export function undo<T>(
  history: History<T>,
  interaction: InteractionState = initialInteraction,
): { history: History<T>; interaction: InteractionState } {
  if (history.past.length === 0) {
    return { history, interaction: endInteraction(interaction) }
  }
  const previous = history.past[history.past.length - 1]
  return {
    history: {
      past: history.past.slice(0, -1),
      present: previous,
      future: [history.present, ...history.future],
    },
    interaction: endInteraction(interaction),
  }
}

export function redo<T>(
  history: History<T>,
  interaction: InteractionState = initialInteraction,
): { history: History<T>; interaction: InteractionState } {
  if (history.future.length === 0) {
    return { history, interaction: endInteraction(interaction) }
  }
  const [next, ...rest] = history.future
  return {
    history: {
      past: pushPast(history.past, history.present),
      present: next,
      future: rest,
    },
    interaction: endInteraction(interaction),
  }
}

export function canUndo<T>(history: History<T>): boolean {
  return history.past.length > 0
}

export function canRedo<T>(history: History<T>): boolean {
  return history.future.length > 0
}

/**
 * Jump to any state in the timeline as ONE undoable step (IMP-113).
 *
 * `index` counts over `[...past, present, ...future]`, oldest first. The
 * current present is pushed onto `past` (through the same capped
 * `pushPast` every edit uses) and the target becomes present with an empty
 * future — so one Undo after a jump returns to exactly where the user was,
 * and the redo stack the jump discarded is gone with the same semantics as
 * any fresh edit. Out-of-range and current indexes are no-ops.
 */
export function jumpTo<T>(
  history: History<T>,
  index: number,
): { history: History<T>; interaction: InteractionState } {
  const states = [...history.past, history.present, ...history.future]
  const target = states[index]
  if (!target || target === history.present) {
    return { history, interaction: initialInteraction }
  }
  return {
    history: {
      past: pushPast(history.past, history.present),
      present: target,
      future: [],
    },
    interaction: initialInteraction,
  }
}
