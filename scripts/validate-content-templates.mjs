/**
 * Valide le catalogue statique de modèles (brief §10).
 * Exécuté par `npm run build` : le build échoue si un modèle n'a pas de
 * licence documentée dans content/templates.json ET content/LICENSES.md,
 * si son image est absente, ou si titre/description sortent des bornes UI_SPEC.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];

function check(condition, message) {
  if (!condition) errors.push(message);
}

const templatesPath = join(ROOT, 'content', 'templates.json');
const licensesPath = join(ROOT, 'content', 'LICENSES.md');

check(existsSync(templatesPath), 'content/templates.json introuvable.');
check(existsSync(licensesPath), 'content/LICENSES.md introuvable.');

let templates = [];
let licensesText = '';
if (existsSync(templatesPath)) {
  try {
    templates = JSON.parse(readFileSync(templatesPath, 'utf8'));
  } catch {
    errors.push('content/templates.json n’est pas un JSON valide.');
  }
}
if (existsSync(licensesPath)) {
  licensesText = readFileSync(licensesPath, 'utf8');
}

check(Array.isArray(templates), 'content/templates.json doit contenir un tableau.');
check(templates.length >= 30, `Au moins 30 modèles requis, ${templates.length} présents.`);

const slugs = new Set();
const titles = new Set();
const descriptions = new Set();
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

for (const template of templates) {
  const label = template?.slug ?? '(sans slug)';
  check(typeof template === 'object' && template !== null, `Modèle ${label} : objet invalide.`);
  if (!template) continue;
  check(slugPattern.test(template.slug ?? ''), `Modèle ${label} : slug invalide.`);
  check(!slugs.has(template.slug), `Modèle ${label} : slug en double.`);
  slugs.add(template.slug);

  check(
    typeof template.title === 'string' && template.title.trim().length > 0 && template.title.length <= 60,
    `Modèle ${label} : titre manquant ou > 60 caractères.`,
  );
  check(!titles.has(template.title), `Modèle ${label} : titre en double.`);
  titles.add(template.title);

  check(
    typeof template.description === 'string' &&
      template.description.trim().length > 0 &&
      template.description.length <= 155,
    `Modèle ${label} : description manquante, vide ou > 155 caractères.`,
  );
  check(!descriptions.has(template.description), `Modèle ${label} : description en double.`);
  descriptions.add(template.description);

  check(
    template.type === 'meme' || template.type === 'sticker',
    `Modèle ${label} : type invalide (meme ou sticker attendu).`,
  );
  check(
    typeof template.categorySlug === 'string' && slugPattern.test(template.categorySlug),
    `Modèle ${label} : categorySlug invalide.`,
  );
  check(
    typeof template.categoryName === 'string' && template.categoryName.trim().length > 0,
    `Modèle ${label} : categoryName manquant.`,
  );
  check(
    Number.isInteger(template.width) && template.width >= 50 && template.width <= 4096,
    `Modèle ${label} : width invalide.`,
  );
  check(
    Number.isInteger(template.height) && template.height >= 50 && template.height <= 4096,
    `Modèle ${label} : height invalide.`,
  );

  // Licence documentée : dans le JSON et dans LICENSES.md (brief §10).
  check(
    typeof template.license === 'string' && template.license.trim().length > 0,
    `Modèle ${label} : licence manquante dans templates.json.`,
  );
  if (typeof template.license === 'string' && template.license.trim()) {
    check(
      licensesText.includes(template.slug),
      `Modèle ${label} : absent de content/LICENSES.md.`,
    );
    check(
      licensesText.includes(template.license.trim()),
      `Modèle ${label} : licence « ${template.license} » non documentée dans LICENSES.md.`,
    );
  }

  // Image présente et cohérente avec les dimensions déclarées.
  const image = template.image;
  check(
    typeof image === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:svg|png|webp|jpg)$/.test(image),
    `Modèle ${label} : image invalide.`,
  );
  if (typeof image === 'string') {
    const imagePath = join(ROOT, 'public', 'templates', image);
    check(existsSync(imagePath), `Modèle ${label} : image ${image} introuvable dans public/templates/.`);
    if (existsSync(imagePath) && image.endsWith('.svg')) {
      const svg = readFileSync(imagePath, 'utf8');
      check(
        svg.includes(`width="${template.width}"`) && svg.includes(`height="${template.height}"`),
        `Modèle ${label} : dimensions SVG différentes de templates.json.`,
      );
      check(!svg.includes('undefined'), `Modèle ${label} : valeur undefined dans le SVG.`);
      // Un attribut dupliqué rend le XML invalide (image rejetée par le navigateur).
      const duplicateFill = [...svg.matchAll(/<[^>]+>/g)].some(
        (tag) => (tag[0].match(/fill=/g) ?? []).length > 1,
      );
      check(!duplicateFill, `Modèle ${label} : attribut fill dupliqué dans le SVG.`);
    }
  }
}

if (errors.length > 0) {
  console.error(`Catalogue de modèles invalide (${errors.length} erreur(s)) :`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Catalogue de modèles valide : ${templates.length} modèles sous licence documentée.`);
