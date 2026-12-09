/**
 * AUDIT UI — SÉRIE 2 (COMPLÉMENT)
 *
 * Complète ui-audit.spec.ts (série 1) et ui-audit-2.spec.ts avec ce qu'ils ne
 * couvrent pas : feuilles mobiles, menu contextuel tactile, téléchargement et
 * édition de texte sur mobile, tablette, paysage, tiroir du site, galerie et page
 * de détail, ainsi que quelques fonctions de l'éditeur (copier / couper / coller,
 * ordre des calques au clavier, couleur hexadécimale, aperçu des polices, import,
 * ajustements d'image, dépôt de fichier).
 *
 * Les repères déjà utilisés par les autres fichiers gardent le même nom.
 * Les nouveaux repères sont listés dans UI_AUDIT_2B.md.
 */
import { test, expect, type Page } from '@playwright/test';
import * as zlib from 'node:zlib';

/* ------------------------------------------------------------------ */
/* Configuration, types, utilitaires                                    */
/* ------------------------------------------------------------------ */

const BASE = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const EDITOR = `${BASE}/editeur?format=meme-carre`;
const S = (section: string) => `[UI_SPEC ${section}]`;

type Rect = { x: number; y: number; width: number; height: number };
type Pt = { x: number; y: number };

type Obj = {
  id: string;
  type: string;
  left: number;
  top: number;
  width: number;
  height: number;
  index?: number;
  fontFamily?: string;
  fill?: string;
  adjustments?: Record<string, number> | null;
  screenRect: Rect;
};

type St = {
  ready: boolean;
  zoom: number;
  page: { width: number; height: number; background: string | null };
  selection: { type: string; ids: string[]; locked: boolean };
  objects: Obj[];
};

type W = {
  __EDITOR_TEST__?: { getState(): unknown; addText(t?: string): string; selectById(id: string): void };
};

const state = async (page: Page): Promise<St> =>
  (await page.evaluate(() => (window as unknown as W).__EDITOR_TEST__!.getState())) as St;
const addTextViaApi = (page: Page, text = 'Test'): Promise<string> =>
  page.evaluate((t) => (window as unknown as W).__EDITOR_TEST__!.addText(t), text);
const selectViaApi = (page: Page, id: string): Promise<void> =>
  page.evaluate((i) => (window as unknown as W).__EDITOR_TEST__!.selectById(i), id);

const center = (r: Rect): Pt => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
const near = (a: number | undefined, b: number, tol = 1) => a !== undefined && Math.abs(a - b) <= tol;

async function waitReady(page: Page) {
  await page.waitForFunction(
    () => (window as unknown as { __EDITOR_TEST__?: { getState(): { ready: boolean } } }).__EDITOR_TEST__?.getState().ready === true,
    undefined,
    { timeout: 20_000 },
  );
}

async function openEditor(page: Page, url = EDITOR) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('e2e', '1');
    } catch {
      /* stockage indisponible */
    }
  });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await waitReady(page);
}

async function box(page: Page, testId: string): Promise<Rect | null> {
  const loc = page.getByTestId(testId).first();
  if ((await loc.count()) === 0 || !(await loc.isVisible())) return null;
  return loc.boundingBox();
}

async function addAndSelectText(page: Page, text = 'Test'): Promise<string> {
  const id = await addTextViaApi(page, text);
  await selectViaApi(page, id);
  return id;
}

async function fillAndEnter(page: Page, testId: string, value: string) {
  const f = page.getByTestId(testId);
  await f.fill(value);
  await f.press('Enter');
}

/* PNG de test sans dépendance : 1200×900, bord transparent de 40 px */
function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makePng(w: number, h: number, px: (x: number, y: number) => [number, number, number, number]): Buffer {
  const stride = w * 4 + 1;
  const raw = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = px(x, y);
      const o = y * stride + 1 + x * 4;
      raw[o] = r;
      raw[o + 1] = g;
      raw[o + 2] = b;
      raw[o + 3] = a;
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const TEST_IMG = makePng(1200, 900, (x, y) =>
  x < 40 || y < 40 || x >= 1160 || y >= 860 ? [0, 0, 0, 0] : [x % 256, y % 256, 128, 255],
);

async function importImage(page: Page): Promise<void> {
  const n0 = (await state(page)).objects.length;
  await page.getByTestId('rail-tab-uploads').click();
  await page.getByTestId('upload-input').setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: TEST_IMG });
  await expect.poll(async () => (await state(page)).objects.length, { timeout: 8000 }).toBe(n0 + 1);
}

async function touchLongPress(page: Page, at: Pt, ms = 520) {
  const c = await page.context().newCDPSession(page);
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: at.y, id: 1 }] });
  await page.waitForTimeout(ms);
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await c.detach();
}

/* ================================================================== */
/* 1. ÉDITEUR SUR BUREAU : FONCTIONS COMPLÉMENTAIRES                    */
/* ================================================================== */

test.describe('Série 2 (complément) — Éditeur bureau 1440×900', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test(`${S('13.2')} copier / couper / coller ; suppression avec toast « Annuler »`, async ({ page }) => {
    await openEditor(page);
    await addAndSelectText(page, 'CCV');
    await page.keyboard.press('Control+c');
    await page.keyboard.press('Control+v');
    expect.soft((await state(page)).objects.length, 'Ctrl+C puis Ctrl+V').toBe(2);
    await page.keyboard.press('Control+x');
    expect.soft((await state(page)).objects.length, "Ctrl+X retire l'objet").toBe(1);
    await page.keyboard.press('Control+v');
    expect.soft((await state(page)).objects.length, 'Ctrl+V recolle').toBe(2);

    await page.getByTestId('qa-delete').click();
    expect.soft((await state(page)).objects.length, 'suppression par la mini-barre').toBe(1);
    await expect.soft(page.getByTestId('toast').first()).toContainText(/Annuler|supprim/i);
    await page.getByTestId('toast-action').first().click();
    expect.soft((await state(page)).objects.length, "le toast « Annuler » restaure l'objet").toBe(2);
  });

  test(`${S('13.2')} ordre des calques au clavier : Ctrl+] / [ et Ctrl+Alt+] / [`, async ({ page }) => {
    await openEditor(page);
    const a = await addTextViaApi(page, 'A');
    await addTextViaApi(page, 'B');
    await addTextViaApi(page, 'C');
    await selectViaApi(page, a);
    const idx = async () => (await state(page)).objects.find((o) => o.id === a)?.index;
    expect.soft(await idx(), 'départ : A tout derrière').toBe(0);
    await page.keyboard.press('Control+]');
    expect.soft(await idx(), "Ctrl+] avance d'un cran").toBe(1);
    await page.keyboard.press('Control+Alt+]');
    expect.soft(await idx(), 'Ctrl+Alt+] tout devant').toBe(2);
    await page.keyboard.press('Control+[');
    expect.soft(await idx(), "Ctrl+[ recule d'un cran").toBe(1);
    await page.keyboard.press('Control+Alt+[');
    expect.soft(await idx(), 'Ctrl+Alt+[ tout derrière').toBe(0);
  });

  test(`${S('12.1')} couleur : saisie hexadécimale et couleurs récentes`, async ({ page }) => {
    await openEditor(page);
    await addAndSelectText(page, 'Couleur');
    await page.getByTestId('ctx-color').click();
    const pop = page.getByTestId('color-picker');
    await expect.soft(pop).toBeVisible();
    const b = await pop.boundingBox();
    expect.soft(near(b?.width, 296, 2), `largeur du sélecteur 296 (mesuré ${b?.width})`).toBe(true);

    await pop.locator('[data-testid="color-default-swatch"][data-color="#FF3B30"]').click();
    expect.soft((await state(page)).objects[0].fill?.toLowerCase(), 'pastille #FF3B30').toBe('#ff3b30');

    await page.getByTestId('color-custom-button').click();
    await fillAndEnter(page, 'color-hex-input', '#123456');
    expect.soft((await state(page)).objects[0].fill?.toLowerCase(), 'saisie hexadécimale').toBe('#123456');

    await page.keyboard.press('Escape');
    await page.getByTestId('ctx-color').click();
    expect.soft(await page.getByTestId('color-recent-swatch').count(), 'couleurs récentes mémorisées').toBeGreaterThanOrEqual(1);
  });

  test(`${S('12.2')} police : sélection, aperçu au survol, retour à la valeur choisie`, async ({ page }) => {
    await openEditor(page);
    await addAndSelectText(page, 'Police');
    await page.getByTestId('ctx-font').click();
    await page.locator('[data-testid="font-row"][data-font="Bangers"]').click();
    expect.soft((await state(page)).objects[0].fontFamily ?? '', 'police Bangers appliquée').toContain('Bangers');
    await expect.soft(page.getByTestId('ctx-font'), 'le bouton affiche le nom de la police').toContainText('Bangers');

    await page.getByTestId('ctx-font').click();
    await page.locator('[data-testid="font-row"][data-font="Anton"]').hover();
    await page.waitForTimeout(300);
    expect.soft((await state(page)).objects[0].fontFamily ?? '', 'aperçu au survol').toContain('Anton');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    expect.soft((await state(page)).objects[0].fontFamily ?? '', 'retour à la police choisie après fermeture').toContain('Bangers');
  });

  test(`${S('8.4')} import : image réduite à 60 % max, centrée et sélectionnée`, async ({ page }) => {
    await openEditor(page);
    await importImage(page);
    const s = await state(page);
    const o = s.objects[0];
    expect.soft(o.width, `largeur ≤ 60 % de la page (mesuré ${o.width})`).toBeLessThanOrEqual(648.5);
    expect.soft(o.height, `hauteur ≤ 60 % de la page (mesuré ${o.height})`).toBeLessThanOrEqual(648.5);
    expect.soft(near(o.left + o.width / 2, 540, 2) && near(o.top + o.height / 2, 540, 2), 'image centrée sur la page').toBe(true);
    expect.soft(s.selection.type, "l'image importée est sélectionnée").toBe('image');
  });

  test(`${S('11.2')} « Modifier l'image » : ajustements et retour`, async ({ page }) => {
    await openEditor(page);
    await importImage(page);
    await page.getByTestId('ctx-edit-image').click();
    await expect.soft(page.getByTestId('panel-edit-image')).toBeVisible();
    for (const id of ['adjust-brightness', 'adjust-contrast', 'adjust-saturation', 'adjust-warmth', 'adjust-blur']) {
      await expect.soft(page.getByTestId(id), `réglage : ${id}`).toBeVisible();
    }
    await fillAndEnter(page, 'adjust-brightness', '40');
    expect.soft((await state(page)).objects[0].adjustments?.brightness, 'luminosité 40').toBe(40);
    await page.getByTestId('panel-back').click();
    await expect.soft(page.getByTestId('panel-edit-image'), 'retour au panneau précédent').toBeHidden();
  });

  test(`${S('8.4')} dépôt d'un fichier : superposition puis ajout`, async ({ page }) => {
    await openEditor(page);
    const dt = await page.evaluateHandle(() => {
      const d = new DataTransfer();
      d.items.add(new File(['x'], 'a.png', { type: 'image/png' }));
      return d;
    });
    await page.dispatchEvent('body', 'dragenter', { dataTransfer: dt });
    const overlay = page.getByTestId('drop-overlay');
    await expect.soft(overlay, 'superposition de dépôt').toBeVisible();
    await expect.soft(overlay).toContainText('Déposez vos images ici');

    const dt2 = await page.evaluateHandle((b64) => {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const d = new DataTransfer();
      d.items.add(new File([bytes], 'drop.png', { type: 'image/png' }));
      return d;
    }, TEST_IMG.toString('base64'));
    await page.dispatchEvent('[data-testid="workspace"]', 'drop', { dataTransfer: dt2 });
    await expect.poll(async () => (await state(page)).objects.length, { timeout: 8000 }).toBe(1);
  });
});

/* ================================================================== */
/* 2. MOBILE 390×844                                                    */
/* ================================================================== */

test.describe('Série 2 (complément) — Éditeur mobile 390×844', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test(`${S('16.5')} feuille Couleur : hauteur, pastilles de 36, sélection visible, zoom restauré`, async ({ page }) => {
    await openEditor(page);
    await addAndSelectText(page, 'M');
    const z0 = (await state(page)).zoom;
    await page.getByTestId('mobile-tool-color').tap();
    const sheet = page.getByTestId('bottom-sheet');
    await expect.soft(sheet).toBeVisible();
    await page.waitForTimeout(600);
    const sb = (await sheet.boundingBox())!;
    expect.soft(sb.height, `hauteur selon le contenu, 60 dvh max (mesuré ${Math.round(sb.height)})`).toBeLessThanOrEqual(844 * 0.6 + 2);

    const rects = await page.locator('[data-testid="color-default-swatch"]').evaluateAll((els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return { y: Math.round(r.y), w: r.width, h: r.height };
      }),
    );
    expect.soft(rects.length, '48 pastilles').toBe(48);
    expect.soft(rects.filter((r) => r.w < 35.5 || r.h < 35.5).length, 'pastilles ≥ 36 px').toBe(0);
    expect.soft(new Set(rects.map((r) => r.y)).size, '6 lignes de 8 pastilles').toBe(6);

    const o = (await state(page)).objects[0].screenRect;
    expect.soft(o.y + o.height, `la sélection reste visible au-dessus de la feuille (bas ${Math.round(o.y + o.height)}, haut feuille ${Math.round(sb.y)})`).toBeLessThanOrEqual(sb.y + 1);

    const ws = (await box(page, 'workspace'))!;
    await page.touchscreen.tap(ws.x + ws.width / 2, ws.y + 4);
    await page.waitForTimeout(600);
    await expect.soft(sheet, 'toucher le vide ferme la feuille').toBeHidden();
    const s2 = await state(page);
    expect.soft(s2.selection.type, 'toucher le vide désélectionne').toBe('none');
    expect.soft(Math.abs(s2.zoom - z0), `zoom restauré (${z0.toFixed(2)} → ${s2.zoom.toFixed(2)})`).toBeLessThan(0.03);
  });

  test(`${S('16.3, 17')} appui long : feuille de menu aux lignes de 48 px ; bouton « Plus »`, async ({ page }) => {
    await openEditor(page);
    await addAndSelectText(page, 'Long');
    const s = await state(page);
    await touchLongPress(page, center(s.objects[0].screenRect));
    const sheet = page.getByTestId('context-sheet');
    await expect.soft(sheet).toBeVisible({ timeout: 2000 });
    const heights = await sheet.locator('[data-testid^="cm-"]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    expect.soft(heights.length, 'entrées du menu').toBeGreaterThanOrEqual(5);
    expect.soft(heights.filter((h) => h < 47).length, `lignes ≥ 48 px (mesurées : ${heights.map(Math.round).join(', ')})`).toBe(0);

    await page.keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => undefined);
    await selectViaApi(page, s.objects[0].id);
    await page.getByTestId('qa-more').tap();
    await expect.soft(page.getByTestId('context-sheet'), '« ⋯ » ouvre le menu sous forme de feuille').toBeVisible();
  });

  test(`${S('16.5, 15')} téléchargement : feuille du bas pleine largeur avec le bouton principal`, async ({ page }) => {
    await openEditor(page);
    await addTextViaApi(page, 'Dl');
    await page.getByTestId('download-button').tap();
    const sheet = page.getByTestId('bottom-sheet');
    await expect.soft(sheet).toBeVisible();
    await expect.soft(sheet.getByTestId('export-submit'), 'bouton principal dans la feuille').toBeVisible();
    const b = (await sheet.boundingBox())!;
    expect.soft(b.width, 'feuille pleine largeur').toBeGreaterThanOrEqual(388);
  });

  test(`${S('16.6')} édition de texte : « Terminé » ferme la barre, l'objet reste sélectionné`, async ({ page }) => {
    await openEditor(page);
    await addAndSelectText(page, 'Edit');
    const c = center((await state(page)).objects[0].screenRect);
    await page.touchscreen.tap(c.x, c.y);
    await page.waitForTimeout(80);
    await page.touchscreen.tap(c.x, c.y);
    await expect.soft(page.getByTestId('text-edit-bar')).toBeVisible({ timeout: 2000 });
    await page.getByTestId('text-edit-done').tap();
    await expect.soft(page.getByTestId('text-edit-bar')).toBeHidden();
    expect.soft((await state(page)).selection.type, "l'objet reste sélectionné").toBe('text');
  });
});

/* ================================================================== */
/* 3. TABLETTE ET PAYSAGE                                               */
/* ================================================================== */

test.describe('Série 2 (complément) — Tablette 820×1180', () => {
  test.use({ viewport: { width: 820, height: 1180 }, hasTouch: true });

  test(`${S('18')} panneau superposé : au-dessus de la page, replié au toucher du canvas`, async ({ page }) => {
    await openEditor(page);
    await page.getByTestId('rail-tab-text').click();
    const panel = page.getByTestId('side-panel');
    await expect.soft(panel).toBeVisible();
    const pos = await panel.evaluate((el) => getComputedStyle(el).position);
    expect.soft(['absolute', 'fixed'], `panneau superposé (position ${pos})`).toContain(pos);
    const ws = (await box(page, 'workspace'))!;
    await page.touchscreen.tap(ws.x + ws.width - 8, ws.y + 8);
    await page.waitForTimeout(500);
    expect.soft((await box(page, 'side-panel'))?.width ?? 0, 'le panneau se replie quand on touche le canvas').toBeLessThanOrEqual(1);
  });
});

test.describe('Série 2 (complément) — Téléphone en paysage 844×390', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

  test(`${S('19.1')} les feuilles deviennent des feuilles latérales à droite`, async ({ page }) => {
    await openEditor(page);
    await addAndSelectText(page, 'Paysage');
    await page.getByTestId('ctx-color').tap();
    const sheet = page.getByTestId('bottom-sheet');
    await expect.soft(sheet).toBeVisible();
    await page.waitForTimeout(500);
    const b = (await sheet.boundingBox())!;
    expect.soft(b.x + b.width, `collée au bord droit (${Math.round(b.x + b.width)} / 844)`).toBeGreaterThanOrEqual(842);
    expect.soft(near(b.width, 360, 3), `largeur min(360, 45 vw) = 360 (mesuré ${Math.round(b.width)})`).toBe(true);
    expect.soft(b.height, `hauteur sous la barre supérieure (mesuré ${Math.round(b.height)})`).toBeGreaterThanOrEqual(390 - 44 - 4);
  });
});

/* ================================================================== */
/* 4. SITE : TIROIR MOBILE, GALERIE, DÉTAIL                             */
/* ================================================================== */

test.describe('Série 2 (complément) — En-tête du site mobile 390×844', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test(`${S('21.1')} tiroir de navigation : largeur 88 vw, liens de 56 px, Échap`, async ({ page }) => {
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.getByTestId('site-menu-button').tap();
    const drawer = page.getByTestId('site-drawer');
    await expect.soft(drawer).toBeVisible();
    await page.waitForTimeout(400);
    const b = (await drawer.boundingBox())!;
    expect.soft(near(b.width, 390 * 0.88, 4), `largeur 88 vw ≈ 343 (mesuré ${Math.round(b.width)})`).toBe(true);
    const heights = await drawer.locator('a').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    expect.soft(heights.filter((h) => h < 55).length, `liens ≥ 56 px (mesurés : ${heights.map(Math.round).join(', ')})`).toBe(0);
    await page.keyboard.press('Escape');
    await expect.soft(drawer, 'Échap ferme le tiroir').toBeHidden();
  });

  test(`${S('21.2')} les 8 raccourcis de formats défilent horizontalement sans faire déborder la page`, async ({ page }) => {
    await page.goto(BASE + '/', { waitUntil: 'load' });
    const m = await page.evaluate(() => {
      const first = document.querySelector<HTMLElement>('[data-testid^="home-format-"]');
      const row = first?.parentElement as HTMLElement | null;
      return { scrollable: !!row && row.scrollWidth > row.clientWidth, pageOverflow: document.documentElement.scrollWidth - innerWidth };
    });
    expect.soft(m.scrollable, 'la rangée de formats défile').toBe(true);
    expect.soft(m.pageOverflow, 'la page ne déborde pas').toBeLessThanOrEqual(0);
  });
});

test.describe('Série 2 (complément) — Galerie et détail (bureau 1440×900)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test(`${S('22')} galerie : tri, pastilles collantes, recherche, aucun résultat, survol`, async ({ page }) => {
    await page.goto(BASE + '/modeles', { waitUntil: 'load' });
    await page.getByTestId('template-card').first().waitFor({ timeout: 10_000 });
    const sortOpts = (await page.getByTestId('gallery-sort').locator('option').allInnerTexts()).join(' ');
    expect.soft(sortOpts, 'option de tri « Populaires »').toMatch(/Populaires/);
    expect.soft(sortOpts, 'option de tri « Nouveautés »').toMatch(/Nouveautés/);

    const bar = await page.getByTestId('category-bar').evaluate((el) => ({ pos: getComputedStyle(el).position, top: getComputedStyle(el).top }));
    expect.soft(bar.pos, 'pastilles collantes').toBe('sticky');
    expect.soft(near(parseFloat(bar.top), 64, 1), `collées sous l'en-tête de 64 (top ${bar.top})`).toBe(true);
    const chips = (await page.getByTestId('category-chip').allInnerTexts()).map((c) => c.trim());
    expect.soft(chips[0], 'première pastille « Tous »').toBe('Tous');
    if (chips.length > 1) {
      await page.getByTestId('category-chip').nth(1).click();
      await expect.soft(page.getByTestId('category-chip').nth(1)).toHaveAttribute('aria-pressed', 'true');
    }

    await page.getByTestId('gallery-search').fill('zzzzqqqq');
    await page.waitForTimeout(500);
    await expect.soft(page.locator('body')).toContainText(/Aucun modèle trouvé/);
    await page.getByTestId('gallery-search').fill('');
    await page.getByTestId('category-chip').first().click();

    await page.getByTestId('template-card').first().hover();
    await expect.soft(page.getByTestId('template-card-cta').first(), 'bouton « Personnaliser » au survol').toBeVisible();
  });

  test(`${S('23')} détail : fil d'Ariane, colonne de 400, similaires, signalement, copie du lien, ouverture`, async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(BASE + '/modeles', { waitUntil: 'load' });
    const href = await page.getByTestId('template-card').first().getAttribute('href');
    await page.goto(BASE + (href ?? '/modeles'), { waitUntil: 'load' });
    await expect.soft(page.getByTestId('breadcrumb')).toContainText('Modèles');
    const info = await box(page, 'template-info');
    expect.soft(near(info?.width, 400, 2), `colonne d'informations 400 (mesuré ${info?.width})`).toBe(true);
    expect.soft(await page.getByTestId('similar-templates').getByTestId('template-card').count(), 'modèles similaires (≥ 6)').toBeGreaterThanOrEqual(6);
    await expect.soft(page.getByTestId('template-report')).toHaveAttribute('href', /\/signaler\?modele=/);
    await page.getByTestId('template-copy-link').click();
    await expect.soft(page.getByTestId('toast').first()).toContainText(/Lien copié/);

    await page.getByTestId('template-customize').click();
    await waitReady(page);
    expect.soft((await state(page)).objects.length, "le modèle s'ouvre dans l'éditeur").toBeGreaterThanOrEqual(1);
  });
});
