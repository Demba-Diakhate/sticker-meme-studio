import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/**
 * Viewports obligatoires de `UI_SPEC.md` §29.2. `mobile` indique les largeurs
 * où les gestes tactiles (pointer coarse) sont attendus et où les cibles
 * doivent mesurer au moins 44 × 44.
 */
export type MandatoryViewport = {
  name: string;
  width: number;
  height: number;
  mobile: boolean;
};

export const MANDATORY_VIEWPORTS: readonly MandatoryViewport[] = [
  { name: '320x568', width: 320, height: 568, mobile: true },
  { name: '360x740', width: 360, height: 740, mobile: true },
  { name: '390x844', width: 390, height: 844, mobile: true },
  { name: '412x915', width: 412, height: 915, mobile: true },
  { name: '430x932', width: 430, height: 932, mobile: true },
  { name: '768x1024', width: 768, height: 1024, mobile: false },
  { name: '820x1180', width: 820, height: 1180, mobile: false },
  { name: '1024x768', width: 1024, height: 768, mobile: false },
  { name: '1280x800', width: 1280, height: 800, mobile: false },
  { name: '1440x900', width: 1440, height: 900, mobile: false },
  { name: '1920x1080', width: 1920, height: 1080, mobile: false },
  { name: '2560x1440', width: 2560, height: 1440, mobile: false },
  { name: '844x390', width: 844, height: 390, mobile: true },
  { name: '667x375', width: 667, height: 375, mobile: true },
] as const;

/**
 * Neutralise l'indicateur de développement Next.js (hors sujet en QA) et
 * attend le chargement des polices pour stabiliser les captures.
 */
export async function prepareForQa(page: Page): Promise<void> {
  await page
    .addStyleTag({
      content:
        'nextjs-portal, [data-nextjs-toast], [data-next-badge-root] { display: none !important; }',
    })
    .catch(() => undefined);
  await page
    .evaluate(async () => {
      await (document as Document & { fonts?: FontFaceSet }).fonts?.ready;
    })
    .catch(() => undefined);
}

/**
 * Vérifie qu'aucune violation axe-core de niveau sérieux ou critique ne reste.
 * Les violations mineures/modérées sont journalisées mais ne bloquent pas.
 */
export async function expectNoSeriousA11yViolations(
  page: Page,
  context: string
): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  const serious = results.violations.filter(
    (violation) => violation.impact === 'serious' || violation.impact === 'critical'
  );

  if (results.violations.length > 0) {
    // Journalise toutes les violations, y compris mineures, pour le rapport.
    for (const violation of results.violations) {
      console.log(`[a11y] ${context} — ${violation.id} (${violation.impact}) : ${violation.help}`);
      for (const node of violation.nodes.slice(0, 10)) {
        console.log(`[a11y]   cible: ${node.target.join(' ')}`);
        console.log(`[a11y]   html: ${node.html.slice(0, 220)}`);
        console.log(`[a11y]   détail: ${node.failureSummary?.replace(/\n/g, ' ')}`);
      }
    }
  }

  expect(
    serious.map((violation) => `${violation.id} (${violation.impact}) : ${violation.help}`),
    `${context} : violations axe-core sérieuses ou critiques`
  ).toEqual([]);
}

/**
 * Liste les zones interactives visibles trop petites pour un doigt.
 * Les liens en ligne (dans un paragraphe) sont exclus : WCAG 2.5.8 les
 * dispense explicitement et la spec vise les contrôles d'interface.
 */
export async function findSmallTouchTargets(page: Page): Promise<
  Array<{ tag: string; label: string; width: number; height: number }>
> {
  return page.evaluate(() => {
    const selector = 'button, [role="button"], input:not([type="hidden"]), select, a[href]';
    const elements = Array.from(document.querySelectorAll<HTMLElement>(selector));
    return elements
      .filter((element) => {
        const style = window.getComputedStyle(element);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
        if (Number(style.opacity) === 0) return false;
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return false;
        // Liens en ligne : exemptés par WCAG 2.5.8.
        if (
          element.tagName === 'A' &&
          element.closest('p, li, figcaption, nav[aria-label="Fil d’Ariane"]')
        ) {
          return false;
        }
        return rect.width < 44 || rect.height < 44;
      })
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          tag: element.tagName.toLowerCase(),
          label:
            element.getAttribute('aria-label')?.trim() ||
            (element.textContent ?? '').trim().slice(0, 40) ||
            element.getAttribute('title') ||
            '(sans libellé)',
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        };
      });
  });
}
