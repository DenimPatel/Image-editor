import { beforeEach, describe, expect, it } from 'vitest'
import { TOOL_IDS, useUiStore, type ToolId } from '../store/uiStore'
import { openExportPanel } from './editorOpenExport'

/**
 * "Done" from every reachable state.
 *
 * The guard this replaced — open export only when no tool was open — made
 * the Done button a silent no-op in the only states anyone presses it:
 * with a tool open. The table below is the contract that replaces it: from
 * `null` and from every `ToolId`, including `export` itself, Done yields
 * the export panel. Idempotent at export, never inert anywhere.
 */

beforeEach(() => {
  useUiStore.setState({ activeTool: null })
})

describe('openExportPanel', () => {
  it.each([null, ...TOOL_IDS] as (ToolId | null)[])(
    'from %s, Done lands on the export panel',
    (from) => {
      useUiStore.setState({ activeTool: from })
      openExportPanel()
      expect(useUiStore.getState().activeTool).toBe('export')
    },
  )

  it('is idempotent: pressing Done again changes nothing', () => {
    openExportPanel()
    const first = useUiStore.getState().activeTool
    openExportPanel()
    expect(first).toBe('export')
    expect(useUiStore.getState().activeTool).toBe(first)
  })
})
