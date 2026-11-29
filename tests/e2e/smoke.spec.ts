import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow } from './support';

const viewports = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablette', width: 820, height: 1180 },
  { name: 'desktop', width: 1440, height: 900 },
] as const;

const publicPaths = ['/', '/memes', '/stickers', '/explore', '/login', '/register'];

// WebKit signale les prefetch RSC redirigés vers /login comme des erreurs
// « due to access control checks » sur l’environnement hébergé. Ce sont des
// événements réseau de navigation, pas des exceptions applicatives.
const isWebKitPrefetchNoise = (message: string): boolean =>
  message.includes('due to access control checks');

for (const viewport of viewports) {
  test(`responsive ${viewport.name} sur pages publiques et d’authentification`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => {
      if (!isWebKitPrefetchNoise(error.message)) pageErrors.push(error.message);
    });

    for (const path of publicPaths) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page.locator('h1').first(), path).toBeVisible();
      await expectNoHorizontalOverflow(page);
    }

    await page.goto('/editor/meme');
    await expect(page).toHaveURL(/\/login/);
    await expectNoHorizontalOverflow(page);

    expect(pageErrors).toEqual([]);
  });
}

test('accessibilité de base : titres, libellés et alternatives image', async ({ page }) => {
  for (const path of publicPaths) {
    await page.goto(path);
    expect(await page.locator('h1').count(), path).toBe(1);

    const unnamedButtons = await page.locator('button').evaluateAll((buttons) =>
      buttons.filter(
        (button) =>
          !button.getAttribute('aria-label') && !(button.textContent ?? '').trim()
      ).length
    );
    expect(unnamedButtons, path).toBe(0);

    // `input.labels` s'est révélé instable sur Firefox après plusieurs suites :
    // on vérifie l'association explicite label[for]/id, le label englobant ou
    // aria-label, qui sont les mécanismes réellement utilisés par les formulaires.
    const unlabeledInputs = await page
      .locator('input:not([type="hidden"])')
      .evaluateAll((inputs) => {
        const labels = Array.from(document.querySelectorAll('label'));
        return inputs.filter((input) => {
          const id = input.getAttribute('id');
          const hasForLabel = Boolean(id && labels.some((label) => label.htmlFor === id));
          const hasWrappingLabel = Boolean(input.closest('label'));
          return !hasForLabel && !hasWrappingLabel && !input.getAttribute('aria-label');
        }).length;
      });
    expect(unlabeledInputs, path).toBe(0);

    const imagesWithoutAlt = await page.locator('img').evaluateAll(
      (images) => images.filter((image) => image.getAttribute('alt') === null).length
    );
    expect(imagesWithoutAlt, path).toBe(0);
  }
});

test('SEO de base : robots et sitemap accessibles', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(robots.headers()['content-type']).toMatch(/text\/plain/);
  expect(await robots.text()).toContain('/sitemap.xml');

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  expect(xml).toContain('<urlset');
  expect(xml).toContain('/memes');
  expect(xml).toContain('/stickers');
});
