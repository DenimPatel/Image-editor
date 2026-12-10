import { expect, test } from './fixtures'
import { ONBOARDING_KEY } from '../src/components/editor/onboardingKeys'

/**
 * First run versus returning with a stored session (IMP-033).
 *
 * The two first impressions are chosen by persisted state, and an inverted
 * condition would meet a returning user with a tour they already answered
 * (or a first-timer with somebody else's resume card). Both states are
 * asserted here by accessible name, in the same browser context family:
 *
 * - Clean: the orientation auto-opens over the import affordances, no
 *   resume offer exists; dismissing it persists across reload, and the
 *   trigger reopens it on demand.
 * - Seeded: a stored session brings the resume card first and the
 *   orientation stays closed behind its trigger (IMP-122's order).
 *
 * The clean state uses the fixtures' own opt-out
 * (`sessionStorage['e2e-first-run'] = 'off'`), which suppresses the
 * seen-marker the `goto` fixture plants for every other journey — so
 * every other spec's setup is a returning visitor by construction, and
 * none of them can pass on stale local state (criterion 4).
 */

const tour = (page: import('@playwright/test').Page) =>
  page.getByRole('dialog', { name: 'Before you start' })

test.describe('first run versus returning', () => {
  test('clean context: the tour auto-opens, dismissal persists, the trigger reopens it', async ({
    page,
    goto,
  }) => {
    await page.addInitScript(() => sessionStorage.setItem('e2e-first-run', 'off'))
    await goto('/editor')

    await expect(tour(page)).toBeVisible()
    await expect(page.getByText('Continue editing?')).toHaveCount(0)
    // The import affordances are underneath, not replaced.
    await expect(page.getByRole('button', { name: /Sample 1/ })).toBeVisible()

    await page.getByRole('button', { name: 'Got it' }).click()
    await expect(tour(page)).toHaveCount(0)

    // Dismissal is persisted: a reload does not re-open it…
    await page.reload()
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
    await expect(tour(page)).toHaveCount(0)

    // …but the trigger remains, and reopens it on demand.
    const trigger = page.getByRole('button', { name: 'How this editor works' })
    await expect(trigger).toBeVisible()
    await trigger.click()
    await expect(tour(page)).toBeVisible()
  })

  test('seeded context: the resume card comes first and no tour is open', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    persistedDoc,
    settle,
  }) => {
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()
    await expect.poll(async () => (await persistedDoc()).source?.assetId).toBeTruthy()

    // Make the tour genuinely unanswered, so its absence below is the
    // deferral's doing and not the seen-marker's: without IMP-122's order
    // decision this reload auto-opens the tour over the resume card.
    await page.evaluate((key: string) => {
      sessionStorage.setItem('e2e-first-run', 'off')
      localStorage.removeItem(key)
    }, ONBOARDING_KEY)
    await page.reload()
    await expect(page.getByText('Continue editing?')).toBeVisible()
    await expect(tour(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'How this editor works' })).toBeVisible()
  })
})
