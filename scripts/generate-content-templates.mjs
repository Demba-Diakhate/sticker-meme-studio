/**
 * Génère le catalogue statique de modèles ORIGINAUX du site :
 * - content/templates.json (30 modèles ou plus, licences CC0)
 * - content/LICENSES.md (licence documentée par modèle, brief §10)
 * - public/templates/*.svg (visuels générés par code, sans aucune image externe)
 *
 * Relancer avec : node scripts/generate-content-templates.mjs
 * La validation (scripts/validate-content-templates.mjs) est exécutée par `npm run build`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BOX = 480;
const DARK = '#263238';
const LICENSE = 'CC0 1.0';
const LICENSE_URL = 'https://creativecommons.org/publicdomain/zero/1.0/';

const circle = (cx, cy, r, fill, extra = '') =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
const ellipse = (cx, cy, rx, ry, fill, extra = '') =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const line = (x1, y1, x2, y2, stroke, width = 9, extra = '') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
const path = (d, fill, extra = '') =>
  // Évite les attributs dupliqués (fill déjà présent dans extra) : un SVG
  // XML invalide ne se charge ni en <img> ni dans Fabric.
  extra.includes('fill=') ? `<path d="${d}" ${extra}/>` : `<path d="${d}" fill="${fill}" ${extra}/>`;
const poly = (points, fill, extra = '') => `<polygon points="${points}" fill="${fill}" ${extra}/>`;

function starPoints(cx, cy, outer, inner, count = 5) {
  const points = [];
  for (let i = 0; i < count * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI * i) / count - Math.PI / 2;
    points.push(`${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`);
  }
  return points.join(' ');
}

const MOTIFS = {
  mountain: (p, variant) =>
    variant === 'snow'
      ? `${circle(355, 115, 42, p.accent)}${poly('0,480 160,210 250,330 335,215 480,430 480,480 0,480', p.main)}${poly('138,242 160,210 184,244 170,258 160,246 150,260', '#FFFFFF')}${poly('313,246 335,215 358,248 344,262 335,250 326,264', '#FFFFFF')}${path('M0,480 L480,480 L480,440 Q360,405 240,440 T0,445 Z', p.second)}`
      : `${circle(345, 125, 58, p.accent)}${poly('0,480 150,240 260,365 340,255 480,420 480,480 0,480', p.main)}${poly('0,480 110,325 225,435 330,305 480,460 480,480 0,480', p.second)}${circle(120, 110, 34, '#FFFFFF')}${circle(160, 100, 26, '#FFFFFF')}`,
  cat: (p) =>
    `${poly('105,170 165,55 215,165', p.main)}${poly('375,170 315,55 265,165', p.main)}${poly('128,155 165,88 192,158', p.accent)}${poly('352,155 315,88 288,158', p.accent)}${circle(240, 270, 150, p.main)}${circle(188, 255, 14, DARK)}${circle(292, 255, 14, DARK)}${poly('228,292 252,292 240,308', p.accent)}${path('M240,308 q0,18 -22,22 M240,308 q0,18 22,22', 'none', `stroke="${DARK}" stroke-width="7" fill="none" stroke-linecap="round"`)}${line(85, 285, 150, 295, DARK, 6)}${line(85, 320, 148, 312, DARK, 6)}${line(395, 285, 330, 295, DARK, 6)}${line(395, 320, 332, 312, DARK, 6)}`,
  catSleep: (p) =>
    `${poly('120,220 175,115 220,210', p.main)}${poly('360,220 305,115 260,210', p.main)}${circle(240, 295, 145, p.main)}${path('M145,285 q35,28 70,0', 'none', `stroke="${DARK}" stroke-width="9" fill="none" stroke-linecap="round"`)}${path('M265,285 q35,28 70,0', 'none', `stroke="${DARK}" stroke-width="9" fill="none" stroke-linecap="round"`)}${poly('228,318 252,318 240,334', p.accent)}${path('M240,334 q0,16 -20,20 M240,334 q0,16 20,20', 'none', `stroke="${DARK}" stroke-width="7" fill="none" stroke-linecap="round"`)}${poly('375,95 405,95 385,125 405,125 370,165 385,135 365,135', p.second)}`,
  rocket: (p) =>
    `${circle(90, 110, 8, p.accent)}${circle(400, 90, 10, p.accent)}${circle(365, 390, 8, p.accent)}${path('M240,35 C335,140 352,265 330,365 L150,365 C128,265 145,140 240,35 Z', p.main)}${poly('150,300 95,400 160,395', p.second)}${poly('330,300 385,400 320,395', p.second)}${circle(240, 195, 48, p.accent, `stroke="#FFFFFF" stroke-width="10"`)}${path('M205,375 q35,70 70,0 q-10,55 -35,85 q-25,-30 -35,-85 Z', '#FF8A3D')}${path('M222,378 q18,36 36,0 q-6,26 -18,40 q-12,-14 -18,-40 Z', '#FFD166')}`,
  coffee: (p) =>
    `${path('M185,150 q-25,-45 0,-80 M245,150 q-25,-45 0,-80 M305,150 q-25,-45 0,-80', 'none', `stroke="${p.second}" stroke-width="12" fill="none" stroke-linecap="round"`)}${ellipse(240, 415, 160, 30, p.second)}${path('M340,235 q95,25 60,105 q-22,48 -60,42', 'none', `stroke="${p.main}" stroke-width="26" fill="none"`)}${path('M135,190 L345,190 L330,385 Q325,420 290,420 L190,420 Q155,420 150,385 Z', p.main)}${ellipse(240, 192, 102, 22, '#6F4E37')}${circle(195, 290, 16, p.accent)}${circle(275, 330, 12, p.accent)}`,
  plant: (p) =>
    `${path('M240,330 q0,-120 -70,-180 M240,330 q0,-140 80,-190 M240,330 q0,-90 -10,-150', 'none', `stroke="${p.second}" stroke-width="11" fill="none" stroke-linecap="round"`)}${ellipse(150, 150, 30, 78, p.main, 'transform="rotate(-38 150 150)"')}${ellipse(330, 135, 30, 82, p.main, 'transform="rotate(35 330 135)"')}${ellipse(235, 165, 32, 86, p.second)}${ellipse(185, 225, 26, 64, p.second, 'transform="rotate(-55 185 225)"')}${ellipse(300, 220, 26, 64, p.main, 'transform="rotate(50 300 220)"')}${poly('165,330 315,330 290,460 190,460', p.accent)}${`<rect x="150" y="300" width="180" height="42" rx="14" fill="${p.accent}"/>`}`,
  balloon: (p) =>
    `${ellipse(240, 205, 132, 168, p.main)}${ellipse(192, 150, 34, 62, '#FFFFFF', 'opacity="0.55" transform="rotate(-18 192 150)"')}${poly('224,368 256,368 240,398', p.second)}${path('M240,398 q45,35 5,70 q-30,28 5,52', 'none', `stroke="${DARK}" stroke-width="8" fill="none" stroke-linecap="round"`)}${circle(205, 205, 12, DARK)}${circle(275, 205, 12, DARK)}${path('M205,245 q35,28 70,0', 'none', `stroke="${DARK}" stroke-width="8" fill="none" stroke-linecap="round"`)}`,
  gift: (p) =>
    `<rect x="125" y="215" width="230" height="205" rx="14" fill="${p.main}"/><rect x="105" y="165" width="270" height="58" rx="14" fill="${p.second}"/><rect x="224" y="165" width="32" height="255" fill="${p.accent}"/><ellipse cx="195" cy="135" rx="58" ry="34" fill="none" stroke="${p.accent}" stroke-width="16" transform="rotate(-24 195 135)"/><ellipse cx="285" cy="135" rx="58" ry="34" fill="none" stroke="${p.accent}" stroke-width="16" transform="rotate(24 285 135)"/>`,
  book: (p) =>
    `${path('M240,155 C185,112 115,108 68,130 L68,365 C115,343 185,347 240,390 Z', p.main)}${path('M240,155 C295,112 365,108 412,130 L412,365 C365,343 295,347 240,390 Z', p.second)}${line(240, 155, 240, 390, DARK, 7)}${line(105, 185, 205, 200, p.accent, 10)}${line(105, 235, 205, 250, p.accent, 10)}${line(105, 285, 195, 298, p.accent, 10)}${line(275, 200, 375, 185, p.accent, 10)}${line(275, 250, 375, 235, p.accent, 10)}${line(275, 300, 365, 288, p.accent, 10)}`,
  music: (p) =>
    `${poly('165,140 345,105 345,165 165,200', p.second)}${line(178, 150, 178, 345, DARK, 13)}${line(332, 118, 332, 315, DARK, 13)}${ellipse(145, 355, 42, 29, p.main, 'transform="rotate(-18 145 355)"')}${ellipse(300, 325, 42, 29, p.main, 'transform="rotate(-18 300 325)"')}${ellipse(240, 390, 38, 26, p.accent, 'transform="rotate(-18 240 390)"')}${line(240, 205, 240, 375, DARK, 11)}${circle(105, 120, 10, p.accent)}${circle(390, 300, 12, p.accent)}`,
  star: (p) =>
    `${poly(starPoints(240, 245, 178, 80), p.main, `stroke="${DARK}" stroke-width="8" stroke-linejoin="round"`)}${circle(205, 225, 13, DARK)}${circle(275, 225, 13, DARK)}${path('M205,270 q35,30 70,0', 'none', `stroke="${DARK}" stroke-width="9" fill="none" stroke-linecap="round"`)}${circle(178, 258, 17, p.accent, 'opacity="0.75"')}${circle(302, 258, 17, p.accent, 'opacity="0.75"')}`,
  moon: (p) =>
    `<mask id="cut"><circle cx="235" cy="245" r="172" fill="#FFFFFF"/><circle cx="322" cy="185" r="148" fill="#000000"/></mask>${circle(235, 245, 172, p.main, 'mask="url(#cut)"')}${circle(365, 105, 10, p.accent)}${poly(starPoints(385, 300, 26, 12), p.accent)}${poly(starPoints(105, 365, 20, 9), p.accent)}${path('M150,315 q30,24 58,6', 'none', `stroke="${DARK}" stroke-width="8" fill="none" stroke-linecap="round"`)}`,
  tree: (p) =>
    `${ellipse(240, 445, 170, 28, p.second)}<rect x="222" y="300" width="36" height="150" rx="14" fill="#8A5A33"/>${circle(165, 235, 92, p.main)}${circle(315, 235, 92, p.main)}${circle(240, 155, 108, p.second)}${circle(185, 215, 13, p.accent)}${circle(290, 195, 13, p.accent)}${circle(240, 265, 13, p.accent)}${circle(330, 280, 13, p.accent)}${circle(150, 285, 13, p.accent)}`,
  fish: (p) =>
    `${poly('395,260 465,180 465,340', p.second)}${path('M85,260 C180,165 325,165 405,260 C325,355 180,355 85,260 Z', p.main)}${poly('230,185 285,135 300,195', p.accent)}${circle(155, 245, 26, '#FFFFFF')}${circle(152, 248, 13, DARK)}${path('M105,285 q22,16 44,2', 'none', `stroke="${DARK}" stroke-width="8" fill="none" stroke-linecap="round"`)}${circle(325, 150, 14, 'none', `stroke="#FFFFFF" stroke-width="7"`)}${circle(365, 110, 10, 'none', `stroke="#FFFFFF" stroke-width="7"`)}${path('M70,430 q25,-70 55,-10 q25,-55 50,15 M330,435 q20,-60 45,-15 q25,-45 45,20', 'none', `stroke="${p.accent}" stroke-width="13" fill="none" stroke-linecap="round"`)}`,
  bird: (p) =>
    `${path('M70,400 Q240,360 410,400', 'none', `stroke="#8A5A33" stroke-width="16" fill="none" stroke-linecap="round"`)}${ellipse(235, 270, 125, 98, p.main, 'transform="rotate(-14 235 270)"')}${circle(332, 195, 64, p.main)}${poly('388,185 435,205 388,228', p.accent)}${ellipse(220, 275, 62, 40, p.second, 'transform="rotate(-24 220 275)"')}${circle(345, 182, 11, DARK)}${path('M115,300 L55,270 L80,335 Z', p.second)}${line(225, 360, 218, 395, DARK, 8)}${line(265, 362, 272, 395, DARK, 8)}${ellipse(140, 150, 46, 24, '#FFFFFF')}${ellipse(185, 138, 38, 20, '#FFFFFF')}`,
  camera: (p) =>
    `${path('M105,180 Q60,90 150,95 Q240,60 330,95 Q420,90 375,180', 'none', `stroke="${p.second}" stroke-width="14" fill="none"`)}<rect x="85" y="185" width="310" height="215" rx="26" fill="${p.main}"/><rect x="195" y="148" width="90" height="42" rx="10" fill="${p.second}"/>${circle(240, 292, 76, DARK)}${circle(240, 292, 50, p.accent)}${circle(240, 292, 22, '#FFFFFF')}<rect x="325" y="210" width="40" height="30" rx="6" fill="${p.accent}"/><rect x="105" y="210" width="34" height="22" rx="6" fill="${p.second}"/>`,
  umbrella: (p) =>
    `${line(120, 150, 100, 200, p.accent, 10)}${line(360, 140, 340, 190, p.accent, 10)}${line(240, 120, 240, 175, p.accent, 10)}${path('M75,270 Q240,85 405,270 Q340,225 280,270 Q240,232 200,270 Q140,225 75,270 Z', p.main)}${line(240, 255, 240, 405, DARK, 12)}${path('M240,405 q0,45 42,42 q34,-3 30,-36', 'none', `stroke="${DARK}" stroke-width="12" fill="none" stroke-linecap="round"`)}${circle(240, 255, 13, p.accent)}`,
  wave: (p) =>
    `${circle(370, 110, 48, p.accent)}${path('M0,300 Q120,245 240,300 T480,300 L480,480 L0,480 Z', p.second)}${path('M0,350 Q120,295 240,350 T480,350 L480,480 L0,480 Z', p.main)}${path('M0,405 Q120,355 240,405 T480,405 L480,480 L0,480 Z', p.accent)}${path('M60,185 q40,-32 85,-8 M320,205 q40,-30 80,-6', 'none', `stroke="#FFFFFF" stroke-width="11" fill="none" stroke-linecap="round"`)}`,
  heart: (p) =>
    `${path('M240,425 C85,310 60,190 148,112 C198,68 240,100 240,155 C240,100 282,68 332,112 C420,190 395,310 240,425 Z', p.main)}${ellipse(170, 185, 30, 48, '#FFFFFF', 'opacity="0.55" transform="rotate(-24 170 185)"')}${circle(205, 275, 11, DARK)}${circle(275, 275, 11, DARK)}${path('M212,310 q28,22 56,0', 'none', `stroke="${DARK}" stroke-width="8" fill="none" stroke-linecap="round"`)}`,
  bee: (p) =>
    `<clipPath id="beeClip"><ellipse cx="240" cy="305" rx="135" ry="98"/></clipPath>${ellipse(160, 185, 62, 30, '#FFFFFF', 'opacity="0.85" transform="rotate(-28 160 185)"')}${ellipse(320, 185, 62, 30, '#FFFFFF', 'opacity="0.85" transform="rotate(28 320 185)"')}${ellipse(240, 305, 135, 98, p.accent)}<g clip-path="url(#beeClip)"><rect x="195" y="195" width="34" height="220" fill="${DARK}"/><rect x="265" y="195" width="34" height="220" fill="${DARK}"/></g>${line(205, 218, 180, 160, DARK, 9)}${line(275, 218, 300, 160, DARK, 9)}${circle(178, 155, 13, p.main)}${circle(302, 155, 13, p.main)}${circle(215, 300, 11, '#FFFFFF')}${circle(265, 300, 11, '#FFFFFF')}${path('M220,335 q20,16 40,0', 'none', `stroke="${DARK}" stroke-width="7" fill="none" stroke-linecap="round"`)}`,
  crown: (p) =>
    `${poly('95,350 95,205 178,288 240,158 302,288 385,205 385,350', p.main, `stroke="${DARK}" stroke-width="8" stroke-linejoin="round"`)}<rect x="95" y="350" width="290" height="48" rx="14" fill="${p.second}"/>${circle(95, 198, 17, p.accent)}${circle(240, 150, 19, p.accent)}${circle(385, 198, 17, p.accent)}${circle(160, 374, 13, '#FFFFFF')}${circle(240, 374, 15, p.accent)}${circle(320, 374, 13, '#FFFFFF')}`,
  gem: (p) =>
    `${poly('150,140 330,140 415,255 240,410 65,255', p.main, `stroke="${DARK}" stroke-width="8" stroke-linejoin="round"`)}${poly('150,140 240,255 65,255', p.second)}${poly('330,140 240,255 415,255', p.second)}${poly('175,255 240,255 240,410', p.accent)}${poly('305,255 240,255 240,410', p.accent)}${line(150, 140, 178, 255, '#FFFFFF', 7)}${line(330, 140, 302, 255, '#FFFFFF', 7)}`,
  leaf: (p) =>
    `${path('M240,55 C365,140 385,305 240,425 C95,305 115,140 240,55 Z', p.main)}${line(240, 85, 240, 400, p.second, 10)}${line(240, 170, 300, 140, p.second, 8)}${line(240, 170, 180, 140, p.second, 8)}${line(240, 255, 305, 222, p.second, 8)}${line(240, 255, 175, 222, p.second, 8)}${line(240, 340, 300, 310, p.second, 8)}${line(240, 340, 180, 310, p.second, 8)}`,
  snowflake: (p) => {
    let arms = '';
    for (let i = 0; i < 6; i += 1) {
      arms += `<g transform="rotate(${i * 60} 240 240)">${line(240, 105, 240, 375, p.main, 17)}${path('M240,175 l-42,-42 M240,175 l42,-42', 'none', `stroke="${p.main}" stroke-width="15" fill="none" stroke-linecap="round"`)}${path('M240,310 l-42,42 M240,310 l42,42', 'none', `stroke="${p.main}" stroke-width="15" fill="none" stroke-linecap="round"`)}</g>`;
    }
    return `${arms}${circle(240, 240, 30, p.accent)}`;
  },
  flame: (p) =>
    `${path('M240,55 C335,180 385,265 340,355 C310,425 170,425 140,355 C108,285 172,200 202,135 C212,190 232,205 242,218 C236,155 236,100 240,55 Z', p.accent)}${path('M240,210 C295,285 320,330 295,380 C275,418 205,418 185,380 C165,340 200,275 240,210 Z', p.second)}${circle(240, 360, 26, p.main)}`,
  mushroom: (p) =>
    `${path('M70,420 L170,420 L205,265 L275,265 L310,420 Z', '#FFF3E0')}${path('M82,268 A158,128 0 0 1 398,268 Z', p.main)}${circle(165, 205, 26, '#FFFFFF')}${circle(275, 175, 34, '#FFFFFF')}${circle(335, 230, 20, '#FFFFFF')}${circle(215, 330, 10, DARK)}${circle(265, 330, 10, DARK)}${path('M222,360 q18,14 36,0', 'none', `stroke="${DARK}" stroke-width="7" fill="none" stroke-linecap="round"`)}${poly('90,455 130,385 165,455', p.second)}${poly('320,455 355,390 390,455', p.second)}${poly('215,455 240,400 265,455', p.second)}`,
  snail: (p) =>
    `${path('M95,405 q-15,-55 70,-55 l210,0 q105,0 85,-70 q-12,-42 -70,-42 l-60,0', 'none', `stroke="${p.second}" stroke-width="38" fill="none" stroke-linecap="round"`)}${circle(200, 255, 118, p.main)}${path('M200,255 m-70,0 a70,70 0 1,1 70,70 a42,42 0 1,0 -42,-42 a18,18 0 1,1 18,18', 'none', `stroke="${p.accent}" stroke-width="13" fill="none" stroke-linecap="round"`)}${line(385, 245, 405, 160, p.second, 13)}${line(420, 250, 455, 175, p.second, 13)}${circle(407, 155, 17, p.main)}${circle(458, 170, 17, p.main)}${circle(402, 152, 6, DARK)}${circle(453, 167, 6, DARK)}${path('M390,300 q25,18 50,4', 'none', `stroke="${DARK}" stroke-width="8" fill="none" stroke-linecap="round"`)}`,
  sun: (p) => {
    let rays = '';
    for (let i = 0; i < 8; i += 1) {
      rays += `<g transform="rotate(${i * 45} 240 240)">${poly('228,70 252,70 240,20', p.accent)}</g>`;
    }
    return `${rays}${circle(240, 240, 128, p.main)}${circle(198, 220, 13, DARK)}${circle(282, 220, 13, DARK)}${path('M198,268 q42,34 84,0', 'none', `stroke="${DARK}" stroke-width="10" fill="none" stroke-linecap="round"`)}${circle(172, 256, 18, p.accent, 'opacity="0.8"')}${circle(308, 256, 18, p.accent, 'opacity="0.8"')}`;
  },
  cloud: (p) =>
    `${circle(165, 285, 82, p.main)}${circle(250, 225, 108, p.main)}${circle(330, 285, 82, p.main)}<rect x="115" y="275" width="260" height="95" rx="48" fill="${p.main}"/>${path('M185,300 q22,20 44,2', 'none', `stroke="${DARK}" stroke-width="9" fill="none" stroke-linecap="round"`)}${path('M255,300 q22,20 44,2', 'none', `stroke="${DARK}" stroke-width="9" fill="none" stroke-linecap="round"`)}${path('M222,330 q18,16 36,0', 'none', `stroke="${DARK}" stroke-width="8" fill="none" stroke-linecap="round"`)}${circle(175, 325, 14, p.accent, 'opacity="0.85"')}${circle(312, 325, 14, p.accent, 'opacity="0.85"')}`,
};

/** [titre, description, type, catégorie, largeur, hauteur, motif, palette, variante?] */
const DEFS = [
  ['Montagne au lever du soleil', 'Un paysage de montagnes au soleil levant, parfait pour annoncer un nouveau départ ou un voyage.', 'meme', 'nature', 1200, 675, 'mountain', ['#FFF3D6', '#7C9EB2', '#4A6FA5', '#FFB703']],
  ['Chat géométrique', 'Un chat dessiné en formes simples, prêt à recevoir vos légendes pleines de mauvaise foi féline.', 'meme', 'animaux', 1080, 1080, 'cat', ['#FEF3C7', '#F59E0B', '#FDE68A', '#F43F7A']],
  ['Fusée prête à décoller', 'Une fusée colorée sur le point de partir, idéale pour les projets ambitieux et les grandes annonces.', 'meme', 'fantaisie', 1080, 1350, 'rocket', ['#E0F2FE', '#38BDF8', '#818CF8', '#F43F7A']],
  ['Pause café', 'Une tasse de café fumante pour les matins difficiles, les réunions interminables et les pauses bien méritées.', 'meme', 'quotidien', 1080, 1080, 'coffee', ['#FEF3C7', '#F43F7A', '#92400E', '#F59E0B']],
  ['Plante de bureau', 'Une plante verte et joyeuse pour décorer vos messages de travail et vos objectifs du lundi.', 'meme', 'travail', 1080, 1350, 'plant', ['#ECFDF5', '#22C55E', '#15803D', '#F97316']],
  ['Ballon de fête', 'Un ballon souriant prêt pour les anniversaires, les victoires et toutes les petites célébrations.', 'meme', 'fete', 1080, 1080, 'balloon', ['#FFF1F2', '#FB7185', '#F43F7A', '#38BDF8']],
  ['Cadeau surprise', 'Un cadeau emballé avec soin pour dévoiler une bonne nouvelle ou une blague bien préparée.', 'meme', 'fete', 1200, 675, 'gift', ['#FFF7ED', '#F97316', '#FDBA74', '#0EA5E9']],
  ['Livre ouvert', 'Un livre ouvert aux pages lumineuses, parfait pour parler lecture, études ou grandes découvertes.', 'meme', 'quotidien', 1200, 675, 'book', ['#FFFBEB', '#FDE68A', '#FCD34D', '#B45309']],
  ['Note de musique', 'Des notes joyeuses en groupe pour annoncer une playlist, un concert ou une humeur chantante.', 'meme', 'expressions', 1080, 1080, 'music', ['#F5F3FF', '#8B5CF6', '#C4B5FD', '#F43F7A']],
  ['Étoile souriante', 'Une étoile au grand sourire pour féliciter, briller et encourager les petites victoires.', 'meme', 'expressions', 1080, 1080, 'star', ['#FFF7CC', '#FACC15', '#FDE047', '#FB7185']],
  ['Lune endormie', 'Un croissant de lune paisible pour les nuits courtes, les siestes et les messages du soir.', 'meme', 'fantaisie', 1080, 1350, 'moon', ['#EEF2FF', '#FACC15', '#FDE68A', '#818CF8']],
  ['Arbre au fil des saisons', 'Un arbre fruitier généreux pour illustrer la croissance, les récoltes et les idées qui fleurissent.', 'meme', 'nature', 1080, 1080, 'tree', ['#F0FDF4', '#22C55E', '#16A34A', '#EF4444']],
  ['Poisson dans les coraux', 'Un poisson coloré au milieu des coraux et des bulles, pour une ambiance fraîche et joyeuse.', 'meme', 'animaux', 1200, 675, 'fish', ['#ECFEFF', '#06B6D4', '#22D3EE', '#FB7185']],
  ['Oiseau du matin', 'Un petit oiseau perché dès le matin, prêt pour les cafés, les réveils et les bonnes nouvelles.', 'meme', 'animaux', 1080, 1080, 'bird', ['#FFF7ED', '#38BDF8', '#7DD3FC', '#F59E0B']],
  ['Appareil photo vintage', 'Un appareil photo rétro pour annoncer un souvenir, une sortie ou un reportage improvisé.', 'meme', 'quotidien', 1200, 675, 'camera', ['#FEF2F2', '#F87171', '#FCA5A5', '#FACC15']],
  ['Parapluie sous la pluie', 'Un parapluie courageux sous la pluie, pour les jours gris et les imprévus bien gérés.', 'meme', 'quotidien', 1080, 1350, 'umbrella', ['#EFF6FF', '#3B82F6', '#93C5FD', '#FACC15']],
  ['Grande vague bleue', 'Une grande vague apaisante pour respirer, voyager ou annoncer une vague de bonnes idées.', 'meme', 'nature', 1200, 675, 'wave', ['#ECFEFF', '#0EA5E9', '#38BDF8', '#FDE047']],
  ['Montagne enneigée', 'Des sommets enneigés sous un ciel clair, pour les défis relevés et les paysages grandioses.', 'meme', 'nature', 1080, 1080, 'mountain', ['#EFF6FF', '#93C5FD', '#60A5FA', '#F0F9FF'], 'snow'],
  ['Cœur autocollant', 'Un cœur tout doux à coller partout pour dire merci, bravo ou simplement penser à quelqu’un.', 'sticker', 'expressions', 512, 512, 'heart', ['', '#FB7185', '#FDA4AF', '#F43F7A']],
  ['Petite abeille', 'Une abeille travailleuse et mignonne, parfaite pour motiver une équipe ou féliciter un effort.', 'sticker', 'animaux', 512, 512, 'bee', ['', '#FACC15', '#FDE047', '#F59E0B']],
  ['Couronne dorée', 'Une couronne dorée pour couronner le roi ou la reine de la journée, sans cérémonie officielle.', 'sticker', 'fete', 512, 512, 'crown', ['', '#FACC15', '#F59E0B', '#FB7185']],
  ['Gemme bleue', 'Une gemme bleue étincelante pour ajouter une touche précieuse à vos messages et vos créations.', 'sticker', 'fantaisie', 512, 512, 'gem', ['', '#38BDF8', '#7DD3FC', '#0369A1']],
  ['Feuille verte', 'Une feuille verte pleine de fraîcheur pour célébrer la nature, le printemps et les idées neuves.', 'sticker', 'nature', 512, 512, 'leaf', ['', '#22C55E', '#4ADE80', '#15803D']],
  ['Flocon de neige', 'Un flocon délicat pour les ambiances d’hiver, les fêtes de neige et les vœux tout doux.', 'sticker', 'nature', 512, 512, 'snowflake', ['', '#38BDF8', '#7DD3FC', '#0284C7']],
  ['Petite flamme', 'Une flamme joyeuse pour représenter une idée qui démarre, une motivation ou un coup de chaud.', 'sticker', 'expressions', 512, 512, 'flame', ['', '#FDE047', '#FB923C', '#F97316']],
  ['Champignon rouge', 'Un champignon rouge à pois blancs, tout droit sorti d’une forêt imaginaire et féerique.', 'sticker', 'nature', 512, 512, 'mushroom', ['', '#EF4444', '#F87171', '#22C55E']],
  ['Escargot tranquille', 'Un escargot qui prend son temps, parfait pour rappeler qu’avancer doucement fonctionne aussi.', 'sticker', 'animaux', 512, 512, 'snail', ['', '#F9A8D4', '#F472B6', '#FB7185']],
  ['Soleil souriant', 'Un soleil souriant pour illuminer un message, souhaiter une belle journée ou célébrer l’été.', 'sticker', 'nature', 512, 512, 'sun', ['', '#FDE047', '#FACC15', '#FB923C']],
  ['Chat qui dort', 'Un chat paisiblement endormi, idéal pour les siestes, les lundis et les pauses bienvenues.', 'sticker', 'animaux', 512, 512, 'catSleep', ['', '#FDBA74', '#FED7AA', '#F59E0B']],
  ['Nuage tout doux', 'Un nuage moelleux et câlin pour adoucir vos messages et vos créations les plus légères.', 'sticker', 'expressions', 512, 512, 'cloud', ['', '#E0F2FE', '#F0F9FF', '#FB7185']],
];

const CATEGORY_NAMES = {
  nature: 'Nature',
  animaux: 'Animaux',
  quotidien: 'Quotidien',
  fantaisie: 'Fantaisie',
  fete: 'Fêtes',
  travail: 'Travail',
  expressions: 'Expressions',
};

function slugify(title) {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function buildSvg(def) {
  const [title, , type, , width, height, motif, palette, variant] = def;
  const scaleFactor = type === 'sticker' ? 0.8 : 0.62;
  const s = (Math.min(width, height) / BOX) * scaleFactor;
  const x = width / 2 - (BOX / 2) * s;
  const y = height / 2 - (BOX / 2) * s;
  const [bg] = palette;
  const background =
    type === 'sticker'
      ? ''
      : `<rect width="${width}" height="${height}" fill="${bg}"/>${circle(width * 0.12, height * 0.16, Math.min(width, height) * 0.05, '#FFFFFF', 'opacity="0.5"')}${circle(width * 0.88, height * 0.82, Math.min(width, height) * 0.04, '#FFFFFF', 'opacity="0.45"')}${circle(width * 0.82, height * 0.14, Math.min(width, height) * 0.025, '#FFFFFF', 'opacity="0.6"')}`;
  const namedPalette = {
    background: palette[0] ?? '',
    main: palette[1] ?? '#263238',
    second: palette[2] ?? '#90A4AE',
    accent: palette[3] ?? '#F43F7A',
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${title}">${background}<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(4)})">${MOTIFS[motif](namedPalette, variant)}</g></svg>\n`;
}

const templates = DEFS.map((def, index) => {
  const [title, description, type, categorySlug, width, height] = def;
  const slug = slugify(title);
  return {
    slug,
    title,
    description,
    type,
    categorySlug,
    categoryName: CATEGORY_NAMES[categorySlug],
    width,
    height,
    image: `${slug}.svg`,
    license: LICENSE,
    licenseUrl: LICENSE_URL,
    createdAt: new Date(Date.UTC(2026, 0, 5) + index * 3 * 86_400_000).toISOString(),
  };
});

mkdirSync(join(ROOT, 'content'), { recursive: true });
mkdirSync(join(ROOT, 'public', 'templates'), { recursive: true });

for (const [index, def] of DEFS.entries()) {
  const template = templates[index];
  writeFileSync(join(ROOT, 'public', 'templates', template.image), buildSvg(def));
}

writeFileSync(join(ROOT, 'content', 'templates.json'), `${JSON.stringify(templates, null, 2)}\n`);

const rows = templates
  .map(
    (t) =>
      `| \`public/templates/${t.image}\` | ${t.title} (\`${t.slug}\`) | ${t.license} (${t.licenseUrl}) | Meme & Sticker Studio — génération originale (2026) |`,
  )
  .join('\n');

writeFileSync(
  join(ROOT, 'content', 'LICENSES.md'),
  `# Licences des modèles du catalogue

Tous les visuels du catalogue statique (\`content/templates.json\` et
\`public/templates/\`) sont des **créations originales générées par code**
(\`scripts/generate-content-templates.mjs\`) pour Meme & Sticker Studio.
Aucune image n'a été copiée depuis un site, un film, une série ou un meme célèbre.

Chaque fichier est publié sous **CC0 1.0** (domaine public) :
https://creativecommons.org/publicdomain/zero/1.0/

| Fichier | Modèle | Licence | Auteur / détenteur |
| --- | --- | --- | --- |
${rows}
`,
);

console.log(`Catalogue généré : ${templates.length} modèles, ${templates.length} images SVG, content/LICENSES.md`);
