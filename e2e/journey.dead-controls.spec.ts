import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'

type ReadDoc = () => Promise<unknown>
type Settle = () => Promise<void>

/**
 * The dead-control sweep (IMP-036).
 *
 * D-01/D-02 were controls that did nothing (or nothing discoverable), found
 * one report at a time. This spec enumerates the interactive controls of
 * the top bar, the tab bar, the compare cluster, the More menu and every
 * tool panel — by accessible name, never by CSS class — presses each one
 * from a state where it is expected to act, and fails when the press
 * changes neither the document (`readDoc()`), nor the accessibility tree
 * (`ariaSnapshot()`), nor anything else observable.
 *
 * A press whose effect is a file download cannot move that fingerprint, so
 * those controls carry an explicit download expectation instead. A control
 * allowed to be inert must appear in INERT_OK with its reason — there is no
 * silent skip, and adding an entry is a reviewable act, mirroring
 * `e2e/a11y.spec.ts`'s empty-ALLOWED discipline.
 */
export const INERT_OK: Record<string, string> = {
  // Pressing it downloads the ~42 MB matting model from a CDN. Covered only
  // by the E2E_MATTING=1 gated spec (see e2e/fixtures.ts); pressing it here
  // would download the model in every CI leg.
  'Remove background':
    'downloads the matting model; covered by the E2E_MATTING-gated spec, never pressed here',
}

async function fingerprint(page: Page, readDoc: ReadDoc): Promise<string> {
  const [doc, aria] = await Promise.all([readDoc(), page.locator('body').ariaSnapshot()])
  return JSON.stringify({ doc, aria })
}

/** Press, then require the fingerprint to move. The control's name is the failure message. */
async function press(
  page: Page,
  readDoc: ReadDoc,
  settle: Settle,
  name: string,
  act: () => Promise<void>,
) {
  const before = await fingerprint(page, readDoc)
  await act()
  await settle()
  await expect
    .poll(async () => (await fingerprint(page, readDoc)) !== before, {
      message: `dead control: "${name}" changed neither the document nor the accessibility tree`,
      timeout: 8000,
    })
    .toBe(true)
}

async function pressButton(
  page: Page,
  readDoc: ReadDoc,
  settle: Settle,
  scope: Locator,
  name: string,
) {
  await press(page, readDoc, settle, name, async () => {
    await scope.getByRole('button', { name, exact: true }).click()
  })
}

async function nudgeSlider(
  page: Page,
  readDoc: ReadDoc,
  settle: Settle,
  scope: Locator,
  name: string,
  key = 'PageUp',
) {
  const slider = scope.getByRole('slider', { name })
  await press(page, readDoc, settle, `slider "${name}"`, async () => {
    await slider.focus()
    await page.keyboard.press(key)
  })
}

async function fillTextbox(
  page: Page,
  readDoc: ReadDoc,
  settle: Settle,
  scope: Locator,
  name: string,
  value: string,
) {
  await press(page, readDoc, settle, `textbox "${name}"`, async () => {
    await scope.getByRole('textbox', { name }).fill(value)
    await page.keyboard.press('Tab')
  })
}

async function loadFresh(ctx: {
  page: Page
  goto: (path?: string) => Promise<void>
  clearStorage: () => Promise<void>
  loadSample: (label?: string) => Promise<void>
  settle: Settle
}) {
  await ctx.page.setViewportSize({ width: 1280, height: 900 })
  await ctx.goto('/editor')
  await ctx.clearStorage()
  await ctx.loadSample('Sample 1')
  await ctx.settle()
}

test.describe('dead-control sweep (IMP-036)', () => {
  test('the top bar: edit, undo, redo, menu, Done', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })

    // Undo/Redo are dead until there is something to undo: make an edit,
    // then both must act.
    const panel = await openTool('Adjust')
    await nudgeSlider(page, readDoc, settle, panel, 'Exposure')
    await pressButton(page, readDoc, settle, page.locator('header'), 'Undo')
    await pressButton(page, readDoc, settle, page.locator('header'), 'Redo')

    // Close the sheet, then More options must open its menu.
    await pressButton(page, readDoc, settle, panel, 'Close')
    await pressButton(page, readDoc, settle, page.locator('header'), 'More options')
    await expect(page.getByRole('menu', { name: 'More options' })).toBeVisible()
    await page.keyboard.press('Escape')
    await settle()

    // Done opens the export sheet.
    await press(page, readDoc, settle, 'Done', async () => {
      await page.locator('header').getByRole('button', { name: 'Done' }).click()
    })
    await expect(page.getByRole('dialog', { name: 'Export' })).toBeVisible()
  })

  test('the compare cluster toggles', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    await pressButton(page, readDoc, settle, page.locator('body'), 'Compare')
    await pressButton(page, readDoc, settle, page.locator('body'), 'Compare')
    await pressButton(
      page,
      readDoc,
      settle,
      page.locator('body'),
      'Blink compare, alternating every 500 ms',
    )
    await pressButton(page, readDoc, settle, page.locator('body'), 'Split compare')
    await pressButton(page, readDoc, settle, page.locator('body'), 'Split compare')
  })

  test('every More-menu row does something', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })

    const openMenu = async () => {
      await page.locator('header').getByRole('button', { name: 'More options' }).click()
      await expect(page.getByRole('menu', { name: 'More options' })).toBeVisible()
    }
    const row = (name: string) => page.getByRole('menuitem', { name, exact: true })

    // Precondition: an edit worth copying, resetting and pasting back.
    const panel = await openTool('Adjust')
    await nudgeSlider(page, readDoc, settle, panel, 'Exposure')
    await page.keyboard.press('Escape')
    await settle()

    await openMenu()
    await press(page, readDoc, settle, 'Keyboard shortcuts', async () => {
      await row('Keyboard shortcuts').click()
    })
    await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible()
    await page.keyboard.press('Escape')
    await settle()

    await openMenu()
    await press(page, readDoc, settle, 'Appearance…', async () => {
      await row('Appearance…').click()
    })
    await expect(page.getByRole('dialog', { name: 'Appearance' })).toBeVisible()
    await page.keyboard.press('Escape')
    await settle()

    await openMenu()
    await press(page, readDoc, settle, 'Copy edits', async () => {
      await row('Copy edits').click()
    })

    await openMenu()
    await press(page, readDoc, settle, 'Reset all edits', async () => {
      await row('Reset all edits').click()
    })

    await openMenu()
    await press(page, readDoc, settle, 'Paste edits', async () => {
      await row('Paste edits').click()
    })

    await openMenu()
    await press(page, readDoc, settle, 'Save preset…', async () => {
      await row('Save preset…').click()
    })
    await expect(page.getByRole('dialog', { name: /preset/i })).toBeVisible()
    await page.keyboard.press('Escape')
    await settle()

    await openMenu()
    await press(page, readDoc, settle, 'Edit history', async () => {
      await row('Edit history').click()
    })
    await expect(page.getByRole('dialog', { name: 'Edit history' })).toBeVisible()
    await page.keyboard.press('Escape')
    await settle()

    await openMenu()
    await press(page, readDoc, settle, 'Photo details', async () => {
      await row('Photo details').click()
    })
    await expect(page.getByRole('dialog', { name: 'Photo details' })).toBeVisible()
    await page.keyboard.press('Escape')
    await settle()

    // Added with IMP-014, after this sweep first landed: the orientation
    // row must do something too, or the sweep stops being exhaustive.
    await openMenu()
    await press(page, readDoc, settle, 'How this editor works', async () => {
      await row('How this editor works').click()
    })
    await expect(page.getByRole('dialog', { name: 'Before you start' })).toBeVisible()
    await page.getByRole('button', { name: 'Got it' }).click()
    await settle()

    // A download cannot move the fingerprint: expect the event instead.
    await openMenu()
    const recipeDownload = page.waitForEvent('download')
    await row('Save recipe to file…').click()
    await recipeDownload
    await settle()

    // New image last: with edits present it asks first; cancelling must also
    // move the fingerprint (the confirm dialog appears, then goes).
    await openMenu()
    await press(page, readDoc, settle, 'New image', async () => {
      await row('New image').click()
    })
    await expect(
      page.getByRole('button', { name: /discard|replace|new image/i }).first(),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await settle()
  })

  test('the tab bar opens every panel', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    for (const tool of [
      'Crop',
      'Adjust',
      'Looks',
      'Retouch',
      'Background',
      'Text',
      'Draw',
      'Stickers',
      'Redact',
      'Frame',
      'Layers',
      'Passport',
      'Export',
    ] as const) {
      await press(page, readDoc, settle, `tab "${tool}"`, async () => {
        await openTool(tool)
      })
      await page.keyboard.press('Escape')
      await settle()
    }
  })

  test('Crop panel controls all respond', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    const panel = await openTool('Crop')

    for (const chip of ['1:1', '4:5', '3:2', '16:9', '9:16', '2:3', '5:7', '4:3', 'Free']) {
      await pressButton(page, readDoc, settle, panel, chip)
    }
    await pressButton(page, readDoc, settle, panel, '4:5')
    await pressButton(page, readDoc, settle, panel, 'Swap ratio sides')
    await pressButton(page, readDoc, settle, panel, '4 × 6 in 101.6 × 152.4 mm')
    await pressButton(page, readDoc, settle, panel, 'A4 210 × 297 mm')
    await pressButton(page, readDoc, settle, panel, 'Rotate left')
    await pressButton(page, readDoc, settle, panel, 'Rotate right')
    await pressButton(page, readDoc, settle, panel, 'Flip horizontally')
    await nudgeSlider(page, readDoc, settle, panel, 'Straighten')
    await pressButton(page, readDoc, settle, panel, 'Fill frame after straighten')
    await fillTextbox(page, readDoc, settle, panel, 'Custom aspect ratio', '7:5')
  })

  test('Adjust panel controls all respond', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    const panel = await openTool('Adjust')

    // The visible slider follows the selected adjustment.
    await nudgeSlider(page, readDoc, settle, panel, 'Exposure')
    await pressButton(page, readDoc, settle, panel, 'Reset Exposure')
    await pressButton(page, readDoc, settle, panel, 'Auto tone')
    await pressButton(page, readDoc, settle, panel, 'Revert this panel')

    for (const name of [
      'Brilliance 0',
      'Highlights 0',
      'Shadows 0',
      'Contrast 0',
      'Brightness 0',
      'Black Point 0',
      'Saturation 0',
      'Vibrance 0',
      'Warmth 0',
      'Tint 0',
      'Sharpness 0',
      'Definition 0',
      'Noise Reduction 0',
      'Vignette 0',
    ]) {
      await pressButton(page, readDoc, settle, panel, name)
    }
    await pressButton(page, readDoc, settle, panel, 'Exposure 0 EV')

    // Curves section: channel chips, then a keyboard nudge on a point.
    await pressButton(page, readDoc, settle, panel, 'Curves')
    for (const channel of ['Red', 'Green', 'Blue', 'RGB']) {
      await pressButton(page, readDoc, settle, panel, channel)
    }
    const point = panel.getByRole('button', { name: /curve point 2 of 2/ })
    await press(page, readDoc, settle, 'curve point nudge', async () => {
      await point.focus()
      await page.keyboard.press('ArrowDown')
    })
    // Each Adjust sub-section carries its own scoped revert (IMP-120).
    await pressButton(page, readDoc, settle, panel, 'Revert this panel')

    // Colour bands: band chips and a slider.
    await pressButton(page, readDoc, settle, panel, 'Colour bands')
    for (const band of ['Orange', 'Yellow', 'Green', 'Aqua', 'Blue', 'Purple', 'Magenta', 'Red']) {
      await pressButton(page, readDoc, settle, panel, band)
    }
    await nudgeSlider(page, readDoc, settle, panel, 'Hue 0°')
    await pressButton(page, readDoc, settle, panel, 'Reset Red')
    await nudgeSlider(page, readDoc, settle, panel, 'Saturation 0%')
    await pressButton(page, readDoc, settle, panel, 'Revert this panel')

    await pressButton(page, readDoc, settle, panel, 'Sliders')
    // The adjust section itself was reverted clean above and untouched
    // since (curves/HSL edits belong to their own sections), so its revert
    // is disabled here — asserted, not pressed.
    await expect(panel.getByRole('button', { name: 'Revert this panel' })).toBeDisabled()
  })

  test('Looks panel: every look chip applies', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    const panel = await openTool('Looks')
    for (const look of [
      'Portra',
      'Gold',
      'Ektar',
      'Velvia',
      'Superia',
      'Provia',
      'CineStill 800T',
      'Vista',
      'Polaroid',
      'Warm Cinema',
      'Cool Cinema',
      'Teal & Orange',
      'Moody',
      'Cyberpunk',
      'Noir',
      'Sepia',
      'Lomo',
      'Cross Process',
      'Bleach Bypass',
      'Vintage Fade',
      'Faded Matte',
      'Infrared',
      'Pastel',
      'Vivid',
      'None',
    ]) {
      await pressButton(page, readDoc, settle, panel, look)
    }
  })

  test('Retouch panel controls all respond', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    const panel = await openTool('Retouch')

    await nudgeSlider(page, readDoc, settle, panel, 'Smoothing 0%')
    await pressButton(page, readDoc, settle, panel, 'Red-eye')
    await pressButton(page, readDoc, settle, panel, 'Heal spot')
    await pressButton(page, readDoc, settle, panel, 'Place a heal spot at 50% across, 50% up')
    await nudgeSlider(page, readDoc, settle, panel, 'Size 4%')
    // The place button's name embeds the position, so it is pressed above at
    // the default 50/50 before these nudges rename it.
    await nudgeSlider(page, readDoc, settle, panel, 'Across 50%')
    await nudgeSlider(page, readDoc, settle, panel, 'Up 50%')
    await pressButton(page, readDoc, settle, panel, 'Add heal spot')
    await pressButton(page, readDoc, settle, panel, 'Reset retouch')
  })

  test('Background panel controls respond; removal stays unpressed', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    const panel = await openTool('Background')

    await pressButton(page, readDoc, settle, panel, 'Colour')
    await fillTextbox(page, readDoc, settle, panel, 'Colour', '#0000ff')
    await pressButton(page, readDoc, settle, panel, 'Gradient')
    await pressButton(page, readDoc, settle, panel, 'Image')
    await pressButton(page, readDoc, settle, panel, 'Transparent')
    await pressButton(page, readDoc, settle, panel, 'Best quality')
    await pressButton(page, readDoc, settle, panel, 'Fast')
    await pressButton(page, readDoc, settle, panel, 'Keep transparency (PNG)')

    // The one button this spec must not press — see INERT_OK.
    const remove = panel.getByRole('button', { name: 'Remove background' })
    await expect(remove).toBeEnabled()
    expect(INERT_OK['Remove background']).toBeTruthy()
  })

  test('Text panel and its layer editor controls respond', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    const panel = await openTool('Text')

    await pressButton(page, readDoc, settle, panel, 'Add text')
    await press(page, readDoc, settle, 'Font combobox', async () => {
      await panel.getByRole('combobox', { name: 'Font' }).selectOption({ label: 'Playfair' })
    })
    await nudgeSlider(page, readDoc, settle, panel, 'Size 8%')
    await fillTextbox(page, readDoc, settle, panel, 'Colour', '#ff0000')
    await pressButton(page, readDoc, settle, panel, 'Left')
    await pressButton(page, readDoc, settle, panel, 'Right')
    await pressButton(page, readDoc, settle, panel, 'B')
    await pressButton(page, readDoc, settle, panel, 'I')
    await pressButton(page, readDoc, settle, panel, 'Shadow')
    await nudgeSlider(page, readDoc, settle, panel, 'Tracking 0')
    await nudgeSlider(page, readDoc, settle, panel, 'Arc 0°')
    await nudgeSlider(page, readDoc, settle, panel, 'Stroke 0')
    await nudgeSlider(page, readDoc, settle, panel, 'X 50%')
    await nudgeSlider(page, readDoc, settle, panel, 'Scale 100%')
    await nudgeSlider(page, readDoc, settle, panel, 'Opacity 100%', 'PageDown')
    await pressButton(page, readDoc, settle, panel, 'Multiply')
    await pressButton(page, readDoc, settle, panel, 'Normal')
    await fillTextbox(page, readDoc, settle, panel, 'Text content', 'Sweep label')
    await pressButton(page, readDoc, settle, panel, 'Add watermark')
    await pressButton(page, readDoc, settle, panel, 'Delete layer')
  })

  test('Draw panel controls respond', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    const panel = await openTool('Draw')

    await pressButton(page, readDoc, settle, panel, 'New drawing layer')
    for (const brush of ['Marker', 'Highlighter', 'Neon', 'Eraser', 'Pen']) {
      await pressButton(page, readDoc, settle, panel, brush)
    }
    await fillTextbox(page, readDoc, settle, panel, 'Colour', '#00ff00')
    await nudgeSlider(page, readDoc, settle, panel, 'Size 2')
    await nudgeSlider(page, readDoc, settle, panel, 'Opacity 100%', 'PageDown')
    await pressButton(page, readDoc, settle, panel, 'Overlay')
    await pressButton(page, readDoc, settle, panel, 'Normal')
    await pressButton(page, readDoc, settle, panel, 'Delete layer')
  })

  test('Stickers panel: shapes land, upload asks for a file', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    const panel = await openTool('Stickers')

    // The two groups share the name "Arrow"; address each by its group.
    const glyphs = panel.getByRole('group', { name: 'Stickers' })
    for (const shape of ['Star', 'Heart', 'Bolt', 'Check', 'Arrow', 'Sparkle', 'Ring', 'Speech']) {
      await pressButton(page, readDoc, settle, glyphs, shape)
    }
    const shapes = panel.getByRole('group', { name: 'Shapes' })
    for (const shape of ['Rectangle', 'Ellipse', 'Line', 'Arrow']) {
      await pressButton(page, readDoc, settle, shapes, shape)
    }

    const chooser = page.waitForEvent('filechooser')
    await panel.getByRole('button', { name: /Upload a sticker/ }).click()
    await chooser
  })

  test('Redact panel controls respond', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    const panel = await openTool('Redact')

    await pressButton(page, readDoc, settle, panel, 'Add redaction')
    for (const mode of ['Blur', 'Solid', 'Emoji', 'Pixelate']) {
      await pressButton(page, readDoc, settle, panel, mode)
    }
    await nudgeSlider(page, readDoc, settle, panel, 'Amount 50')
    await nudgeSlider(page, readDoc, settle, panel, 'X 30%')
    await nudgeSlider(page, readDoc, settle, panel, 'Width 40%')
    await pressButton(page, readDoc, settle, panel, 'Delete layer')
  })

  test('Frame panel styles all apply', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    const panel = await openTool('Frame')
    for (const style of ['Inset', 'Polaroid', 'Film strip', 'Rounded', 'Shadow card', 'Solid']) {
      await pressButton(page, readDoc, settle, panel, style)
    }
  })

  test('Layers panel row controls respond', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })

    const textPanel = await openTool('Text')
    await pressButton(page, readDoc, settle, textPanel, 'Add text')

    const panel = await openTool('Layers')
    // Hiding renames the button to its opposite, so the pair is Hide then Show.
    await pressButton(page, readDoc, settle, panel, 'Hide Text · Edit this text layer')
    await pressButton(page, readDoc, settle, panel, 'Show Text · Edit this text layer')
    await pressButton(page, readDoc, settle, panel, 'Duplicate Text · Edit this text layer')
    // The duplicate ("Text copy") is selected on arrival and carries the
    // full row controls; the original row keeps only Hide/select/Move.
    // Order moves are sequenced so each press actually moves it: send to
    // back, nudge up, bring to front, nudge down.
    await pressButton(page, readDoc, settle, panel, 'Send Text · Edit this text copy layer to back')
    await pressButton(
      page,
      readDoc,
      settle,
      panel,
      'Bring Text · Edit this text copy layer to front',
    )
    await pressButton(page, readDoc, settle, panel, 'Move Text · Edit this text copy layer down')
    await pressButton(page, readDoc, settle, panel, 'Move Text · Edit this text copy layer up')
    await press(page, readDoc, settle, 'Rename layer', async () => {
      await panel.getByRole('button', { name: 'Rename Text · Edit this text copy layer' }).click()
    })
    await press(page, readDoc, settle, 'Rename commit', async () => {
      const input = panel.getByRole('textbox').first()
      await expect(input).toBeVisible()
      await input.fill('Sweep renamed')
      await page.keyboard.press('Enter')
    })
    await pressButton(page, readDoc, settle, panel, 'Delete Text · Sweep renamed layer')
  })

  test('Passport panel controls respond', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    const panel = await openTool('Passport')

    await pressButton(page, readDoc, settle, panel, 'UK passport 35 × 45 mm')
    await pressButton(page, readDoc, settle, panel, 'US visa 50.8 × 50.8 mm')
    await pressButton(page, readDoc, settle, panel, 'Generic ID photo 35 × 45 mm')
    await pressButton(page, readDoc, settle, panel, 'US passport 50.8 × 50.8 mm')
    await pressButton(page, readDoc, settle, panel, 'Plain white background')
    await pressButton(page, readDoc, settle, panel, 'Landscape')
    await pressButton(page, readDoc, settle, panel, 'Portrait')
    await fillTextbox(page, readDoc, settle, panel, 'Width in millimetres', '40')
    await fillTextbox(page, readDoc, settle, panel, 'Height in millimetres', '50')
    await pressButton(page, readDoc, settle, panel, 'Use this size')
    // With a custom size in force the Apply button becomes the way back to
    // the selected document's size (US passport, the last chip pressed).
    await pressButton(page, readDoc, settle, panel, 'Back to the US passport size')
    await pressButton(page, readDoc, settle, panel, 'Increase Copies')
    await pressButton(page, readDoc, settle, panel, 'Decrease Copies')
    await pressButton(page, readDoc, settle, panel, 'Auto-frame the head')
    await pressButton(page, readDoc, settle, panel, 'Re-measure')
    // The sheet is built and downloaded as a PDF: the download is the
    // observable effect, so it carries an explicit expectation instead of
    // the fingerprint press.
    const sheet = page.waitForEvent('download')
    await panel.getByRole('button', { name: 'Export sheet (PDF)' }).click()
    await sheet
  })

  test('Export sheet controls respond, downloads fire', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
    openTool,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    const panel = await openTool('Export')

    for (const format of ['PNG', 'WebP', 'PDF', 'JPEG']) {
      await pressButton(page, readDoc, settle, panel, format)
    }
    await nudgeSlider(page, readDoc, settle, panel, 'Quality 92%', 'PageDown')
    for (const mode of ['Width', 'Height', 'Long edge', 'Percent', 'No resize']) {
      await pressButton(page, readDoc, settle, panel, mode)
    }
    await pressButton(page, readDoc, settle, panel, 'Increase DPI')
    await pressButton(page, readDoc, settle, panel, 'Decrease DPI')
    await pressButton(page, readDoc, settle, panel, 'Keep the rotation tag')
    await pressButton(page, readDoc, settle, panel, 'Strip')
    await press(page, readDoc, settle, 'Leave transparent radio', async () => {
      await panel.getByRole('radio', { name: 'Leave transparent' }).click()
    })
    await press(page, readDoc, settle, 'Fill with a colour radio', async () => {
      await panel.getByRole('radio', { name: 'Fill with a colour' }).click()
    })
    await fillTextbox(page, readDoc, settle, panel, 'Colour behind transparent areas', '#00ff00')
    await press(page, readDoc, settle, 'Fit under a maximum size checkbox', async () => {
      await panel.getByRole('checkbox', { name: 'Fit under a maximum size' }).click()
    })
    await press(page, readDoc, settle, '640px zip width checkbox', async () => {
      await panel.getByRole('checkbox', { name: '640px' }).click()
    })
    await fillTextbox(page, readDoc, settle, panel, 'File name template', 'sweep-{name}')

    const download = page.waitForEvent('download')
    await panel.getByRole('button', { name: /^Download/ }).click()
    await download
    await settle()

    await pressButton(page, readDoc, settle, panel, 'Copy')

    const zip = page.waitForEvent('download')
    await panel.getByRole('button', { name: 'Multi-size zip' }).click()
    await zip
  })

  test('Close editor leaves the editor', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    settle,
  }) => {
    await loadFresh({ page, goto, clearStorage, loadSample, settle })
    await page.locator('header').getByRole('button', { name: 'Close editor' }).click()
    await settle()
    await expect(page.getByRole('navigation', { name: 'Editor tools' })).toHaveCount(0)
  })
})
