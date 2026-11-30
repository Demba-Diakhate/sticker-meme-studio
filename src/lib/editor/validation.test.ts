import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveExportMultiplier } from './export.ts';
import { createShapePath, SHAPE_KINDS } from './shapes.ts';
import {
  validateCanvasDimensions,
  validateCanvasDocument,
  validateColor,
  validateDimensions,
  validateImageFile,
  validateImageSource,
  validateRemoteImageUrl,
  validateShadowValue,
  validateText,
  validateTextAlign,
} from './validation.ts';

type TestDocument = {
  version: number;
  mode: string;
  width: number;
  height: number;
  background: string | null;
  objects: Array<Record<string, unknown>>;
};

const validDocument = (): TestDocument => ({
  version: 1,
  mode: 'meme',
  width: 1080,
  height: 1080,
  background: null,
  objects: [
    {
      type: 'Textbox',
      left: 100,
      top: 120,
      width: 400,
      height: 80,
      text: 'Bonjour',
      fontSize: 48,
    },
  ],
});

test('validateImageFile accepte les formats autorisés et refuse les autres', () => {
  assert.equal(validateImageFile({ name: 'a.png', type: 'image/png', size: 1024 }).ok, true);
  assert.equal(validateImageFile({ name: 'a.webp', type: 'image/webp', size: 1024 }).ok, true);
  assert.equal(validateImageFile({ name: 'a.gif', type: 'image/gif', size: 1024 }).ok, false);
  assert.equal(validateImageFile({ name: 'a.png', type: 'image/png', size: 9 * 1024 * 1024 }).ok, false);
});

test('validateDimensions borne la taille du canvas et des images', () => {
  assert.equal(validateDimensions(1080, 1350).ok, true);
  assert.equal(validateDimensions(32, 100).ok, false);
  assert.equal(validateDimensions(5000, 100).ok, false);
  assert.equal(validateDimensions(Number.NaN, 100).ok, false);
});

test('validateCanvasDimensions borne les documents à 50–4096 pixels', () => {
  assert.equal(validateCanvasDimensions(50, 4096).ok, true);
  assert.equal(validateCanvasDimensions(49, 100).ok, false);
  assert.equal(validateCanvasDimensions(100, 4097).ok, false);
});

test('les tracés des formes intégrées restent valides dans un document', () => {
  for (const kind of SHAPE_KINDS) {
    const path = createShapePath(kind);
    if (path.length === 0) continue;
    const document = validDocument();
    document.objects = [
      { type: 'Path', left: 10, top: 10, width: 100, height: 100, fill: '#FF0000', path },
    ];
    assert.equal(validateCanvasDocument(document).ok, true, `forme ${kind}`);
  }
  const hostile = validDocument();
  hostile.objects = [{ type: 'Path', path: [['M', 0, 0], ['L', 99999, 0]] }];
  assert.equal(validateCanvasDocument(hostile).ok, false);
});

test('validateRemoteImageUrl refuse tout ce qui n’est pas une URL HTTPS publique', () => {
  assert.equal(validateRemoteImageUrl('https://example.com/image.png').ok, true);
  assert.equal(validateRemoteImageUrl('http://example.com/image.png').ok, false);
  assert.equal(validateRemoteImageUrl('blob:http://localhost/abc').ok, false);
  assert.equal(validateRemoteImageUrl('https://localhost/image.png').ok, false);
  assert.equal(validateRemoteImageUrl('https://127.0.0.1/image.png').ok, false);
  assert.equal(validateRemoteImageUrl('https://user:pass@example.com/a.png').ok, false);
});

test('validateImageSource n’accepte que les data URL image et les URL distantes validées', () => {
  assert.equal(validateImageSource('data:image/png;base64,iVBORw0KGgo=').ok, true);
  assert.equal(validateImageSource('data:text/html;base64,PHNjcmlwdD4=').ok, false);
  assert.equal(validateImageSource('https://example.com/a.webp').ok, true);
});

test('validateImageSource accepte uniquement les chemins d’assets projects bien formés', () => {
  const valid =
    '/api/projects/assets/3f2504e0-4f89-41d3-9a0c-0305e82c3301/9f8c7b6a-1234-4c56-8def-0123456789ab.png';
  assert.equal(validateImageSource(valid).ok, true);
  assert.equal(validateImageSource(`${valid}?token=abc`).ok, false);
  assert.equal(validateImageSource('/api/projects/assets/not-a-uuid/image.png').ok, false);
  assert.equal(
    validateImageSource(
      '/api/projects/assets/3f2504e0-4f89-41d3-9a0c-0305e82c3301/../secret.png'
    ).ok,
    false
  );
});

test('validateColor refuse les couleurs contenant une URL ou une expression', () => {
  assert.equal(validateColor('#8b5cf6').ok, true);
  assert.equal(validateColor('rgb(255, 0, 0)').ok, true);
  assert.equal(validateColor('url(https://example.com/x.png)').ok, false);
  assert.equal(validateColor('expression(alert(1))').ok, false);
});

test('validateTextAlign n’accepte que les trois alignements du moteur', () => {
  assert.equal(validateTextAlign('left').ok, true);
  assert.equal(validateTextAlign('center').ok, true);
  assert.equal(validateTextAlign('right').ok, true);
  assert.equal(validateTextAlign('justify').ok, false);
});

test('validateShadowValue borne les ombres et refuse les couleurs non sûres', () => {
  const valid = validateShadowValue({ color: 'rgba(0,0,0,0.4)', blur: 8, offsetX: 2, offsetY: 3 });
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.ok ? valid.value : null, {
    color: 'rgba(0,0,0,0.4)',
    blur: 8,
    offsetX: 2,
    offsetY: 3,
  });
  assert.equal(validateShadowValue({ color: 'url(https://example.com/x.png)' }).ok, false);
  assert.equal(validateShadowValue({ blur: 500 }).ok, false);
  assert.equal(validateShadowValue({ type: 'Gradient' }).ok, false);
  assert.equal(validateShadowValue({ malicious: true }).ok, false);
});

test('resolveExportMultiplier produit un multiple valide pour WhatsApp 512 × 512', () => {
  const direct = resolveExportMultiplier({
    multiplier: 2,
    width: 512,
    height: 512,
    canvasWidth: 512,
    canvasHeight: 512,
  });
  assert.equal(direct.ok, true);
  assert.equal(direct.ok && direct.value, 1);

  const scaled = resolveExportMultiplier({
    multiplier: 1,
    width: 512,
    height: 512,
    canvasWidth: 1024,
    canvasHeight: 1024,
  });
  assert.equal(scaled.ok && scaled.value, 0.5);
  assert.equal(
    resolveExportMultiplier({ multiplier: 1, width: 512, height: 256, canvasWidth: 512, canvasHeight: 512 }).ok,
    false
  );
});

test('validateText refuse le vide, le texte trop long et les caractères de contrôle', () => {
  assert.equal(validateText('  Hello  ').ok, true);
  assert.equal(validateText('   ').ok, false);
  assert.equal(validateText('a'.repeat(501)).ok, false);
  assert.equal(validateText('a\u0000b').ok, false);
});

test('validateCanvasDocument accepte un document minimal', () => {
  const result = validateCanvasDocument(validDocument());
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.objects.length, 1);
    assert.equal(result.value.mode, 'meme');
  }
});

test('validateCanvasDocument refuse une version, un mode ou des dimensions invalides', () => {
  assert.equal(validateCanvasDocument({ ...validDocument(), version: 2 }).ok, false);
  assert.equal(validateCanvasDocument({ ...validDocument(), mode: 'admin' }).ok, false);
  assert.equal(validateCanvasDocument({ ...validDocument(), width: 12 }).ok, false);
});

test('validateCanvasDocument refuse les propriétés inconnues et les sources non sûres', () => {
  const withUnknown = validDocument();
  withUnknown.objects[0].onclick = 'alert(1)';
  assert.equal(validateCanvasDocument(withUnknown).ok, false);

  const withBlob = validDocument();
  withBlob.objects[0].type = 'FabricImage';
  withBlob.objects[0].src = 'blob:http://127.0.0.1:3000/abc';
  assert.equal(validateCanvasDocument(withBlob).ok, false);
});

test('validateCanvasDocument applique les limites de nombre d’objets et d’images', () => {
  const manyObjects = validDocument();
  manyObjects.objects = Array.from({ length: 81 }, () => ({ type: 'Rect', left: 0, top: 0 }));
  assert.equal(validateCanvasDocument(manyObjects).ok, false);

  const manyImages = validDocument();
  manyImages.objects = Array.from({ length: 21 }, () => ({
    type: 'FabricImage',
    src: 'data:image/png;base64,iVBORw0KGgo=',
  }));
  assert.equal(validateCanvasDocument(manyImages).ok, false);
});

test('validateCanvasDocument accepte la sérialisation réelle de Fabric 7.4.0', () => {
  const document = validDocument();
  document.objects[0] = {
    type: 'Rect',
    version: '7.4.0',
    originX: 'center',
    originY: 'center',
    left: 0,
    top: 0,
    width: 100,
    height: 50,
    fill: '#ffffff',
    stroke: null,
    strokeWidth: 1,
    strokeDashArray: null,
    strokeLineCap: 'butt',
    strokeDashOffset: 0,
    strokeLineJoin: 'miter',
    strokeUniform: false,
    strokeMiterLimit: 4,
    scaleX: 1,
    scaleY: 1,
    flipX: false,
    flipY: false,
    angle: 0,
    opacity: 1,
    shadow: null,
    visible: true,
    backgroundColor: '',
    fillRule: 'nonzero',
    paintFirst: 'fill',
    globalCompositeOperation: 'source-over',
    skewX: 0,
    skewY: 0,
    selectable: true,
    evented: true,
  };
  assert.equal(validateCanvasDocument(document).ok, true);
});

test('validateCanvasDocument accepte un contour et une ombre Fabric valides', () => {
  const document = validDocument();
  document.objects[0] = {
    type: 'Textbox',
    text: 'Meme',
    textAlign: 'right',
    stroke: '#000000',
    strokeWidth: 3,
    shadow: {
      color: 'rgba(0,0,0,0.4)',
      blur: 8,
      offsetX: 2,
      offsetY: 3,
      affectStroke: false,
      nonScaling: false,
      type: 'shadow',
    },
  };
  assert.equal(validateCanvasDocument(document).ok, true);

  document.objects[0].shadow = { color: 'url(https://example.com/x.png)', blur: 2 };
  assert.equal(validateCanvasDocument(document).ok, false);

  document.objects[0].shadow = null;
  document.objects[0].textAlign = 'justify';
  assert.equal(validateCanvasDocument(document).ok, false);
});

test('validateCanvasDocument refuse un filtre actif et une source imbriquée non sûre', () => {
  const withFilter = validDocument();
  withFilter.objects[0] = {
    type: 'FabricImage',
    src: 'data:image/png;base64,iVBORw0KGgo=',
    filters: [{ type: 'BlendColor' }],
  };
  assert.equal(validateCanvasDocument(withFilter).ok, false);

  const withNestedSource = validDocument();
  withNestedSource.objects[0] = {
    type: 'Rect',
    clipPath: { type: 'FabricImage', src: 'blob:http://127.0.0.1:3000/x' },
  };
  assert.equal(validateCanvasDocument(withNestedSource).ok, false);
});
