import assert from 'node:assert/strict';
import test from 'node:test';
import {
  validateCanvasDocument,
  validateColor,
  validateDimensions,
  validateImageFile,
  validateImageSource,
  validateRemoteImageUrl,
  validateText,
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

test('validateColor refuse les couleurs contenant une URL ou une expression', () => {
  assert.equal(validateColor('#8b5cf6').ok, true);
  assert.equal(validateColor('rgb(255, 0, 0)').ok, true);
  assert.equal(validateColor('url(https://example.com/x.png)').ok, false);
  assert.equal(validateColor('expression(alert(1))').ok, false);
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
