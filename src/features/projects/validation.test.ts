import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAssetPath,
  buildThumbnailPath,
  isAssetFilename,
  isUuid,
  parseAssetPath,
  parseImageDataUrl,
  validateCreateProjectPayload,
  validateUpdateProjectPayload,
} from './validation.ts';

const PROJECT_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const ASSET_ID = '9f8c7b6a-1234-4c56-8def-0123456789ab';
const PNG = 'data:image/png;base64,iVBORw0KGgo=';

function minimalDocument(src?: string): {
  version: number;
  mode: string;
  width: number;
  height: number;
  background: null;
  objects: Array<Record<string, unknown>>;
} {
  return {
    version: 1,
    mode: 'meme',
    width: 1080,
    height: 1080,
    background: null,
    objects: [
      src
        ? { type: 'FabricImage', src, left: 10, top: 10 }
        : { type: 'Textbox', text: 'Bonjour', left: 10, top: 10 },
    ],
  };
}

test('les chemins d’assets et de miniature sont strictement bornés', () => {
  assert.equal(isUuid(PROJECT_ID), true);
  assert.equal(isUuid('not-a-uuid'), false);
  assert.equal(buildAssetPath(PROJECT_ID, ASSET_ID, 'png'), `/api/projects/assets/${PROJECT_ID}/${ASSET_ID}.png`);
  assert.equal(buildThumbnailPath(PROJECT_ID), `/api/projects/assets/${PROJECT_ID}/thumbnail.png`);
  assert.deepEqual(parseAssetPath(buildAssetPath(PROJECT_ID, ASSET_ID, 'webp')), {
    projectId: PROJECT_ID,
    filename: `${ASSET_ID}.webp`,
  });
  assert.equal(parseAssetPath('/api/projects/assets/../secret.png'), null);
  assert.equal(isAssetFilename(`${ASSET_ID}.png`), true);
  assert.equal(isAssetFilename(`${ASSET_ID}.png?token=abc`), false);
});

test('parseImageDataUrl décode les formats autorisés et refuse le reste', () => {
  const png = parseImageDataUrl(PNG);
  assert.equal(png.ok, true);
  assert.equal(png.ok && png.value.mime, 'image/png');
  assert.equal(png.ok && png.value.byteLength > 0, true);
  assert.equal(parseImageDataUrl('data:text/html;base64,PHNjcmlwdD4=').ok, false);
  assert.equal(parseImageDataUrl('data:image/gif;base64,R0lGODlh').ok, false);
  assert.equal(parseImageDataUrl(PNG, 2).ok, false);
});

test('validateCreateProjectPayload exige titre, type cohérent et miniature PNG', () => {
  const valid = validateCreateProjectPayload({
    title: 'Mon meme',
    type: 'meme',
    canvasData: minimalDocument(PNG),
    thumbnail: PNG,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.dataImages.length, 1);
    assert.equal(valid.value.thumbnail.mime, 'image/png');
  }

  assert.equal(
    validateCreateProjectPayload({
      title: 'Mon meme',
      type: 'sticker',
      canvasData: minimalDocument(),
      thumbnail: PNG,
    }).ok,
    false
  );
  assert.equal(
    validateCreateProjectPayload({
      title: 'Mon meme',
      type: 'meme',
      canvasData: minimalDocument(),
    }).ok,
    false
  );
  assert.equal(
    validateCreateProjectPayload({
      title: 'Mon meme',
      type: 'meme',
      canvasData: minimalDocument(),
      thumbnail: PNG,
      malicious: true,
    }).ok,
    false
  );
});

test('validateUpdateProjectPayload accepte une modification partielle', () => {
  const titleOnly = validateUpdateProjectPayload({ title: 'Nouveau titre' });
  assert.equal(titleOnly.ok, true);
  assert.equal(titleOnly.ok && titleOnly.value.title, 'Nouveau titre');

  const documentOnly = validateUpdateProjectPayload({ canvasData: minimalDocument(PNG) });
  assert.equal(documentOnly.ok, true);
  assert.equal(documentOnly.ok && documentOnly.value.dataImages?.length, 1);

  assert.equal(validateUpdateProjectPayload({}).ok, false);
  assert.equal(validateUpdateProjectPayload({ type: 'meme' }).ok, false);
  assert.equal(validateUpdateProjectPayload({ title: '' }).ok, false);
});

test('les images imbriquées sont collectées pour l’upload', () => {
  const document = minimalDocument();
  document.objects[0].clipPath = { type: 'FabricImage', src: PNG };
  const result = validateUpdateProjectPayload({ canvasData: document });
  assert.equal(result.ok, true);
  assert.equal(result.ok && result.value.dataImages?.length, 1);
});

test('les images de ressource privée n’exigent pas de nouvel upload', () => {
  const path = buildAssetPath(PROJECT_ID, ASSET_ID, 'png');
  const result = validateUpdateProjectPayload({ canvasData: minimalDocument(path) });
  assert.equal(result.ok, true);
  assert.equal(result.ok && result.value.dataImages?.length, 0);
});
