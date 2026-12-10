/**
 * Which elements belong in a focus trap's cycle (IMP-047).
 *
 * The selector alone cannot express the rule: `:not([tabindex="-1"])` only
 * guards the `[tabindex]` arm, so a `<button tabIndex={-1}>` — a control
 * its author deliberately kept out of the tab order — was still matched by
 * the bare `button` arm and pulled back in by the trap's first-focus call.
 * The exclusion therefore lives in the filter, on the element's own
 * `tabIndex`, so it applies whatever tag carried the attribute.
 *
 * `BottomSheet` enumerates with this helper. `HelpOverlay` deliberately
 * does not: its trap is the panel itself (focused on open, with its
 * digit-key controls held at `tabIndex={-1}` by design), so there is no
 * list to share — only the rule, which is this filter.
 */
export const FOCUSABLE_SELECTOR = 'button, [href], input, select, textarea, [tabindex]'

export function focusableWithin(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (node) => !node.hasAttribute('disabled') && node.tabIndex !== -1,
  )
}
