import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import {
  baseUrl,
  cleanupFixtureUsers,
  createFixtureUser,
  login,
  runId,
} from './support';

const id = runId();
const ownerEmail = `e2e-interaction-${id}@example.test`;

let owner: Awaited<ReturnType<typeof createFixtureUser>> | undefined;
let editorContext: BrowserContext | undefined;
let editorPage: Page | undefined;
let ownerStorageState: Awaited<ReturnType<BrowserContext['storageState']>> | undefined;

/**
 * Budget `UI_SPEC.md` §19.5 : toute action d'interface répond en moins de
 * 100 ms. La mesure se fait dans la page, entre le clic sur « Gras » et la
 * bascule de son état accessible (rendu React + mise à jour Fabric). La
 * médiane de trois essais évite qu'un incident isolé du serveur de
 * développement fasse échouer le test.
 */
async function measureBoldToggleLatency(page: Page): Promise<number> {
  return page.evaluate(async () => {
    const button = document.querySelector<HTMLButtonElement>('button[aria-label="Gras"]');
    if (!button) throw new Error('Bouton « Gras » introuvable.');
    const before = button.getAttribute('aria-pressed');
    const start = performance.now();
    button.click();

    await new Promise<void>((resolve) => {
      const observer = new MutationObserver(() => {
        if (button.getAttribute('aria-pressed') === before) return;
        observer.disconnect();
        resolve();
      });
      observer.observe(button, { attributes: true, attributeFilter: ['aria-pressed'] });
      window.setTimeout(() => {
        observer.disconnect();
        resolve();
      }, 1000);
    });

    return performance.now() - start;
  });
}

test.beforeAll(async ({ browser }) => {
  owner = await createFixtureUser({
    email: ownerEmail,
    displayName: `E2E interaction ${id}`,
  });

  editorContext = await browser.newContext({ baseURL: baseUrl() });
  editorPage = await editorContext.newPage();
  await login(editorPage, owner.email, owner.password, '/editeur?format=meme-carre');
  await expect(editorPage.getByLabel('Zone de dessin')).toBeVisible();
  ownerStorageState = await editorContext.storageState();
});

test.afterAll(async () => {
  await editorContext?.close().catch(() => undefined);
  await cleanupFixtureUsers([owner]);
});

test.describe('raccourcis clavier et budget d’interaction', () => {
  test.describe.configure({ mode: 'serial' });

  test('« ? » ouvre l’aide et les raccourcis navigateur sont neutralisés', async () => {
    if (!editorPage) throw new Error('Éditeur non ouvert.');

    await editorPage.keyboard.press('Shift+Slash');
    await expect(
      editorPage.getByRole('heading', { name: 'Raccourcis clavier' })
    ).toBeVisible();
    await editorPage.keyboard.press('Escape');
    await expect(editorPage.getByRole('dialog')).toBeHidden();

    // `dispatchEvent` renvoie `false` quand `preventDefault()` a été appelé :
    // la vérification ne dépend pas de l'ordre d'enregistrement des écouteurs.
    const prevented = await editorPage.evaluate(() => {
      const results: Record<string, boolean> = {};
      for (const key of ['g', 'u']) {
        const event = new KeyboardEvent('keydown', {
          key,
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        });
        results[key] = document.body.dispatchEvent(event) === false;
      }
      return results;
    });
    expect(prevented, 'Ctrl/⌘ + G et U doivent être neutralisés').toEqual({
      g: true,
      u: true,
    });
  });

  test('Ctrl+S ouvre la sauvegarde au lieu d’enregistrer la page', async () => {
    if (!editorPage) throw new Error('Éditeur non ouvert.');

    await editorPage.keyboard.press('Control+s');
    await expect(
      editorPage.getByRole('heading', { name: 'Enregistrer le projet' })
    ).toBeVisible();

    await editorPage.keyboard.press('Escape');
    await expect(editorPage.getByRole('dialog')).toBeHidden();
  });

  test('Ctrl+D duplique la sélection', async () => {
    if (!editorPage) throw new Error('Éditeur non ouvert.');

    await editorPage.getByRole('tab', { name: 'Texte et emojis' }).click();
    await editorPage.getByLabel('Nouveau texte').fill('Raccourci');
    await editorPage.getByRole('button', { name: 'Ajouter le texte' }).click();
    await expect(
      editorPage.locator('[data-testid="canvas-stage"]')
    ).toHaveAttribute('data-object-count', '1');

    await editorPage.keyboard.press('Control+d');
    await expect(
      editorPage.locator('[data-testid="canvas-stage"]')
    ).toHaveAttribute('data-object-count', '2');
  });

  test('les raccourcis restent inactifs dans un champ de saisie', async () => {
    if (!editorPage) throw new Error('Éditeur non ouvert.');

    const input = editorPage.getByLabel('Nouveau texte');
    await input.fill('');
    await input.focus();
    await editorPage.keyboard.press('Shift+Slash');
    await expect(input).toHaveValue('?');
    await expect(editorPage.getByRole('dialog')).toBeHidden();

    await editorPage.keyboard.press('Control+d');
    await editorPage.keyboard.press('Control+s');
    await expect(
      editorPage.locator('[data-testid="canvas-stage"]')
    ).toHaveAttribute('data-object-count', '2');
    await expect(editorPage.getByRole('dialog')).toBeHidden();
    await input.fill('');
  });

  test('budget — une action d’interface répond en moins de 100 ms', async () => {
    if (!editorPage) throw new Error('Éditeur non ouvert.');

    await expect(editorPage.getByRole('button', { name: 'Gras' })).toBeVisible();
    // Premier essai à froid pour laisser React et Fabric s'initialiser.
    await measureBoldToggleLatency(editorPage);
    const samples: number[] = [];
    for (let index = 0; index < 3; index += 1) {
      samples.push(await measureBoldToggleLatency(editorPage));
    }
    samples.sort((a, b) => a - b);
    const median = samples[1] ?? samples[0];
    console.log(`[budget] interaction médiane ${median.toFixed(1)} ms (${samples.map((value) => value.toFixed(1)).join(', ')})`);
    expect(median, 'action d’interface < 100 ms').toBeLessThan(100);
  });

  test('budget — le canvas de l’éditeur est prêt en moins de 3 s', async ({ browser }) => {
    if (!ownerStorageState) throw new Error('Session éditeur indisponible.');

    const samples: number[] = [];
    for (let index = 0; index < 2; index += 1) {
      // Contexte neuf : aucun cache HTTP, comme une première visite.
      const context = await browser.newContext({
        baseURL: baseUrl(),
        storageState: ownerStorageState,
      });
      const page = await context.newPage();
      try {
        // Connexion « 4G moyenne » : 4 Mbit/s, 60 ms d'aller-retour. Chromium
        // seulement, le projet `interaction` repose sur Desktop Chrome.
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: 60,
          downloadThroughput: (4 * 1024 * 1024) / 8,
          uploadThroughput: (1 * 1024 * 1024) / 8,
        });

        await page.addInitScript(() => {
          const store = window as unknown as { __qaEditorReadyAt?: number };
          const tick = () => {
            if (document.querySelector('[data-testid="canvas-stage"] canvas')) {
              store.__qaEditorReadyAt = performance.now();
              return;
            }
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });

        await page.goto('/editeur?format=meme-carre');
        await expect(page.getByLabel('Zone de dessin')).toBeVisible();
        await page.waitForFunction(
          () =>
            typeof (window as unknown as { __qaEditorReadyAt?: number }).__qaEditorReadyAt ===
            'number'
        );
        const readyAt = await page.evaluate(
          () => (window as unknown as { __qaEditorReadyAt?: number }).__qaEditorReadyAt ?? 0
        );
        samples.push(readyAt);
      } finally {
        await context.close();
      }
    }

    samples.sort((a, b) => a - b);
    const median = samples[Math.floor(samples.length / 2)] ?? samples[0];
    console.log(`[budget] éditeur prêt à ${median.toFixed(0)} ms (${samples.map((value) => value.toFixed(0)).join(', ')})`);
    expect(median, 'éditeur chargé < 3 s').toBeLessThan(3000);
  });
});
