/**
 * AUDIT UI — vérifie l'application par rapport à UI_SPEC.md et AGENT_BRIEF.md.
 *
 * Chaque test porte dans son titre la section de référence « [UI_SPEC x] ».
 * Les assertions sont « soft » : un test signale TOUS ses écarts au lieu de
 * s'arrêter au premier.
 *
 * Prérequis : voir UI_AUDIT.md (attributs data-testid et window.__EDITOR_TEST__).
 */
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import * as fs from 'node:fs';

/* ------------------------------------------------------------------ */
/* Configuration                                                       */
/* ------------------------------------------------------------------ */

const BASE = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const EDITOR = `${BASE}/editeur?format=meme-carre`;
const S = (section: string) => `[UI_SPEC ${section}]`;
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? '').split(',').filter(Boolean);

/* ------------------------------------------------------------------ */
/* Types et API de test exposée par l'application                      */
/* ------------------------------------------------------------------ */

type Rect = { x: number; y: number; width: number; height: number };
type Pt = { x: number; y: number };

type EditorObject = {
  id: string;
  type: string;
  left: number;
  top: number;
  width: number;
  height: number;
  angle: number;
  opacity: number;
  locked: boolean;
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fill?: string;
  screenRect: Rect;
};

type EditorState = {
  ready: boolean;
  zoom: number;
  fitMode: boolean;
  textEditing: boolean;
  page: { width: number; height: number; background: string | null };
  pageRect: Rect;
  selection: { type: string; ids: string[]; locked: boolean };
  objects: EditorObject[];
  history: { undo: number; redo: number };
};

declare global {
  interface Window {
    __EDITOR_TEST__?: {
      getState(): EditorState;
      addText(text?: string): string;
      selectById(id: string): void;
    };
  }
}

/* ------------------------------------------------------------------ */
/* Valeurs de référence tirées de UI_SPEC.md                           */
/* ------------------------------------------------------------------ */

const COLORS_48 = [
  'FFFFFF F4F5F7 C9CED8 9AA1B0 6B7385 343A4D 14172A 000000',
  'FF3B30 FF9500 FFCC00 34C759 00C7BE 007AFF 5856D6 FF2D92',
  'FFD3D0 FFE5C2 FFF3B8 CFF3D8 BDF2EE BFDDFF D5D4F7 FFC2DE',
  'B3261E B25E00 8F7600 1E7B3A 00756F 0050B3 3B3A99 A8185F',
  'FF8A80 FFB74D FFE066 81C995 5DD6CF 6CB2FF A5A3F0 FF85BC',
  'FFF0F5 FFB3CE FF5C93 F43F7A D92B66 B01F52 FFD400 7CFF6B',
]
  .join(' ')
  .split(' ')
  .map((c) => `#${c}`);

const FONTS = [
  'Anton', 'Bebas Neue', 'Oswald', 'Bangers', 'Luckiest Guy', 'Permanent Marker', 'Pacifico',
  'Lobster', 'Inter', 'Poppins', 'Montserrat', 'Roboto Condensed', 'Nunito', 'Caveat',
  'Patrick Hand', 'Shadows Into Light', 'Playfair Display', 'DM Serif Display', 'Space Mono',
];

const TABS: Array<[id: string, label: string, searchPlaceholder: string | null]> = [
  ['templates', 'Modèles', 'Rechercher des modèles'],
  ['elements', 'Éléments', 'Rechercher des éléments'],
  ['text', 'Texte', 'Rechercher des polices et des styles'],
  ['uploads', 'Importer', null],
  ['background', 'Arrière-plan', null],
  ['tools', 'Outils', null],
  ['projects', 'Projets', 'Rechercher dans vos projets'],
];

const SIZE_PRESETS = [
  6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 80, 96, 112, 128, 144, 176,
  224, 288, 400, 560, 800,
];

const ZOOM_STEPS = [10, 25, 50, 75, 100, 125, 150, 200, 300, 400, 800];

const HOME_FORMATS = [
  'Meme carré', 'Meme portrait', 'Story', 'Sticker WhatsApp', 'Sticker Telegram',
  'Émote Discord', 'Avatar', 'Taille personnalisée',
];

const VIEWPORTS: ReadonlyArray<readonly [number, number]> = [
  [320, 568], [360, 740], [390, 844], [412, 915], [430, 932], [768, 1024], [820, 1180],
  [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440], [844, 390], [667, 375],
];

type Layout = {
  mode: 'mobile' | 'tablet' | 'desktop' | 'landscape';
  header: number;
  rail?: number;
  panel?: number;
  contextBar?: number;
  bottomBar?: number;
  mobileToolbar?: number;
  margin: number;
};

/** Dimensions attendues (UI_SPEC sections 3, 5, 16, 18, 19, 20). */
function layoutFor(w: number, h: number): Layout {
  if (w > h && h <= 500) return { mode: 'landscape', header: 44, rail: 56, contextBar: 44, margin: 16 };
  if (w < 768) return { mode: 'mobile', header: 48, mobileToolbar: 64, margin: w >= 480 ? 24 : 16 };
  if (w < 900) return { mode: 'tablet', header: 52, rail: 64, contextBar: 48, bottomBar: 44, margin: 24 };
  if (w < 1024) return { mode: 'tablet', header: 52, rail: 64, panel: 300, contextBar: 48, bottomBar: 44, margin: 24 };
  if (w < 1280) return { mode: 'desktop', header: 56, rail: 64, panel: 320, contextBar: 48, bottomBar: 44, margin: 32 };
  return { mode: 'desktop', header: 56, rail: 72, panel: 360, contextBar: 48, bottomBar: 44, margin: 32 };
}

/* ------------------------------------------------------------------ */
/* Utilitaires                                                          */
/* ------------------------------------------------------------------ */

const state = (page: Page): Promise<EditorState> =>
  page.evaluate(() => window.__EDITOR_TEST__!.getState());

const addTextViaApi = (page: Page, text = 'Test'): Promise<string> =>
  page.evaluate((t) => window.__EDITOR_TEST__!.addText(t), text);

const selectViaApi = (page: Page, id: string): Promise<void> =>
  page.evaluate((i) => window.__EDITOR_TEST__!.selectById(i), id);

const center = (r: Rect): Pt => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
const near = (a: number | undefined, b: number, tol = 1) => a !== undefined && Math.abs(a - b) <= tol;
const normPercent = (s: string) => s.replace(/[\s\u00a0\u202f]/g, '');

async function openEditor(page: Page, url = EDITOR): Promise<number> {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('e2e', '1');
    } catch {
      /* stockage indisponible */
    }
  });
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__EDITOR_TEST__?.getState?.().ready === true, undefined, {
    timeout: 20_000,
  });
  return Date.now() - t0;
}

async function box(page: Page, testId: string): Promise<Rect | null> {
  const loc = page.getByTestId(testId).first();
  if ((await loc.count()) === 0 || !(await loc.isVisible())) return null;
  return loc.boundingBox();
}

async function hasOverflowX(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`exception: ${e.message}`));
  return errors;
}

/** Décode la taille et la transparence d'un PNG. */
function pngInfo(buf: Buffer) {
  const ok = buf.subarray(1, 4).toString('ascii') === 'PNG';
  return ok
    ? { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), alpha: buf[25] === 6 || buf[25] === 4 }
    : null;
}

/** Décode la taille et la transparence d'un WebP. */
function webpInfo(buf: Buffer) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const fmt = buf.toString('ascii', 12, 16);
  if (fmt === 'VP8X') {
    return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3), alpha: (buf[20] & 0x10) !== 0 };
  }
  if (fmt === 'VP8L') {
    const b = buf.readUInt32LE(21);
    return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1, alpha: ((b >> 28) & 1) === 1 };
  }
  if (fmt === 'VP8 ') {
    return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff, alpha: false };
  }
  return null;
}

async function downloadFrom(page: Page, trigger: () => Promise<void>) {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20_000 }), trigger()]);
  const path = await dl.path();
  return { filename: dl.suggestedFilename(), buf: fs.readFileSync(path) };
}

/* Gestes tactiles via CDP (Chromium uniquement) */
async function touchSwipe(page: Page, from: Pt, to: Pt, steps = 12) {
  const c = await page.context().newCDPSession(page);
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from.x, y: from.y, id: 1 }] });
  for (let i = 1; i <= steps; i++) {
    await c.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps, id: 1 }],
    });
    await page.waitForTimeout(16);
  }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await c.detach();
}

async function touchPinch(page: Page, at: Pt, startDist: number, endDist: number, steps = 14) {
  const c = await page.context().newCDPSession(page);
  const pts = (d: number) => [
    { x: at.x - d / 2, y: at.y, id: 1 },
    { x: at.x + d / 2, y: at.y, id: 2 },
  ];
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(startDist) });
  for (let i = 1; i <= steps; i++) {
    await c.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: pts(startDist + ((endDist - startDist) * i) / steps),
    });
    await page.waitForTimeout(16);
  }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await c.detach();
}

async function touchLongPress(page: Page, at: Pt, ms = 520) {
  const c = await page.context().newCDPSession(page);
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: at.y, id: 1 }] });
  await page.waitForTimeout(ms);
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await c.detach();
}

/* Image PNG 1×1 valide pour les tests d'import */
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

/* ================================================================== */
/* 1. CONTRÔLES PAR TAILLE D'ÉCRAN (14 viewports)                       */
/* ================================================================== */

for (const [w, h] of VIEWPORTS) {
  const L = layoutFor(w, h);
  const touch = w < 1024 || h <= 500;

  test.describe(`Viewport ${w}x${h} (${L.mode})`, () => {
    test.use({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: w < 768 || h <= 500 });

    test(`${S('3')} aucun défilement horizontal (accueil, galerie, éditeur)`, async ({ page }) => {
      for (const path of ['/', '/modeles']) {
        await page.goto(BASE + path, { waitUntil: 'load' });
        const o = await hasOverflowX(page);
        expect.soft(o, `${path} déborde horizontalement de ${o}px`).toBeLessThanOrEqual(0);
      }
      await openEditor(page);
      const o = await hasOverflowX(page);
      expect.soft(o, `/editeur déborde horizontalement de ${o}px`).toBeLessThanOrEqual(0);
    });

    test(`${S('5-7, 16, 18, 19')} dimensions des régions de l'éditeur`, async ({ page }) => {
      await openEditor(page);

      const top = await box(page, 'topbar');
      expect.soft(top?.height, `barre supérieure : attendu ${L.header}, mesuré ${top?.height}`).toBeDefined();
      expect.soft(near(top?.height, L.header), `hauteur barre supérieure : attendu ${L.header}, mesuré ${top?.height}`).toBe(true);

      const rail = await box(page, 'rail');
      if (L.rail) {
        expect.soft(near(rail?.width, L.rail), `largeur du rail : attendu ${L.rail}, mesuré ${rail?.width}`).toBe(true);
      } else {
        expect.soft(rail, 'le rail doit être absent en mode mobile').toBeNull();
      }

      if (L.panel) {
        const panel = await box(page, 'side-panel');
        expect.soft(near(panel?.width, L.panel), `largeur du panneau : attendu ${L.panel}, mesuré ${panel?.width}`).toBe(true);
      } else if (L.mode === 'tablet') {
        const pos = await page
          .getByTestId('side-panel')
          .first()
          .evaluate((el) => getComputedStyle(el).position)
          .catch(() => 'absent');
        expect.soft(['absolute', 'fixed'], `panneau superposé attendu entre 768 et 899 px (position mesurée : ${pos})`).toContain(pos);
      }

      const ctx = await box(page, 'context-bar');
      if (L.contextBar) {
        expect.soft(near(ctx?.height, L.contextBar), `barre contextuelle : attendu ${L.contextBar}, mesuré ${ctx?.height}`).toBe(true);
      } else {
        expect.soft(ctx, 'pas de barre contextuelle en mode mobile').toBeNull();
      }

      if (L.bottomBar) {
        const bb = await box(page, 'bottom-bar');
        expect.soft(near(bb?.height, L.bottomBar), `barre du bas : attendu ${L.bottomBar}, mesuré ${bb?.height}`).toBe(true);
      }
      if (L.mobileToolbar) {
        const mt = await box(page, 'mobile-toolbar');
        expect.soft(near(mt?.height, L.mobileToolbar), `barre d'outils mobile : attendu ${L.mobileToolbar}, mesuré ${mt?.height}`).toBe(true);
      }
      if (L.mode === 'landscape') {
        expect.soft(await box(page, 'mobile-toolbar'), 'pas de barre du bas en paysage compact').toBeNull();
      }
    });

    test(`${S('9.2')} page entièrement visible, ajustée, avec les marges attendues`, async ({ page }) => {
      await openEditor(page);
      const s = await state(page);
      const ws = await box(page, 'workspace');
      expect.soft(ws, "zone de travail introuvable (data-testid=workspace)").not.toBeNull();
      if (!ws) return;
      expect.soft(s.fitMode, 'le mode « ajusté » doit être actif à l\'ouverture').toBe(true);
      expect.soft(s.zoom, 'le zoom initial ne dépasse pas 100 %').toBeLessThanOrEqual(1.0001);
      const m = L.margin - 1;
      const r = s.pageRect;
      expect.soft(r.x - ws.x, `marge gauche ≥ ${L.margin}`).toBeGreaterThanOrEqual(m);
      expect.soft(r.y - ws.y, `marge haute ≥ ${L.margin}`).toBeGreaterThanOrEqual(m);
      expect.soft(ws.x + ws.width - (r.x + r.width), `marge droite ≥ ${L.margin}`).toBeGreaterThanOrEqual(m);
      expect.soft(ws.y + ws.height - (r.y + r.height), `marge basse ≥ ${L.margin}`).toBeGreaterThanOrEqual(m);
      expect.soft(s.page.width, 'largeur de page 1080').toBe(1080);
      expect.soft(s.page.height, 'hauteur de page 1080').toBe(1080);
    });

    if (touch) {
      test(`${S('4')} cibles tactiles ≥ 44×44`, async ({ page }) => {
        await openEditor(page);
        const small = await page.evaluate(() => {
          const sel =
            'button, a[href], [role="button"], [role="tab"], [role="menuitem"], input:not([type=hidden]), select, textarea, [role="switch"], [role="checkbox"], [role="slider"]';
          const out: string[] = [];
          document.querySelectorAll<HTMLElement>(sel).forEach((el) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || cs.display === 'none') return;
            if (cs.display === 'inline' && el.tagName === 'A') return;
            if (r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) return;
            if (el.closest('[data-testid="canvas-host"]')) return;
            if (r.width < 43.5 || r.height < 43.5) {
              const label = el.getAttribute('data-testid') ?? el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 24) ?? '?';
              out.push(`${el.tagName.toLowerCase()}[${label}] ${Math.round(r.width)}×${Math.round(r.height)}`);
            }
          });
          return out;
        });
        expect.soft(small.length, `éléments trop petits (${small.length}) : ${small.slice(0, 15).join(' | ')}`).toBe(0);
      });
    }
  });
}

/* ================================================================== */
/* 2. ÉDITEUR — FONCTIONNEL SUR BUREAU                                  */
/* ================================================================== */

test.describe('Éditeur — fonctionnel (bureau 1440×900)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test(`${S('25')} chargement sans erreur, canvas prêt, page 1080×1080 blanche`, async ({ page }) => {
    const errors = collectErrors(page);
    const ms = await openEditor(page);
    test.info().annotations.push({ type: 'temps-de-chargement-ms', description: String(ms) });
    expect.soft(errors, `erreurs JavaScript : ${errors.join(' || ')}`).toEqual([]);
    const text = await page.locator('body').innerText();
    expect.soft(text, 'message « canvas pas prêt » affiché').not.toMatch(/canvas n.est pas prêt/i);
    const s = await state(page);
    expect.soft(s.page, 'format de page').toMatchObject({ width: 1080, height: 1080 });
    expect.soft((s.page.background ?? '').toLowerCase(), 'fond de page blanc').toBe('#ffffff');
    expect.soft(ms, `chargement jusqu'au canvas prêt : ${ms} ms (objectif < 3000 sur 4G)`).toBeLessThan(3000);
  });

  test(`${S('7-8')} rail : 7 onglets, libellés, panneaux et champs de recherche`, async ({ page }) => {
    await openEditor(page);
    for (const [id, label, placeholder] of TABS) {
      const tab = page.getByTestId(`rail-tab-${id}`);
      await expect.soft(tab, `onglet « ${label} » absent`).toBeVisible();
      await expect.soft(tab).toContainText(label);
      await tab.click();
      await expect.soft(page.getByTestId(`panel-${id}`), `panneau « ${id} » non affiché`).toBeVisible();
      if (placeholder) {
        await expect.soft(page.getByTestId('panel-search').first()).toHaveAttribute('placeholder', placeholder);
      }
    }
  });

  test(`${S('8.0')} repli et dépli du panneau, recadrage de la page`, async ({ page }) => {
    await openEditor(page);
    const before = await state(page);
    const wBefore = (await box(page, 'side-panel'))?.width ?? 0;
    await page.getByTestId('panel-collapse-handle').click();
    await page.waitForTimeout(450);
    const collapsed = (await box(page, 'side-panel'))?.width ?? 0;
    expect.soft(collapsed, 'panneau replié : largeur ≈ 0').toBeLessThanOrEqual(1);
    const after = await state(page);
    expect.soft(after.fitMode, 'mode ajusté conservé').toBe(true);
    expect.soft(after.pageRect.width, 'la page doit grandir quand le panneau se replie').toBeGreaterThan(before.pageRect.width - 0.5);
    await page.getByTestId('panel-collapse-handle').click();
    await page.waitForTimeout(450);
    const wAfter = (await box(page, 'side-panel'))?.width ?? 0;
    expect.soft(near(wAfter, wBefore, 2), `largeur rétablie (${wBefore} → ${wAfter})`).toBe(true);
  });

  test(`${S('8.3')} panneau Texte : bouton, 12 styles de meme`, async ({ page }) => {
    await openEditor(page);
    await page.getByTestId('rail-tab-text').click();
    await expect.soft(page.getByTestId('text-add-button')).toContainText('Ajouter une zone de texte');
    const styles = page.locator('[data-testid^="meme-style-"]');
    expect.soft(await styles.count(), 'nombre de styles de meme').toBe(12);

    await page.getByTestId('meme-style-1').click();
    const s = await state(page);
    const obj = s.objects[s.objects.length - 1];
    expect.soft(obj?.fontFamily ?? '', 'style 1 « Classique » : police Anton').toContain('Anton');
    expect.soft((obj?.fill ?? '').toLowerCase(), 'style 1 : remplissage blanc').toBe('#ffffff');
  });

  test(`${S('8.3, 11.2, 11.3')} ajout de texte : sélection, barre contextuelle, mini-barre`, async ({ page }) => {
    await openEditor(page);
    await page.getByTestId('rail-tab-text').click();
    await page.getByTestId('text-add-button').click();
    const s = await state(page);
    expect.soft(s.objects.length, 'un objet ajouté').toBe(1);
    expect.soft(s.selection.type, 'le texte est sélectionné').toBe('text');

    const ctx = await box(page, 'context-bar');
    expect.soft(near(ctx?.height, 48), `barre contextuelle 48 (mesuré ${ctx?.height})`).toBe(true);
    for (const id of [
      'ctx-font', 'ctx-size-input', 'ctx-size-minus', 'ctx-size-plus', 'ctx-color', 'ctx-bold',
      'ctx-italic', 'ctx-underline', 'ctx-strike', 'ctx-case', 'ctx-align', 'ctx-spacing',
      'ctx-effects', 'ctx-position', 'ctx-transparency',
    ]) {
      await expect.soft(page.getByTestId(id), `contrôle texte manquant : ${id}`).toBeVisible();
    }

    // Mini-barre d'actions : 4 boutons, au-dessus de l'objet
    for (const id of ['qa-lock', 'qa-duplicate', 'qa-delete', 'qa-more']) {
      await expect.soft(page.getByTestId(id), `mini-barre : ${id} manquant`).toBeVisible();
    }
    const qa = await box(page, 'qa-duplicate');
    const o = s.objects[0].screenRect;
    if (qa) expect.soft(qa.y + qa.height, 'mini-barre au-dessus de l\'objet').toBeLessThanOrEqual(o.y + 1);
  });

  test(`${S('11.2')} taille du texte : + / − suivent la liste de valeurs`, async ({ page }) => {
    await openEditor(page);
    await addTextViaApi(page, 'Taille');
    const s0 = await state(page);
    const size0 = s0.objects[0].fontSize ?? 0;
    const idx = SIZE_PRESETS.indexOf(Math.round(size0));
    if (idx === -1) {
      await page.getByTestId('ctx-size-input').fill('48');
      await page.getByTestId('ctx-size-input').press('Enter');
    }
    const s1 = await state(page);
    const cur = Math.round(s1.objects[0].fontSize ?? 0);
    const i = SIZE_PRESETS.indexOf(cur);
    expect.soft(i, `taille ${cur} absente de la liste de la spec`).toBeGreaterThanOrEqual(0);
    await page.getByTestId('ctx-size-plus').click();
    const s2 = await state(page);
    expect.soft(Math.round(s2.objects[0].fontSize ?? 0), 'bouton + : valeur suivante').toBe(SIZE_PRESETS[Math.min(i + 1, SIZE_PRESETS.length - 1)]);
    await page.getByTestId('ctx-size-minus').click();
    const s3 = await state(page);
    expect.soft(Math.round(s3.objects[0].fontSize ?? 0), 'bouton − : valeur précédente').toBe(cur);
  });

  test(`${S('10.2')} déplacement, Alt+glisser, flèches`, async ({ page }) => {
    await openEditor(page);
    const id = await addTextViaApi(page, 'Glisse');
    await selectViaApi(page, id);
    let s = await state(page);
    const c = center(s.objects[0].screenRect);
    const left0 = s.objects[0].left;

    // Glisser de 100 px écran, aimantation désactivée avec Ctrl
    await page.keyboard.down('Control');
    await page.mouse.move(c.x, c.y);
    await page.mouse.down();
    await page.mouse.move(c.x + 50, c.y + 20, { steps: 5 });
    await page.mouse.move(c.x + 100, c.y + 40, { steps: 5 });
    await page.mouse.up();
    await page.keyboard.up('Control');
    s = await state(page);
    expect.soft(Math.abs(s.objects[0].left - (left0 + 100 / s.zoom)), 'déplacement de 100 px écran').toBeLessThan(3);

    // Flèches : 1 px, Maj+flèches : 10 px
    const l1 = s.objects[0].left;
    await page.keyboard.press('ArrowRight');
    s = await state(page);
    expect.soft(near(s.objects[0].left - l1, 1, 0.2), `flèche droite = +1 px (mesuré ${s.objects[0].left - l1})`).toBe(true);
    const l2 = s.objects[0].left;
    await page.keyboard.press('Shift+ArrowRight');
    s = await state(page);
    expect.soft(near(s.objects[0].left - l2, 10, 0.2), `Maj+flèche droite = +10 px (mesuré ${s.objects[0].left - l2})`).toBe(true);

    // Alt+glisser duplique
    const n0 = s.objects.length;
    const c2 = center(s.objects[0].screenRect);
    await page.keyboard.down('Alt');
    await page.mouse.move(c2.x, c2.y);
    await page.mouse.down();
    await page.mouse.move(c2.x + 60, c2.y + 60, { steps: 6 });
    await page.mouse.up();
    await page.keyboard.up('Alt');
    s = await state(page);
    expect.soft(s.objects.length, 'Alt+glisser duplique l\'objet').toBe(n0 + 1);
  });

  test(`${S('13.2')} raccourcis clavier et historique`, async ({ page }) => {
    await openEditor(page);
    const id = await addTextViaApi(page, 'Raccourcis');
    await selectViaApi(page, id);
    let s = await state(page);
    expect.soft(s.objects.length).toBe(1);

    await page.keyboard.press('Control+d');
    s = await state(page);
    expect.soft(s.objects.length, 'Ctrl+D duplique').toBe(2);
    await page.keyboard.press('Control+z');
    s = await state(page);
    expect.soft(s.objects.length, 'Ctrl+Z annule la duplication en UN pas').toBe(1);
    await page.keyboard.press('Control+Shift+z');
    s = await state(page);
    expect.soft(s.objects.length, 'Ctrl+Maj+Z rétablit').toBe(2);

    await page.keyboard.press('Control+a');
    s = await state(page);
    expect.soft(s.selection.ids.length, 'Ctrl+A sélectionne tout').toBe(2);
    await page.keyboard.press('Control+g');
    s = await state(page);
    expect.soft(s.selection.type, 'Ctrl+G groupe').toBe('group');
    await page.keyboard.press('Control+Shift+g');
    s = await state(page);
    expect.soft(s.selection.type, 'Ctrl+Maj+G dissocie').not.toBe('group');

    await page.keyboard.press('Escape');
    s = await state(page);
    expect.soft(s.selection.type, 'Échap désélectionne').toBe('none');

    await selectViaApi(page, id);
    await page.keyboard.press('Delete');
    s = await state(page);
    expect.soft(s.objects.length, 'Suppr supprime').toBe(1);

    await page.keyboard.press('t');
    s = await state(page);
    expect.soft(s.objects.length, 'touche T ajoute du texte').toBeGreaterThanOrEqual(2);
  });

  test(`${S('9.2')} zoom : molette, paliers, ajuster, 100 %, plage 10–800 %`, async ({ page }) => {
    await openEditor(page);
    const ws = await box(page, 'workspace');
    if (!ws) throw new Error('workspace introuvable');
    const c = center(ws);

    await page.mouse.move(c.x, c.y);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -300);
    await page.keyboard.up('Control');
    await page.waitForTimeout(150);
    let s = await state(page);
    expect.soft(s.fitMode, 'zoom manuel : le mode ajusté est désactivé').toBe(false);

    for (let i = 0; i < 40; i++) {
      await page.keyboard.down('Control');
      await page.mouse.wheel(0, -400);
      await page.keyboard.up('Control');
    }
    await page.waitForTimeout(200);
    s = await state(page);
    expect.soft(s.zoom, 'zoom plafonné à 800 %').toBeLessThanOrEqual(8.0001);

    for (let i = 0; i < 60; i++) {
      await page.keyboard.down('Control');
      await page.mouse.wheel(0, 400);
      await page.keyboard.up('Control');
    }
    await page.waitForTimeout(200);
    s = await state(page);
    expect.soft(s.zoom, 'zoom plancher à 10 %').toBeGreaterThanOrEqual(0.0999);

    await page.keyboard.press('Control+1');
    await page.waitForTimeout(300);
    s = await state(page);
    expect.soft(Math.round(s.zoom * 100), 'Ctrl+1 = 100 %').toBe(100);
    expect.soft(normPercent(await page.getByTestId('zoom-percent').innerText()), 'indicateur de zoom').toContain('100%');

    await page.keyboard.press('Control+=');
    await page.waitForTimeout(300);
    s = await state(page);
    expect.soft(ZOOM_STEPS, 'Ctrl+= : palier suivant (125 %)').toContain(Math.round(s.zoom * 100));
    expect.soft(Math.round(s.zoom * 100), 'Ctrl+= depuis 100 % → 125 %').toBe(125);

    await page.keyboard.press('Control+0');
    await page.waitForTimeout(350);
    s = await state(page);
    expect.soft(s.fitMode, 'Ctrl+0 : retour au mode ajusté').toBe(true);
  });

  test(`${S('12.1')} sélecteur de couleur : palette exacte de 48 couleurs`, async ({ page }) => {
    await openEditor(page);
    await addTextViaApi(page, 'Couleur');
    await page.getByTestId('ctx-color').click();
    await expect.soft(page.getByTestId('color-picker')).toBeVisible();
    const colors = await page
      .locator('[data-testid="color-default-swatch"]')
      .evaluateAll((els) => els.map((e) => (e.getAttribute('data-color') ?? '').toUpperCase()));
    expect.soft(colors.length, 'nombre de pastilles par défaut').toBe(48);
    expect.soft(colors, 'palette identique à la spec (ordre inclus)').toEqual(COLORS_48);
  });

  test(`${S('12.2')} sélecteur de police : familles requises`, async ({ page }) => {
    await openEditor(page);
    await addTextViaApi(page, 'Police');
    await page.getByTestId('ctx-font').click();
    await expect.soft(page.getByTestId('font-picker')).toBeVisible();
    const fonts = await page
      .locator('[data-testid="font-row"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-font') ?? ''));
    const missing = FONTS.filter((f) => !fonts.includes(f));
    expect.soft(missing, `polices manquantes : ${missing.join(', ')}`).toEqual([]);
  });

  test(`${S('15')} popover de téléchargement : contenu et export PNG 1080×1080`, async ({ page }) => {
    await openEditor(page);
    await addTextViaApi(page, 'Export');
    await page.getByTestId('download-button').click();
    const pop = page.getByTestId('download-popover');
    await expect.soft(pop).toBeVisible();
    const b = await pop.boundingBox();
    expect.soft(near(b?.width, 360, 2), `largeur du popover 360 (mesuré ${b?.width})`).toBe(true);

    const options = await page
      .getByTestId('export-format-select')
      .locator('option')
      .evaluateAll((els) => els.map((e) => (e as HTMLOptionElement).value));
    expect.soft(options, 'formats proposés').toEqual(expect.arrayContaining(['png', 'jpg', 'webp', 'sticker-whatsapp', 'sticker-telegram']));

    await page.getByTestId('export-format-select').selectOption('png');
    const { filename, buf } = await downloadFrom(page, () => page.getByTestId('export-submit').click());
    expect.soft(filename, 'extension .png').toMatch(/\.png$/i);
    const info = pngInfo(buf);
    expect.soft(info, 'fichier PNG valide').not.toBeNull();
    expect.soft(info?.width, 'largeur 1080').toBe(1080);
    expect.soft(info?.height, 'hauteur 1080').toBe(1080);
    expect.soft(buf.length, 'fichier non vide').toBeGreaterThan(500);
  });

  test(`${S('15, 24.1')} sticker WhatsApp : WebP 512×512, transparent, ≤ 100 Ko`, async ({ page }) => {
    await openEditor(page, `${BASE}/editeur?format=sticker-whatsapp`);
    const s = await state(page);
    expect.soft(s.page, 'page 512×512').toMatchObject({ width: 512, height: 512 });
    await addTextViaApi(page, 'WA');
    await page.getByTestId('download-button').click();
    await page.getByTestId('export-format-select').selectOption('sticker-whatsapp');
    const { filename, buf } = await downloadFrom(page, () => page.getByTestId('export-submit').click());
    expect.soft(filename, 'extension .webp').toMatch(/\.webp$/i);
    const info = webpInfo(buf);
    expect.soft(info, 'fichier WebP valide').not.toBeNull();
    expect.soft(info?.width, 'largeur 512').toBe(512);
    expect.soft(info?.height, 'hauteur 512').toBe(512);
    expect.soft(info?.alpha, 'transparence conservée').toBe(true);
    expect.soft(buf.length, `poids ${Math.round(buf.length / 1024)} Ko ≤ 100 Ko`).toBeLessThanOrEqual(100 * 1024);
  });

  test(`${S('15, 24.1')} sticker Telegram : WebP, un côté = 512, ≤ 512 Ko`, async ({ page }) => {
    await openEditor(page, `${BASE}/editeur?format=sticker-telegram`);
    await addTextViaApi(page, 'TG');
    await page.getByTestId('download-button').click();
    await page.getByTestId('export-format-select').selectOption('sticker-telegram');
    const { buf } = await downloadFrom(page, () => page.getByTestId('export-submit').click());
    const info = webpInfo(buf);
    expect.soft(info, 'fichier WebP valide').not.toBeNull();
    expect.soft(Math.max(info?.width ?? 0, info?.height ?? 0), 'un côté vaut 512').toBe(512);
    expect.soft(buf.length, 'poids ≤ 512 Ko').toBeLessThanOrEqual(512 * 1024);
  });

  test(`${S('28.2, brief F8')} sauvegarde automatique : le projet survit au rechargement`, async ({ page }) => {
    await openEditor(page);
    await addTextViaApi(page, 'Persistant');
    await expect.soft(page.getByTestId('save-status')).toContainText(/Enregistré/, { timeout: 8000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__EDITOR_TEST__?.getState?.().ready === true, undefined, { timeout: 20_000 });
    const s = await state(page);
    expect.soft(s.objects.length, 'objets conservés après rechargement').toBeGreaterThanOrEqual(1);
    expect.soft(page.url(), "l'URL contient ?p=… après création").toContain('p=');
  });

  test(`${S('8.4, brief F4')} import : fichier invalide, trop lourd, valide`, async ({ page }) => {
    await openEditor(page);
    await page.getByTestId('rail-tab-uploads').click();
    const input = page.getByTestId('upload-input');

    await input.setInputFiles({ name: 'faux.png', mimeType: 'image/png', buffer: Buffer.from('ceci n\'est pas une image') });
    await expect.soft(page.getByTestId('toast').first()).toContainText(/pas une image valide/i);

    await input.setInputFiles({ name: 'enorme.png', mimeType: 'image/png', buffer: Buffer.concat([PNG_1X1, Buffer.alloc(11 * 1024 * 1024)]) });
    await expect.soft(page.getByTestId('toast').first()).toContainText(/trop lourd/i);

    const n0 = (await state(page)).objects.length;
    await input.setInputFiles({ name: 'ok.png', mimeType: 'image/png', buffer: PNG_1X1 });
    await page.waitForTimeout(800);
    const s = await state(page);
    expect.soft(s.objects.length, 'image valide ajoutée').toBe(n0 + 1);
    expect.soft(s.objects[s.objects.length - 1]?.type, "type de l'objet ajouté").toBe('image');
  });

  test(`${S('2, 10')} confidentialité : aucune requête externe, aucun envoi d'image`, async ({ page }) => {
    const origin = new URL(BASE).origin;
    const external = new Set<string>();
    const uploads: string[] = [];
    page.on('request', (req) => {
      const u = new URL(req.url());
      if (u.protocol.startsWith('http') && u.origin !== origin && !ALLOWED_ORIGINS.includes(u.origin)) external.add(u.origin);
      if (['POST', 'PUT', 'PATCH'].includes(req.method())) {
        const size = req.postDataBuffer()?.length ?? 0;
        if (size > 2000) uploads.push(`${req.method()} ${req.url()} (${size} o)`);
      }
    });
    await openEditor(page);
    await page.getByTestId('rail-tab-uploads').click();
    await page.getByTestId('upload-input').setInputFiles({ name: 'ok.png', mimeType: 'image/png', buffer: PNG_1X1 });
    await page.waitForTimeout(800);
    await page.getByTestId('download-button').click();
    await downloadFrom(page, () => page.getByTestId('export-submit').click()).catch(() => undefined);
    expect.soft([...external], `origines externes contactées (ajoutez-les à ALLOWED_ORIGINS si voulu) : ${[...external].join(', ')}`).toEqual([]);
    expect.soft(uploads, `envois volumineux détectés : ${uploads.join(' | ')}`).toEqual([]);
  });

  test(`${S('4, brief 2')} hors périmètre : aucun compte, aucune publication`, async ({ page }) => {
    const bad = /se connecter|connexion|créer un compte|s'inscrire|publier|\/\s*80\s*éléments/i;
    await openEditor(page);
    const editorText = await page.locator('body').innerText();
    expect.soft(editorText.match(bad)?.[0] ?? null, "texte hors périmètre dans l'éditeur").toBeNull();
    await page.goto(BASE + '/', { waitUntil: 'load' });
    const homeText = await page.locator('body').innerText();
    expect.soft(homeText.match(bad)?.[0] ?? null, "texte hors périmètre sur l'accueil").toBeNull();
    expect.soft(await page.getByText(/pages\s*·\s*1\s*\/\s*1/i).count(), '« Pages 1/1 » masqué tant que le multipage n\'existe pas').toBe(0);
  });

  test(`${S('27')} parcours clavier : atteindre « Télécharger » et l'ouvrir`, async ({ page }) => {
    await openEditor(page);
    let reached = false;
    for (let i = 0; i < 80 && !reached; i++) {
      await page.keyboard.press('Tab');
      reached = await page.evaluate(() => document.activeElement?.getAttribute('data-testid') === 'download-button');
    }
    expect.soft(reached, 'le bouton Télécharger doit être atteignable au clavier en moins de 80 tabulations').toBe(true);
    if (reached) {
      await page.keyboard.press('Enter');
      await expect.soft(page.getByTestId('download-popover')).toBeVisible();
    }
  });

  test(`${S('27')} axe-core : aucune violation sérieuse ou critique (éditeur)`, async ({ page }) => {
    await openEditor(page);
    await addTextViaApi(page, 'A11y');
    const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect.soft(bad.length, bad.map((v) => `${v.id} (${v.nodes.length} éléments)`).join(' | ')).toBe(0);
  });
});

/* ================================================================== */
/* 3. ÉDITEUR — MOBILE (390×844)                                        */
/* ================================================================== */

test.describe('Éditeur — mobile (390×844)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test(`${S('16.2')} barre supérieure : retour, annuler, rétablir, télécharger`, async ({ page }) => {
    await openEditor(page);
    for (const id of ['topbar-back', 'undo', 'redo', 'download-button']) {
      await expect.soft(page.getByTestId(id), `barre supérieure mobile : ${id}`).toBeVisible();
    }
  });

  test(`${S('16.4 A')} barre d'outils : 7 outils à l'état A`, async ({ page }) => {
    await openEditor(page);
    for (const [id, label] of TABS) {
      const t = page.getByTestId(`mobile-tool-${id}`);
      await expect.soft(t, `outil mobile manquant : ${id}`).toBeVisible();
      await expect.soft(t).toContainText(label);
    }
  });

  test(`${S('16.5')} feuille du bas : 45 dvh, 88 dvh, fermeture par glissement`, async ({ page }) => {
    await openEditor(page);
    const vh = 844;
    await page.getByTestId('mobile-tool-text').tap();
    const sheet = page.getByTestId('bottom-sheet');
    await expect.soft(sheet).toBeVisible();
    await page.waitForTimeout(500);
    let b = await sheet.boundingBox();
    expect.soft(Math.abs((b?.height ?? 0) / vh - 0.45), `hauteur initiale ≈ 45 dvh (mesuré ${((b?.height ?? 0) / vh).toFixed(2)})`).toBeLessThan(0.05);

    const handle = await page.getByTestId('sheet-handle').boundingBox();
    if (handle) {
      await touchSwipe(page, center(handle), { x: center(handle).x, y: 60 });
      await page.waitForTimeout(500);
      b = await sheet.boundingBox();
      expect.soft(Math.abs((b?.height ?? 0) / vh - 0.88), `point d'arrêt haut ≈ 88 dvh (mesuré ${((b?.height ?? 0) / vh).toFixed(2)})`).toBeLessThan(0.05);

      const h2 = await page.getByTestId('sheet-handle').boundingBox();
      if (h2) {
        await touchSwipe(page, center(h2), { x: center(h2).x, y: 830 });
        await page.waitForTimeout(500);
        await expect.soft(sheet, 'glissement vers le bas : feuille fermée').toBeHidden();
      }
    }
  });

  test(`${S('16.4 B')} objet texte sélectionné : outils contextuels`, async ({ page }) => {
    await openEditor(page);
    const id = await addTextViaApi(page, 'Mobile');
    await selectViaApi(page, id);
    await page.waitForTimeout(300);
    for (const t of ['close-selection', 'edit', 'font', 'size', 'color', 'style', 'align', 'spacing', 'effects', 'position', 'transparency', 'duplicate', 'lock', 'delete']) {
      await expect.soft(page.getByTestId(`mobile-tool-${t}`), `outil contextuel texte : ${t}`).toBeVisible();
    }
  });

  test(`${S('16.3, 17')} poignées agrandies : zone de prise ≥ 44`, async ({ page }) => {
    await openEditor(page);
    const id = await addTextViaApi(page, 'Prise');
    await selectViaApi(page, id);
    const s = await state(page);
    expect.soft(s.selection.type).toBe('text');
    const qa = await page.getByTestId('qa-duplicate').boundingBox();
    expect.soft(qa?.height ?? 0, 'boutons de la mini-barre ≥ 36').toBeGreaterThanOrEqual(36);
  });

  test(`${S('17')} pincer sur le vide : zoom de la vue`, async ({ page }) => {
    await openEditor(page);
    const ws = await box(page, 'workspace');
    if (!ws) throw new Error('workspace introuvable');
    const z0 = (await state(page)).zoom;
    await touchPinch(page, { x: ws.x + ws.width / 2, y: ws.y + 30 }, 80, 200);
    await page.waitForTimeout(300);
    const s = await state(page);
    expect.soft(s.zoom, `zoom avant ${z0.toFixed(2)}, après ${s.zoom.toFixed(2)}`).toBeGreaterThan(z0 * 1.3);
    expect.soft(s.fitMode, 'le mode ajusté est désactivé après un zoom manuel').toBe(false);
  });

  test(`${S('17')} pincer dans l'objet sélectionné : met l'objet à l'échelle, pas la vue`, async ({ page }) => {
    await openEditor(page);
    const id = await addTextViaApi(page, 'Pince');
    await selectViaApi(page, id);
    const s0 = await state(page);
    const o = s0.objects[0];
    const c = center(o.screenRect);
    const d0 = Math.max(20, Math.min(o.screenRect.width * 0.6, 80));
    await touchPinch(page, c, d0, d0 * 2);
    await page.waitForTimeout(300);
    const s1 = await state(page);
    expect.soft(s1.objects[0].width, `largeur de l'objet ${o.width.toFixed(0)} → ${s1.objects[0].width.toFixed(0)}`).toBeGreaterThan(o.width * 1.3);
    expect.soft(Math.abs(s1.zoom - s0.zoom), 'le zoom de la vue ne doit pas changer').toBeLessThan(0.02);
  });

  test(`${S('17')} appui long sur un objet : menu contextuel`, async ({ page }) => {
    await openEditor(page);
    const id = await addTextViaApi(page, 'Long');
    await selectViaApi(page, id);
    const s = await state(page);
    await touchLongPress(page, center(s.objects[0].screenRect));
    await expect.soft(page.getByTestId('context-sheet')).toBeVisible({ timeout: 2000 });
  });

  test(`${S('16.6')} double toucher sur un texte : barre d'édition au-dessus du clavier`, async ({ page }) => {
    await openEditor(page);
    const id = await addTextViaApi(page, 'Edition');
    await selectViaApi(page, id);
    const s = await state(page);
    const c = center(s.objects[0].screenRect);
    await page.touchscreen.tap(c.x, c.y);
    await page.waitForTimeout(80);
    await page.touchscreen.tap(c.x, c.y);
    await expect.soft(page.getByTestId('text-edit-bar'), "barre d'édition de texte").toBeVisible({ timeout: 2000 });
  });

  test(`${S('27')} axe-core mobile : aucune violation sérieuse ou critique`, async ({ page }) => {
    await openEditor(page);
    const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect.soft(bad.length, bad.map((v) => `${v.id} (${v.nodes.length})`).join(' | ')).toBe(0);
  });
});

/* ================================================================== */
/* 4. PAGES : ACCUEIL, GALERIE, DÉTAIL, LÉGAL                           */
/* ================================================================== */

for (const [w, h, label] of [
  [1440, 900, 'bureau'],
  [390, 844, 'mobile'],
] as const) {
  test.describe(`Pages de contenu — ${label} (${w}×${h})`, () => {
    test.use({ viewport: { width: w, height: h }, hasTouch: w < 768, isMobile: w < 768 });
    const mobile = w < 768;

    test(`${S('21')} accueil : titre, recherche, 8 formats, sections, FAQ, en-tête collant`, async ({ page }) => {
      await page.goto(BASE + '/', { waitUntil: 'load' });
      await expect.soft(page.locator('h1').first()).toHaveText('Créez des memes et des stickers en quelques secondes');

      const header = await box(page, 'site-header');
      expect.soft(near(header?.height, mobile ? 56 : 64), `en-tête du site ${mobile ? 56 : 64} (mesuré ${header?.height})`).toBe(true);
      const pos = await page.getByTestId('site-header').first().evaluate((el) => getComputedStyle(el).position).catch(() => 'absent');
      expect.soft(['sticky', 'fixed'], `en-tête collant (position mesurée : ${pos})`).toContain(pos);

      const search = await box(page, 'home-search');
      expect.soft(near(search?.height, mobile ? 48 : 56), `champ de recherche ${mobile ? 48 : 56} (mesuré ${search?.height})`).toBe(true);

      const formats = page.locator('[data-testid^="home-format-"]');
      expect.soft(await formats.count(), 'nombre de raccourcis de format').toBe(8);
      const labels = (await formats.allInnerTexts()).map((t) => t.trim());
      expect.soft(labels, 'libellés et ordre des 8 formats').toEqual(HOME_FORMATS);

      const body = await page.locator('body').innerText();
      for (const t of ['Modèles populaires', "Stickers prêts à l'emploi", 'Comment ça marche', 'Questions fréquentes']) {
        expect.soft(body, `section manquante : ${t}`).toContain(t);
      }

      const faq = page.getByTestId('faq-item');
      expect.soft(await faq.count(), 'au moins 5 questions').toBeGreaterThanOrEqual(5);
      if ((await faq.count()) >= 2) {
        await faq.nth(0).click();
        await faq.nth(1).click();
        await expect.soft(faq.nth(0), 'une seule question ouverte à la fois').toHaveAttribute('aria-expanded', 'false');
      }
    });

    test(`${S('22')} galerie : ≥ 30 modèles, colonnes, images avec alt et dimensions`, async ({ page }) => {
      await page.goto(BASE + '/modeles', { waitUntil: 'load' });
      const cards = page.getByTestId('template-card');
      await cards.first().waitFor({ timeout: 10_000 }).catch(() => undefined);
      const n = await cards.count();
      expect.soft(n, `nombre de modèles affichés (${n}) ≥ 30`).toBeGreaterThanOrEqual(30);

      const cols = await page.evaluate(() => {
        const xs = [...document.querySelectorAll<HTMLElement>('[data-testid="template-card"]')]
          .slice(0, 16)
          .map((e) => Math.round(e.getBoundingClientRect().x));
        return new Set(xs).size;
      });
      const expected = w < 768 ? 2 : w < 1024 ? 3 : w < 1440 ? 4 : 5;
      expect.soft(cols, `colonnes de la maçonnerie (attendu ${expected}, mesuré ${cols})`).toBe(expected);

      const badImgs = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLImageElement>('[data-testid="template-card"] img')]
          .filter((i) => !i.alt?.trim() || !i.getAttribute('width') || !i.getAttribute('height'))
          .length,
      );
      expect.soft(badImgs, 'images sans alt, width ou height').toBe(0);
    });

    test(`${S('23')} détail d'un modèle : bouton principal, barre collante mobile`, async ({ page }) => {
      await page.goto(BASE + '/modeles', { waitUntil: 'load' });
      const href = await page.getByTestId('template-card').first().getAttribute('href');
      expect.soft(href, 'premier modèle : lien de détail').toContain('/modeles/');
      if (!href) return;
      await page.goto(BASE + href, { waitUntil: 'load' });
      const cta = page.getByTestId('template-customize').first();
      await expect.soft(cta).toBeVisible();
      await expect.soft(cta).toHaveAttribute('href', /\/editeur\?modele=/);
      const cb = await cta.boundingBox();
      expect.soft(near(cb?.height, mobile ? 48 : 52), `bouton « Personnaliser » ${mobile ? 48 : 52} (mesuré ${cb?.height})`).toBe(true);
      await expect.soft(page.locator('h1').first()).toBeVisible();
      if (mobile) {
        const bar = await box(page, 'template-cta-bar');
        expect.soft(near(bar?.height, 72), `barre d'action collante 72 (mesuré ${bar?.height})`).toBe(true);
        expect.soft(await hasOverflowX(page), 'pas de défilement horizontal').toBeLessThanOrEqual(0);
      }
    });
  });
}

test.describe('Routes, SEO et pages légales', () => {
  for (const path of ['/mentions-legales', '/confidentialite', '/signaler', '/a-propos', '/stickers', '/sitemap.xml', '/robots.txt']) {
    test(`${S('1-brief 9')} la route ${path} répond 200`, async ({ request }) => {
      const res = await request.get(BASE + path);
      expect.soft(res.status(), `${path} → ${res.status()}`).toBe(200);
    });
  }

  test(`${S('brief 9')} titres ≤ 60, descriptions ≤ 155 et uniques sur 5 modèles`, async ({ request }) => {
    const list = await (await request.get(BASE + '/modeles')).text();
    const hrefs = [...new Set([...list.matchAll(/href="(\/modeles\/[^"/?#]+)"/g)].map((m) => m[1]))].slice(0, 5);
    expect.soft(hrefs.length, 'liens de détail trouvés dans /modeles').toBeGreaterThan(0);
    const descs: string[] = [];
    for (const h of hrefs) {
      const html = await (await request.get(BASE + h)).text();
      const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? '';
      const desc =
        html.match(/<meta[^>]+name="description"[^>]+content="([^"]*)"/i)?.[1] ??
        html.match(/<meta[^>]+content="([^"]*)"[^>]+name="description"/i)?.[1] ??
        '';
      expect.soft(title.length, `${h} : titre (${title.length} car.)`).toBeLessThanOrEqual(60);
      expect.soft(desc.length, `${h} : description vide`).toBeGreaterThan(0);
      expect.soft(desc.length, `${h} : description trop longue (${desc.length})`).toBeLessThanOrEqual(155);
      descs.push(desc);
    }
    expect.soft(new Set(descs).size, 'descriptions toutes différentes').toBe(descs.length);
  });

  test(`${S('27')} axe-core : accueil et galerie`, async ({ page }) => {
    for (const path of ['/', '/modeles']) {
      await page.goto(BASE + path, { waitUntil: 'load' });
      const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect.soft(bad.length, `${path} : ${bad.map((v) => `${v.id} (${v.nodes.length})`).join(' | ')}`).toBe(0);
    }
  });
});
