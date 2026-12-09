import { useUiStore } from '../store/uiStore'

/**
 * "Done" is not a toggle and not a suggestion: from any tool — including
 * none, and including export itself — it lands on the export panel. Guarding
 * this on `!activeTool` made the button a silent no-op whenever a tool was
 * open, which is the only state anyone presses it from.
 */
export function openExportPanel(): void {
  useUiStore.getState().setActiveTool('export')
}
