import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import {
  baseUrl,
  cleanupFixtureUsers,
  createFixtureUser,
  login,
  runId,
} from './support';
import { prepareForQa } from './qa';

/**
 * Captures de référence `UI_SPEC.md` §29.2. La tolérance de 0,2 % absorbe les
 * différences d'anticrénelage entre exécutions sans masquer une régression de
 * mise en page. Les baselines sont versionnées dans
 * `tests/e2e/__screenshots__/visual`.
 */
const PUBLIC_SHOTS = [
  { name: 'accueil-390', path: '/', width: 390, height: 844 },
  { name: 'accueil-1440', path: '/', width: 1440, height: 900 },
  { name: 'galerie-820', path: '/modeles', width: 820, height: 1180 },
  { name: 'connexion-390', path: '/login', width: 390, height: 844 },
  { name: 'signaler-1440', path: '/signaler', width: 1440, height: 900 },
] as const;

const id = runId();
const ownerEmail = `e2e-visual-${id}@example.test`;

let owner: Awaited<ReturnType<typeof createFixtureUser>> | undefined;
let editorContext: BrowserContext | undefined;
let editorPage: Page | undefined;

test.beforeAll(async ({ browser }) => {
  owner = await createFixtureUser({
    email: ownerEmail,
    displayName: `E2E visual ${id}`,
  });

  editorContext = await browser.newContext({
    baseURL: baseUrl(),
    viewport: { width: 1440, height: 900 },
  });
  editorPage = await editorContext.newPage();
  await login(editorPage, owner.email, owner.password, '/editeur?format=meme-carre');
  await expect(editorPage.getByLabel('Zone de dessin')).toBeVisible();
  await expect(
    editorPage.locator('[data-testid="canvas-stage"]')
  ).toHaveAttribute('data-canvas-width', '1080');
});

test.afterAll(async () => {
  await editorContext?.close().catch(() => undefined);
  await cleanupFixtureUsers([owner]);
});

/**
 * Recharge l'éditeur et vérifie que Fabric s'est bien initialisé avant la
 * capture : une erreur de chargement transitoire ajouterait un bandeau et
 * décalerait toute la mise en page. Deux tentatives maximum.
 */
async function openHealthyEditor(page: Page): Promise<void> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await page.goto('/editeur?format=meme-carre');
    await expect(page.getByLabel('Zone de dessin')).toBeVisible();
    await expect(
      page.locator('[data-testid="canvas-stage"] canvas').first()
    ).toBeVisible();
    await expect(page.getByText(/affiché à/).first()).toBeVisible();
    if ((await page.locator('p[role="alert"]').count()) === 0) return;
  }
  throw new Error('Le canvas de l’éditeur ne s’initialise pas.');
}

test.describe('captures visuelles', () => {
  test.describe.configure({ mode: 'serial' });

  for (const shot of PUBLIC_SHOTS) {
    test(`capture ${shot.name}`, async ({ page }) => {
      await page.setViewportSize({ width: shot.width, height: shot.height });
      const response = await page.goto(shot.path);
      expect(response?.status(), shot.path).toBe(200);
      await expect(page.locator('h1').first()).toBeVisible();
      await prepareForQa(page);
      await expect(page).toHaveScreenshot(`visual-${shot.name}.png`, {
        fullPage: false,
      });
    });
  }

  test('capture editeur-1440', async () => {
    if (!editorPage) throw new Error('Éditeur non ouvert.');
    await editorPage.setViewportSize({ width: 1440, height: 900 });
    await openHealthyEditor(editorPage);
    await prepareForQa(editorPage);
    await expect(editorPage).toHaveScreenshot('visual-editeur-1440.png', {
      fullPage: false,
    });
  });

  test('capture editeur-390', async () => {
    if (!editorPage) throw new Error('Éditeur non ouvert.');
    await editorPage.setViewportSize({ width: 390, height: 844 });
    await openHealthyEditor(editorPage);
    await expect(
      editorPage.getByRole('button', { name: 'Modèles' })
    ).toBeVisible();
    await expect(
      editorPage.getByRole('button', { name: 'Télécharger' })
    ).toBeVisible();
    await prepareForQa(editorPage);
    await expect(editorPage).toHaveScreenshot('visual-editeur-390.png', {
      fullPage: false,
    });
  });
});
