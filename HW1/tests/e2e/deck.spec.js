import { expect, test } from '@playwright/test';

const first = 'Coffee at 7 a.m.';
const second = 'Sharing an umbrella';
const third = 'A playlist just for you';

const heading = (page, name) => page.getByRole('heading', { name, exact: true });
const score = page => page.getByTestId('score');
const undo = page => page.getByRole('button', { name: 'Undo' });

test('keyboard and mouse share FIFO, multi-undo and state across reload', async ({ page }) => {
  await page.goto('/');
  await expect(heading(page, first)).toBeVisible();
  await expect(score(page)).toHaveText('0');
  await page.keyboard.down('ArrowRight');
  await expect(heading(page, second)).toBeVisible();
  await page.keyboard.down('ArrowRight');
  await page.keyboard.up('ArrowRight');
  await expect(heading(page, second)).toBeVisible();
  await expect(score(page)).toHaveText('2');

  const { x, y, width } = await page.getByRole('article').boundingBox();
  await page.mouse.move(x + width / 2, y + 80);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 - 100, y + 83, { steps: 6 });
  await page.mouse.up();
  await expect(heading(page, third)).toBeVisible();
  await expect(score(page)).toHaveText('1');

  await page.reload();
  await expect(heading(page, third)).toBeVisible();
  await expect(score(page)).toHaveText('1');
  await page.keyboard.press('z');
  await expect(heading(page, second)).toBeVisible();
  await expect(score(page)).toHaveText('2');
  await undo(page).click();
  await expect(heading(page, first)).toBeVisible();
  await expect(score(page)).toHaveText('0');
  await expect(undo(page)).toBeDisabled();
});

test('empty deck can reset and a lost network response allows resync', async ({ page }) => {
  await page.goto('/');
  await expect(heading(page, first)).toBeVisible();
  const route = '**/api/sessions/*/actions';
  await page.route(route, request => request.abort());
  await page.getByRole('button', { name: 'Like' }).click();
  await expect(page.getByRole('alert')).toContainText('Could not connect');
  await expect(heading(page, first)).toBeVisible();
  await page.unroute(route);
  await page.getByRole('button', { name: 'Reload deck' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);

  for (let turn = 1; turn <= 6; turn += 1) {
    await page.getByRole('button', { name: 'Pass' }).click();
    await expect(score(page)).toHaveText(String(-turn));
  }
  await expect(heading(page, 'You reached the end')).toBeVisible();
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(heading(page, first)).toBeVisible();
  await expect(score(page)).toHaveText('0');
});

test('a stale tab reloads the saved snapshot without dropping another card', async ({ page, context }) => {
  await page.goto('/');
  await expect(heading(page, first)).toBeVisible();
  const other = await context.newPage();
  await other.goto('/');
  await expect(heading(other, first)).toBeVisible();
  const like = other.getByRole('button', { name: 'Like' });
  await like.click();
  await expect(heading(other, second)).toBeVisible();
  await expect(like).toBeFocused();

  await page.getByRole('button', { name: 'Pass' }).click();
  await expect(page.getByRole('alert')).toContainText('This session changed');
  await page.getByRole('button', { name: 'Reload deck' }).click();
  await expect(heading(page, second)).toBeVisible();
  await expect(score(page)).toHaveText('2');
});

test.describe('touch at 375px', () => {
  test.use({ viewport: { width: 375, height: 730 }, isMobile: true, hasTouch: true });

  test('vertical and canceled gestures preserve the card, horizontal swipe consumes it', async ({ page, context }) => {
    await page.goto('/');
    await expect(heading(page, first)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);

    const cdp = await context.newCDPSession(page);
    async function touch(dx, dy, cancel = false) {
      await page.getByRole('article').scrollIntoViewIfNeeded();
      const { x, y, width } = await page.getByRole('article').boundingBox();
      const start = { x: Math.round(x + width / 2), y: Math.round(y + 95) };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
      for (let step = 1; step <= 5; step += 1) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: start.x + dx * step / 5, y: start.y + dy * step / 5 }],
        });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: cancel ? 'touchCancel' : 'touchEnd', touchPoints: [] });
    }

    await touch(80, -110);
    await expect(heading(page, first)).toBeVisible();
    await touch(90, 0, true);
    await expect(heading(page, first)).toBeVisible();
    await expect(score(page)).toHaveText('0');
    await touch(90, 0);
    await expect(heading(page, second)).toBeVisible();
    await expect(score(page)).toHaveText('2');
  });
});

test('English deck buttons expose names before and after completion', async ({ page }) => {
  await page.goto('/');
  await expect(heading(page, first)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('button')).toHaveCount(3);
  await expect(page.getByRole('button').nth(0)).toHaveAccessibleName('Pass');
  await expect(page.getByRole('button').nth(1)).toHaveAccessibleName('Undo');
  await expect(page.getByRole('button').nth(2)).toHaveAccessibleName('Like');

  for (let turn = 1; turn <= 6; turn += 1) {
    await page.getByRole('button', { name: 'Like', exact: true }).click();
    await expect(score(page)).toHaveText(String(turn * 2));
  }

  await expect(page.getByRole('button', { name: 'Play again' })).toHaveAccessibleName('Play again');
});
