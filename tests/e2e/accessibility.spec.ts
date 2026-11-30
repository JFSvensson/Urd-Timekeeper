import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function expectNoWcagViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
  const violations = results.violations.map(({ id, impact, description, nodes }) => ({
    id,
    impact,
    description,
    nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
  }));

  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

test.describe('Urd Timekeeper accessibility smoke tests', () => {
  test('has no WCAG 2.1 A/AA violations in the main timer', async ({ page }) => {
    await page.goto('/');
    await expectNoWcagViolations(page);
  });

  test('has no WCAG 2.1 A/AA violations in dark mode', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expectNoWcagViolations(page);
  });

  test('has no WCAG 2.1 A/AA violations in overlay mode', async ({ page }) => {
    await page.goto('/overlay.html?work=1&break=1');
    await expectNoWcagViolations(page);
  });

  test('supports keyboard navigation and visible focus across controls and settings', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('#ambient-toggle')).toBeVisible();

    const tabbableControls = [
      '#start-stop',
      '#reset',
      '#work-duration',
      '#short-break-duration',
      '#long-break-duration',
      '#short-breaks-before-long',
      '#sound-enabled',
      '#volume-setting',
      '#save-settings',
      '#export-data',
      '#import-data',
      '#mute-toggle',
      '#volume-slider',
      '#ambient-toggle',
    ];

    for (const selector of tabbableControls) {
      const control = page.locator(selector);
      await page.keyboard.press('Tab');
      await expect(control).toBeFocused();

      const focusStyle = await control.evaluate((element) => {
        const style = window.getComputedStyle(element);
        return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
      });
      expect(focusStyle.outlineStyle, selector).not.toBe('none');
      expect(Number.parseFloat(focusStyle.outlineWidth), selector).toBeGreaterThanOrEqual(3);

      switch (selector) {
        case '#start-stop':
          await page.keyboard.press('Space');
          await expect(control).toHaveText('Paus');
          await page.keyboard.press('Enter');
          await expect(control).toHaveText('Start');
          break;
        case '#reset':
          await page.keyboard.press('Enter');
          break;
        case '#work-duration':
          await page.keyboard.press('Control+A');
          await page.keyboard.type('30');
          break;
        case '#short-break-duration':
          await page.keyboard.press('Control+A');
          await page.keyboard.type('6');
          break;
        case '#long-break-duration':
          await page.keyboard.press('Control+A');
          await page.keyboard.type('20');
          break;
        case '#short-breaks-before-long':
          await page.keyboard.press('Control+A');
          await page.keyboard.type('3');
          break;
        case '#sound-enabled':
          await page.keyboard.press('Space');
          await expect(control).not.toBeChecked();
          await page.keyboard.press('Space');
          await expect(control).toBeChecked();
          break;
        case '#volume-setting':
          await page.keyboard.press('ArrowRight');
          await expect(control).toHaveValue('51');
          break;
        case '#save-settings':
          await page.keyboard.press('Enter');
          break;
        case '#export-data': {
          const downloadPromise = page.waitForEvent('download');
          await page.keyboard.press('Enter');
          await downloadPromise;
          await expect(page.locator('#settings-status')).toHaveText('Data exporterades.');
          break;
        }
        case '#import-data': {
          const fileChooserPromise = page.waitForEvent('filechooser');
          await page.keyboard.press('Enter');
          const fileChooser = await fileChooserPromise;
          await fileChooser.setFiles({
            name: 'keyboard-backup.json',
            mimeType: 'application/json',
            buffer: Buffer.from(
              JSON.stringify({
                version: 1,
                exportedAt: '2026-09-30T12:00:00.000Z',
                settings: {
                  workDuration: 40,
                  shortBreakDuration: 8,
                  longBreakDuration: 18,
                  shortBreaksBeforeLong: 4,
                  soundEnabled: true,
                  volume: 0.8,
                },
                sessions: [],
              })
            ),
          });
          await expect(page.locator('#settings-status')).toHaveText('Data importerades.');
          break;
        }
        case '#mute-toggle': {
          await page.keyboard.press('Enter');
          await expect(control).toHaveAttribute('aria-pressed', 'true');
          break;
        }
      }
    }

    await expect(page.locator('#work-duration')).toHaveValue('40');
    await expect(page.locator('#settings-status')).toHaveAttribute('role', 'status');
    await expect(page.locator('#settings-status')).toHaveAttribute('aria-live', 'polite');

    await page.locator('h1').click();
    await page.keyboard.press('Space');
    await expect(page.locator('#start-stop')).toHaveText('Paus');
    await page.keyboard.press('Space');
    await expect(page.locator('#start-stop')).toHaveText('Start');
  });

  test('announces session changes through a polite live region', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');

    const sessionInfo = page.locator('#session-info');
    await expect(sessionInfo).toHaveText('Arbete · Pomodoros: 0');
    await expect(sessionInfo).toHaveAttribute('aria-live', 'polite');

    await page.locator('#work-duration').fill('1');
    await page.locator('#save-settings').click();
    await page.locator('#start-stop').click();
    await page.clock.runFor(61_000);

    await expect(sessionInfo).toHaveText('Kort paus · Pomodoros: 1');
    await expect(sessionInfo).toHaveAttribute('aria-live', 'polite');
  });
});
