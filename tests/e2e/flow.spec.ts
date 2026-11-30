import { randomUUID } from 'node:crypto';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  E2E_PASSWORD,
  baseUrl,
  cleanupFixtureUsers,
  createFixtureUser,
  findUserIdByDisplayName,
  login,
  openAuthenticatedPage,
  pngDimensions,
  readDownloadBytes,
  runId,
  serviceClient,
} from './support';

test.describe.configure({ mode: 'serial' });

type StorageState = Awaited<ReturnType<BrowserContext['storageState']>>;

const id = runId();
const displayName = `E2E ${id}`;
const ownerEmail = `e2e-owner-${id}@example.test`;
const reporterEmail = `e2e-reporter-${id}@example.test`;
const adminEmail = `e2e-admin-${id}@example.test`;

let service: SupabaseClient;
let owner: { id: string; email: string; password: string; displayName: string; role: 'user' } | undefined;
let reporter: Awaited<ReturnType<typeof createFixtureUser>>;
let admin: Awaited<ReturnType<typeof createFixtureUser>>;
let ownerStorageState: StorageState;

let editorContext: BrowserContext | undefined;
let editorPage: Page | undefined;
let projectId: string | undefined;
let projectTitle: string | undefined;
let creationId: string | undefined;
let creationTitle: string | undefined;
let sharePath: string | undefined;

let reporterContext: BrowserContext | undefined;
let reporterPage: Page | undefined;

test.beforeAll(async () => {
  service = serviceClient();
  reporter = await createFixtureUser({ email: reporterEmail, displayName: `E2E reporter ${id}` });
  admin = await createFixtureUser({
    email: adminEmail,
    displayName: `E2E admin ${id}`,
    role: 'admin',
  });
});

test.afterAll(async () => {
  await editorContext?.close().catch(() => undefined);
  await reporterContext?.close().catch(() => undefined);
  await cleanupFixtureUsers([owner, reporter, admin]);
});

test('1 — inscription puis connexion', async ({ browser }) => {
  const context = await browser.newContext({ baseURL: baseUrl() });
  const page = await context.newPage();

  try {
    await page.goto('/register');
    await page.getByLabel('Nom affiché').fill(displayName);
    await page.getByLabel('Adresse email').fill(ownerEmail);
    await page.getByLabel('Mot de passe').fill(E2E_PASSWORD);
    await page.getByRole('button', { name: 'Créer mon compte' }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible();

    owner = {
      id: await findUserIdByDisplayName(displayName),
      email: ownerEmail,
      password: E2E_PASSWORD,
      displayName,
      role: 'user',
    };

    await page.getByRole('button', { name: 'Déconnexion' }).click();
    await expect(page).toHaveURL(`${baseUrl()}/`);

    await login(page, ownerEmail, E2E_PASSWORD);
    await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible();
    ownerStorageState = await page.context().storageState();
  } finally {
    await context.close();
  }
});

test('2 — accès au Meme Maker', async ({ browser }) => {
  const opened = await openAuthenticatedPage(browser, ownerStorageState, '/editor/meme');
  editorContext = opened.context;
  editorPage = opened.page;

  await expect(editorPage.getByRole('heading', { name: 'Meme Maker' })).toBeVisible();
  await expect(editorPage.getByLabel('Zone de dessin')).toBeVisible();
  await expect(editorPage.getByText(/1080 × 1080 px —/)).toBeVisible();

  const stageMetrics = () =>
    editorPage!.evaluate(() => {
      const stage = document.querySelector<HTMLElement>('[data-testid="canvas-stage"]');
      const canvas = document.querySelector<HTMLCanvasElement>('canvas.lower-canvas');
      if (!stage || !canvas) return null;
      const stageRect = stage.getBoundingClientRect();
      const canvasRect = canvas.getBoundingClientRect();
      return {
        overflow: stage.scrollWidth - stage.clientWidth,
        overflowY: stage.scrollHeight - stage.clientHeight,
        pageOverflowY: document.documentElement.scrollHeight - window.innerHeight,
        canvasWidth: Math.round(canvasRect.width),
        canvasHeight: Math.round(canvasRect.height),
        canvasRight: canvasRect.right,
        canvasBottom: canvasRect.bottom,
        stageRight: stageRect.right,
        stageBottom: stageRect.bottom,
        width: stage.clientWidth,
      };
    });

  const chromeMetrics = () =>
    editorPage!.evaluate(() => {
      const toolbar = document.querySelector<HTMLElement>(
        'section[aria-label="Espace de travail"] > div:first-child > div'
      );
      return {
        toolbarOverflow: toolbar ? toolbar.scrollWidth - toolbar.clientWidth : Number.POSITIVE_INFINITY,
        pageOverflowX: document.documentElement.scrollWidth - window.innerWidth,
      };
    });

  await expect
    .poll(async () => (await stageMetrics())?.overflow ?? Number.POSITIVE_INFINITY)
    .toBeLessThanOrEqual(1);
  const initialMetrics = await stageMetrics();
  expect(initialMetrics).not.toBeNull();
  expect(initialMetrics!.overflowY).toBeLessThanOrEqual(1);
  expect(initialMetrics!.canvasRight).toBeLessThanOrEqual(initialMetrics!.stageRight + 1);
  expect(initialMetrics!.canvasBottom).toBeLessThanOrEqual(initialMetrics!.stageBottom + 1);

  await editorPage.getByRole('button', { name: 'Bibliothèque' }).click();
  await expect(
    editorPage.getByRole('complementary', { name: 'Panneau de création' })
  ).toBeVisible();
  await expect
    .poll(async () => (await stageMetrics())?.width ?? Number.POSITIVE_INFINITY)
    .toBeLessThan(initialMetrics!.width);

  await editorPage.getByRole('button', { name: 'Bibliothèque' }).click();
  await expect(
    editorPage.getByRole('complementary', { name: 'Panneau de création' })
  ).toBeHidden();
  await expect
    .poll(async () => (await stageMetrics())?.width ?? 0)
    .toBeGreaterThanOrEqual(initialMetrics!.width);
  await expect
    .poll(async () => (await stageMetrics())?.overflow ?? Number.POSITIVE_INFINITY)
    .toBeLessThanOrEqual(1);

  await editorPage.getByRole('button', { name: 'Propriétés' }).click();
  await expect(editorPage.getByRole('complementary', { name: 'Inspecteur' })).toBeVisible();
  await expect
    .poll(async () => (await stageMetrics())?.width ?? Number.POSITIVE_INFINITY)
    .toBeLessThan(initialMetrics!.width);

  await editorPage.getByRole('button', { name: 'Propriétés' }).click();
  await expect(editorPage.getByRole('complementary', { name: 'Inspecteur' })).toBeHidden();
  await expect
    .poll(async () => (await stageMetrics())?.width ?? 0)
    .toBeGreaterThanOrEqual(initialMetrics!.width);

  for (const viewport of [
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
    { width: 360, height: 640 },
  ]) {
    await editorPage.setViewportSize(viewport);
    await expect
      .poll(async () => (await stageMetrics())?.overflow ?? Number.POSITIVE_INFINITY)
      .toBeLessThanOrEqual(1);
    await expect
      .poll(async () => (await stageMetrics())?.overflowY ?? Number.POSITIVE_INFINITY)
      .toBeLessThanOrEqual(1);
    await expect
      .poll(async () => (await stageMetrics())?.pageOverflowY ?? Number.POSITIVE_INFINITY)
      .toBeLessThanOrEqual(1);
    await expect
      .poll(async () => (await chromeMetrics())?.pageOverflowX ?? Number.POSITIVE_INFINITY)
      .toBeLessThanOrEqual(1);
    const responsiveMetrics = await stageMetrics();
    expect(responsiveMetrics!.canvasRight).toBeLessThanOrEqual(responsiveMetrics!.stageRight + 1);
    expect(responsiveMetrics!.canvasBottom).toBeLessThanOrEqual(responsiveMetrics!.stageBottom + 1);

    if (viewport.width <= 390) {
      // Sur téléphone, la page reste libre autour du dessin : pas de canvas pleine largeur.
      await expect
        .poll(async () => (await stageMetrics())?.canvasWidth ?? Number.POSITIVE_INFINITY)
        .toBeLessThanOrEqual(280);
      await expect
        .poll(async () => (await stageMetrics())?.canvasHeight ?? Number.POSITIVE_INFINITY)
        .toBeLessThanOrEqual(280);
      await expect
        .poll(async () => (await chromeMetrics())?.toolbarOverflow ?? Number.POSITIVE_INFINITY)
        .toBeLessThanOrEqual(1);
      await expect(
        editorPage.getByRole('button', { name: 'Ajuster à l’écran' })
      ).toBeInViewport();
      for (const name of ['Enregistrer', 'Exporter', 'Publier']) {
        await expect(editorPage.getByRole('button', { name })).toBeInViewport();
      }
    }
  }

  await editorPage.setViewportSize({ width: 1440, height: 900 });
  await expect
    .poll(async () => (await stageMetrics())?.width ?? 0)
    .toBeGreaterThanOrEqual(initialMetrics!.width);
  await expect
    .poll(async () => (await stageMetrics())?.canvasWidth ?? 0)
    .toBeGreaterThan(400);
});

test('3 — création d’un meme', async () => {
  if (!editorPage) throw new Error('Éditeur non ouvert.');

  await editorPage.getByRole('button', { name: /Portrait/ }).click();
  await expect(editorPage.getByText(/1080 × 1350 px —/)).toBeVisible();

  await editorPage.getByRole('button', { name: 'Texte et emojis' }).click();
  await expect(editorPage.getByLabel('Nouveau texte')).toBeVisible();
  await editorPage.getByLabel('Nouveau texte').fill('E2E meme');
  await editorPage.getByRole('button', { name: 'Ajouter le texte' }).click();
  await expect(editorPage.getByText('1 / 80 éléments')).toBeVisible();
});

test('4 — sauvegarde du projet', async () => {
  if (!editorPage) throw new Error('Éditeur non ouvert.');
  projectTitle = `Projet ${id}`;

  await editorPage.getByRole('button', { name: 'Enregistrer' }).first().click();
  const dialog = editorPage.getByRole('dialog', { name: 'Enregistrer le projet' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Titre du projet').fill(projectTitle);
  await dialog.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(
    editorPage.getByRole('status').filter({ hasText: 'Projet enregistré.' })
  ).toBeVisible();
  await expect(editorPage).toHaveURL(/[?&]project=[0-9a-f-]+/i);
  projectId = new URL(editorPage.url()).searchParams.get('project') ?? undefined;
  expect(projectId).toBeTruthy();

  const response = await editorPage.request.get(`/api/projects/${projectId}`);
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { project: { title: string } };
  expect(body.project.title).toBe(projectTitle);
});

test('5 — rechargement du projet', async () => {
  if (!editorPage || !projectId) throw new Error('Projet non disponible.');

  await editorPage.reload();
  await expect(editorPage.getByText('1 / 80 éléments')).toBeVisible();

  await editorPage.getByRole('button', { name: 'Enregistrer' }).first().click();
  const dialog = editorPage.getByRole('dialog', { name: 'Mettre à jour le projet' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Titre du projet')).toHaveValue(projectTitle as string);
  await expect(dialog.getByText('Projet chargé.')).toBeVisible();
  await editorPage.keyboard.press('Escape');

  const response = await editorPage.request.get(`/api/projects/${projectId}`);
  expect(response.status()).toBe(200);
  const body = (await response.json()) as {
    project: { canvasData: { width: number; height: number; objects: unknown[] } };
  };
  expect(body.project.canvasData.width).toBe(1080);
  expect(body.project.canvasData.height).toBe(1350);
  expect(body.project.canvasData.objects).toHaveLength(1);
  expect(JSON.stringify(body.project.canvasData)).toContain('E2E meme');
});

test('6 — export image et JSON', async () => {
  if (!editorPage) throw new Error('Éditeur non ouvert.');

  await editorPage.getByRole('button', { name: 'Exporter' }).click();
  const dialog = editorPage.getByRole('dialog', { name: 'Exporter le projet' });
  await expect(dialog).toBeVisible();

  const imageDownloadPromise = editorPage.waitForEvent('download');
  await dialog.getByRole('button', { name: /Télécharger l’image/ }).click();
  const imageDownload = await imageDownloadPromise;
  expect(pngDimensions(await readDownloadBytes(await imageDownload.path()))).toEqual({
    width: 1080,
    height: 1350,
  });

  const jsonDownloadPromise = editorPage.waitForEvent('download');
  await dialog.getByRole('button', { name: /Télécharger le JSON/ }).click();
  const jsonDownload = await jsonDownloadPromise;
  const json = new TextDecoder().decode(await readDownloadBytes(await jsonDownload.path()));
  const document = JSON.parse(json) as { width: number; height: number; objects: unknown[] };
  expect(document.width).toBe(1080);
  expect(document.height).toBe(1350);
  expect(document.objects).toHaveLength(1);

  await editorPage.keyboard.press('Escape');
});

test('7 — publication depuis l’éditeur', async () => {
  if (!editorPage) throw new Error('Éditeur non ouvert.');
  creationTitle = `Création ${id}`;

  await editorPage.getByRole('button', { name: 'Publier' }).first().click();
  const dialog = editorPage.getByRole('dialog', { name: 'Publier la création' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Titre public').fill(creationTitle as string);
  await dialog.getByLabel('Description').fill('Création publiée par le test E2E.');
  await dialog.getByRole('button', { name: 'Publier' }).click();

  await expect(dialog.getByText(/Création publiée/)).toBeVisible({ timeout: 60_000 });
  const href = await dialog
    .getByRole('link', { name: 'Voir la page de partage' })
    .getAttribute('href');
  expect(href).toBeTruthy();
  sharePath = new URL(href as string, baseUrl()).pathname;
  creationId = sharePath.split('/').pop() || undefined;
  expect(creationId).toBeTruthy();

  const response = await editorPage.request.get(`/api/creations/${creationId}`);
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { creation: { title: string; status: string } };
  expect(body.creation.title).toBe(creationTitle);
  expect(body.creation.status).toBe('published');

  await editorContext?.close();
  editorContext = undefined;
  editorPage = undefined;
});

test('8 — consultation de la page publique', async ({ browser }) => {
  if (!sharePath || !creationId || !creationTitle) throw new Error('Création non publiée.');

  const context = await browser.newContext({ baseURL: baseUrl() });
  const page = await context.newPage();
  try {
    const response = await page.goto(sharePath);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: creationTitle })).toBeVisible();
    await expect(page.locator('main img').first()).toBeVisible();
    await expect(page.getByText('Connectez-vous')).toBeVisible();

    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      creationTitle
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      new RegExp(`/share/${creationId}$`)
    );
  } finally {
    await context.close();
  }
});

test('9 — téléchargement par un autre utilisateur', async ({ browser }) => {
  if (!creationId || !sharePath || !reporter) throw new Error('Contexte de partage incomplet.');

  reporterContext = await browser.newContext({ baseURL: baseUrl() });
  reporterPage = await reporterContext.newPage();
  await login(reporterPage, reporter.email, reporter.password, sharePath);
  await expect(reporterPage).toHaveURL(new RegExp(`/share/${creationId}$`));

  const downloadPromise = reporterPage.waitForEvent('download');
  await reporterPage.getByRole('button', { name: 'Télécharger' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  expect(pngDimensions(await readDownloadBytes(await download.path()))).toEqual({
    width: 1080,
    height: 1350,
  });

  const response = await reporterPage.request.post(
    `/api/creations/${creationId}/download`,
    { headers: { 'Idempotency-Key': randomUUID() } }
  );
  expect(response.status()).toBe(200);
  expect(response.headers()['x-download-counted']).toBe('1');
  expect(pngDimensions(new Uint8Array(await response.body()))).toEqual({
    width: 1080,
    height: 1350,
  });
});

test('10 — signalement par un autre utilisateur', async () => {
  if (!reporterPage || !creationId || !reporter) throw new Error('Signalement impossible.');

  await reporterPage.getByRole('button', { name: 'Signaler' }).click();
  await reporterPage.getByLabel('Motif').selectOption('inappropriate');
  await reporterPage.getByLabel('Précision (facultative)').fill('Signalement E2E.');
  await reporterPage.getByRole('button', { name: 'Envoyer le signalement' }).click();

  await expect(
    reporterPage.getByText('Signalement transmis à la modération.')
  ).toBeVisible();

  const { data: reports, error: reportsError } = await service
    .from('reports')
    .select('id, status')
    .eq('creation_id', creationId)
    .eq('reporter_id', reporter.id);
  expect(reportsError).toBeNull();
  expect(reports).toHaveLength(1);
  expect(reports?.[0]?.status).toBe('pending');

  const { data: creation, error: creationError } = await service
    .from('creations')
    .select('status')
    .eq('id', creationId)
    .maybeSingle();
  expect(creationError).toBeNull();
  expect(creation?.status).toBe('published');

  await reporterContext?.close();
  reporterContext = undefined;
  reporterPage = undefined;
});

test('11 — intervention administrative', async ({ browser }) => {
  if (!admin || !creationId || !creationTitle || !sharePath) {
    throw new Error('Modération impossible.');
  }

  const context = await browser.newContext({ baseURL: baseUrl() });
  const page = await context.newPage();

  try {
    await login(page, admin.email, admin.password, '/admin');
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole('heading', { name: 'Signalements' })).toBeVisible();

    const reportSection = page
      .locator('section')
      .filter({ has: page.getByRole('heading', { name: 'Signalements' }) });
    const reportItem = reportSection.locator('li').filter({ hasText: creationTitle });
    await expect(reportItem).toBeVisible();
    await reportItem.getByLabel('Décision').selectOption('resolved');
    await reportItem.getByPlaceholder('Note de modération').fill('Signalement vérifié E2E.');
    await reportItem.getByRole('button', { name: 'Enregistrer la décision' }).click();
    await expect(reportItem.getByText('Décision : traité')).toBeVisible();

    const moderationSection = page
      .locator('section')
      .filter({ has: page.getByRole('heading', { name: 'Modération des créations signalées' }) });
    const creationItem = moderationSection.locator('li').filter({ hasText: creationTitle });
    await expect(creationItem).toBeVisible();
    await creationItem.getByLabel('Action de modération').selectOption('hide');
    await creationItem
      .getByPlaceholder('Raison de la modération (obligatoire)')
      .fill('Masquage vérifié E2E.');
    await creationItem.getByRole('button', { name: 'Appliquer' }).click();
    await expect(creationItem.getByText('Statut actuel : hidden')).toBeVisible();

    const { data: logs, error: logsError } = await service
      .from('moderation_logs')
      .select('action, reason')
      .eq('creation_id', creationId);
    expect(logsError).toBeNull();
    expect(logs?.some((log) => log.action === 'hide')).toBe(true);

    const anonymousContext = await browser.newContext({ baseURL: baseUrl() });
    const anonymousPage = await anonymousContext.newPage();
    try {
      const response = await anonymousPage.goto(sharePath);
      expect(response?.status()).toBe(404);
    } finally {
      await anonymousContext.close();
    }
  } finally {
    await context.close();
  }
});
