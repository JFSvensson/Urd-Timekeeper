import { expect, test } from '@playwright/test';

test.describe('Urd Timekeeper browser smoke tests', () => {
  test('starts, pauses, resets, and persists settings', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('h1')).toHaveText('Urd Timekeeper');
    const startStopButton = page.locator('#start-stop');
    await expect(startStopButton).toHaveText('Start');

    await startStopButton.click();
    await expect(startStopButton).toHaveText('Paus');

    await page.locator('#reset').click();
    await expect(startStopButton).toHaveText('Start');

    await page.locator('#work-duration').fill('30');
    await page.locator('#save-settings').click();
    await page.reload();
    await expect(page.locator('#work-duration')).toHaveValue('30');
  });

  test('exports and imports a JSON backup', async ({ page }) => {
    await page.goto('/');

    const downloadPromise = page.waitForEvent('download');
    await page.locator('#export-data').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^urd-timekeeper-backup-\d{4}-\d{2}-\d{2}\.json$/);

    const backup = {
      version: 1,
      exportedAt: '2026-09-30T12:00:00.000Z',
      settings: {
        workDuration: 45,
        shortBreakDuration: 10,
        longBreakDuration: 20,
        shortBreaksBeforeLong: 3,
        soundEnabled: true,
        volume: 0.8,
      },
      sessions: [],
    };

    await page.locator('#import-data-file').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(backup)),
    });

    await expect(page.locator('#settings-status')).toHaveText('Data importerades.');
    await expect(page.locator('#work-duration')).toHaveValue('45');
  });

  test('plays a YouTube video and preserves its playlist link', async ({ page }) => {
    await page.route('https://www.youtube-nocookie.com/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<html></html>' })
    );
    await page.goto('/');

    await page
      .locator('#youtube-url')
      .fill(
        'https://www.youtube.com/watch?v=lMmLHchT4Ho&list=PLPGyKm3-2NErtwZHHgykIyOzKMyhlAo-2&index=2'
      );
    await page.locator('#youtube-form button[type="submit"]').click();

    const player = page.locator('#youtube-player');
    await expect(player).toBeVisible();
    const embedUrl = new URL((await player.getAttribute('src')) ?? '');
    expect(embedUrl.hostname).toBe('www.youtube-nocookie.com');
    expect(embedUrl.pathname).toBe('/embed/lMmLHchT4Ho');
    expect(embedUrl.searchParams.get('listType')).toBe('playlist');
    expect(embedUrl.searchParams.get('list')).toBe('PLPGyKm3-2NErtwZHHgykIyOzKMyhlAo-2');
    await expect(page.locator('#youtube-open-link')).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=lMmLHchT4Ho&list=PLPGyKm3-2NErtwZHHgykIyOzKMyhlAo-2&index=2'
    );
  });

  test('plays a built-in Harry Potter clip from its category and retains the playlist', async ({
    page,
  }) => {
    await page.route('https://www.youtube-nocookie.com/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<html></html>' })
    );
    await page.goto('/');

    const category = page
      .locator('#youtube-library-list details')
      .filter({ hasText: 'Harry Potter (4)' });
    await expect(category).toHaveCount(1);
    await category.locator('summary').click();
    await category.getByRole('button', { name: /Spela harry potter lofi/i }).click();

    const player = page.locator('#youtube-player');
    await expect(player).toHaveAttribute('src', /embed\/cuDzX5jIcAE/);
    expect(new URL((await player.getAttribute('src')) ?? '').searchParams.get('list')).toBe(
      'PLPGyKm3-2NErtwZHHgykIyOzKMyhlAo-2'
    );
  });

  test('saves clips to multiple categories and plays one from the library', async ({ page }) => {
    await page.route('https://www.youtube-nocookie.com/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<html></html>' })
    );
    await page.goto('/');

    await page.locator('#youtube-category-form input').fill('Studiero');
    await page.locator('#youtube-category-form button[type="submit"]').click();
    await page.getByRole('checkbox', { name: 'Fokus', exact: true }).check();
    await page.getByRole('checkbox', { name: 'Harry Potter', exact: true }).check();
    await page.getByRole('checkbox', { name: 'Studiero', exact: true }).check();
    await page.locator('#youtube-url').fill('https://youtu.be/abcdefghijk');
    await page.locator('#youtube-title').fill('Fokusklipp');
    await page.locator('#save-youtube-clip').click();

    await expect(page.locator('#youtube-status')).toHaveText('Klippet sparades i biblioteket.');
    await page.reload();
    await expect(
      page.locator('#youtube-library-list details').filter({ hasText: 'Fokusklipp' })
    ).toHaveCount(3);
    const focusCategory = page
      .locator('#youtube-library-list details')
      .filter({ hasText: 'Fokusklipp' })
      .first();
    await focusCategory.locator('summary').click();
    await focusCategory.getByRole('button', { name: 'Spela Fokusklipp' }).click();

    const player = page.locator('#youtube-player');
    await expect(player).toBeVisible();
    await expect(player).toHaveAttribute('src', /embed\/abcdefghijk/);
  });

  test('renders overlay mode with query parameter settings', async ({ page }) => {
    await page.goto('/overlay.html?work=1&break=1');

    await expect(page.locator('#timer-container')).toHaveClass(/overlay-mode/);
    await expect(page.locator('#time-display')).toBeHidden();
    await expect(page.locator('.progress-ring__circle')).toBeVisible();
  });

  test('loads the app shell after going offline', async ({ page, context }) => {
    await page.goto('/');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();

    await context.setOffline(true);
    await page.reload();

    await expect(page.locator('h1')).toHaveText('Urd Timekeeper');
  });
});
