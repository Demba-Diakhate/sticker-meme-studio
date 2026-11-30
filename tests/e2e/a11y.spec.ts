import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  baseUrl,
  cleanupFixtureUsers,
  createFixtureUser,
  login,
  runId,
  serviceClient,
} from './support';
import { expectNoSeriousA11yViolations, prepareForQa } from './qa';

const id = runId();
const ownerEmail = `e2e-a11y-${id}@example.test`;
const templateSlug = `modele-a11y-${id}`;
const templateTitle = `Modèle accessibilité ${id}`;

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

let service: SupabaseClient;
let owner: Awaited<ReturnType<typeof createFixtureUser>> | undefined;
let templateId: string | undefined;
let editorContext: BrowserContext | undefined;
let editorPage: Page | undefined;

test.beforeAll(async ({ browser }) => {
  service = serviceClient();
  owner = await createFixtureUser({
    email: ownerEmail,
    displayName: `E2E a11y ${id}`,
  });

  const { data: categories, error: categoryError } = await service
    .from('categories')
    .select('id, type')
    .eq('is_active', true);
  const category =
    (categories ?? []).find((entry) => entry.type === 'meme') ?? (categories ?? [])[0];
  if (categoryError || !category) {
    throw new Error('Aucune catégorie active pour le modèle E2E.');
  }

  const { data, error } = await service
    .from('templates')
    .insert({
      title: templateTitle,
      slug: templateSlug,
      description: 'Modèle de test pour la vérification accessibilité.',
      type: 'meme',
      category_id: category.id,
      status: 'active',
    })
    .select('id')
    .single();
  if (error || !data) {
    throw new Error(`Création du modèle E2E impossible : ${error?.message ?? 'aucune ligne'}`);
  }
  templateId = data.id as string;

  editorContext = await browser.newContext({ baseURL: baseUrl() });
  editorPage = await editorContext.newPage();
  await login(editorPage, owner.email, owner.password, '/editor/meme');
  await expect(editorPage.getByRole('heading', { name: 'Meme Maker' })).toBeVisible();
  await expect(editorPage.getByLabel('Zone de dessin')).toBeVisible();
});

test.afterAll(async () => {
  await editorContext?.close().catch(() => undefined);
  if (templateId) {
    await service.from('templates').delete().eq('id', templateId);
  }
  await cleanupFixtureUsers([owner]);
});

for (const path of PUBLIC_PATHS) {
  test(`a11y — page publique ${path}`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator('h1').first(), path).toBeVisible();
    await prepareForQa(page);
    await expectNoSeriousA11yViolations(page, path);
  });
}

test('a11y — détail de modèle', async ({ page }) => {
  const response = await page.goto(`/modeles/${templateSlug}`);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: templateTitle })).toBeVisible();
  await prepareForQa(page);
  await expectNoSeriousA11yViolations(page, '/modeles/[slug]');
});

test.describe('a11y — éditeur (connecté)', () => {
  test.describe.configure({ mode: 'serial' });

  test('éditeur vide', async () => {
    if (!editorPage) throw new Error('Éditeur non ouvert.');
    await expect(editorPage.getByText('0 / 80 éléments')).toBeVisible();
    await prepareForQa(editorPage);
    await expectNoSeriousA11yViolations(editorPage, '/editor/meme vide');
  });

  test('texte sélectionné et barre contextuelle', async () => {
    if (!editorPage) throw new Error('Éditeur non ouvert.');

    await editorPage.getByRole('button', { name: 'Texte et emojis' }).click();
    await expect(editorPage.getByLabel('Nouveau texte')).toBeVisible();
    await editorPage.getByLabel('Nouveau texte').fill('Accessibilité');
    await editorPage.getByRole('button', { name: 'Ajouter le texte' }).click();
    await expect(editorPage.getByText('1 / 80 éléments')).toBeVisible();
    // `addText` sélectionne l'objet : la barre contextuelle est rendue.
    await expect(editorPage.getByRole('button', { name: 'Gras' })).toBeVisible();

    await prepareForQa(editorPage);
    await expectNoSeriousA11yViolations(editorPage, '/editor/meme texte sélectionné');
  });

  test('panneau et feuille de téléchargement', async () => {
    if (!editorPage) throw new Error('Éditeur non ouvert.');

    await editorPage.getByRole('button', { name: 'Bibliothèque' }).click();
    await expect(
      editorPage.getByRole('complementary', { name: 'Panneau de création' })
    ).toBeVisible();
    await prepareForQa(editorPage);
    await expectNoSeriousA11yViolations(editorPage, '/editor/meme panneau ouvert');

    await editorPage.getByRole('button', { name: 'Télécharger' }).first().click();
    await expect(editorPage.getByRole('dialog').first()).toBeVisible();
    await prepareForQa(editorPage);
    await expectNoSeriousA11yViolations(editorPage, '/editor/meme téléchargement');
    await editorPage.keyboard.press('Escape');
  });
});
