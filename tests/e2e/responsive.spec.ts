import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow } from './support';
import { MANDATORY_VIEWPORTS, findSmallTouchTargets, prepareForQa } from './qa';

const PUBLIC_PATHS = [
  '/',
  '/modeles',
  '/memes',
  '/stickers',
  '/explore',
  '/login',
  '/register',
  '/signaler',
] as const;

const isWebKitPrefetchNoise = (message: string): boolean =>
  message.includes('due to access control checks');

for (const viewport of MANDATORY_VIEWPORTS) {
  test(`responsive ${viewport.name} — pages publiques`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => {
      if (!isWebKitPrefetchNoise(error.message)) pageErrors.push(error.message);
    });

    for (const path of PUBLIC_PATHS) {
      const response = await page.goto(path);
      expect(response?.status(), `${path} @ ${viewport.name}`).toBe(200);
      await expect(page.locator('h1').first(), `${path} @ ${viewport.name}`).toBeVisible();
      await expectNoHorizontalOverflow(page);

      if (viewport.mobile) {
        const smallTargets = await findSmallTouchTargets(page);
        expect(
          smallTargets,
          `${path} @ ${viewport.name} : cibles tactiles < 44 px`
        ).toEqual([]);
      }
    }

    expect(pageErrors, viewport.name).toEqual([]);
  });
}

test('responsive — le zoom navigateur à 200 % reste utilisable', async ({ page }) => {
  // 1280 px CSS équivaut à 640 px utiles à 200 % : la mise en page mobile doit
  // rester utilisable, sans défilement horizontal.
  await page.setViewportSize({ width: 640, height: 800 });
  await page.goto('/');
  await expect(page.locator('h1').first()).toBeVisible();
  await prepareForQa(page);
  await expectNoHorizontalOverflow(page);
  const smallTargets = await findSmallTouchTargets(page);
  expect(smallTargets).toEqual([]);
});
