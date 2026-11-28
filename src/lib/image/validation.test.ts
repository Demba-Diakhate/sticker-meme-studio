import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCreationImagePath,
  buildCreationThumbnailPath,
  detectImageFormat,
  validateInspectedImage,
} from './validation.ts';

const USER_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const UPLOAD_ID = '9f8c7b6a-1234-4c56-8def-0123456789ab';

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const WEBP = new Uint8Array([
  ...[...'RIFF'].map((character) => character.charCodeAt(0)),
  0,
  0,
  0,
  0,
  ...[...'WEBP'].map((character) => character.charCodeAt(0)),
  0,
]);

test('detectImageFormat lit la signature binaire, pas le nom fourni', () => {
  assert.equal(detectImageFormat(PNG), 'png');
  assert.equal(detectImageFormat(JPEG), 'jpeg');
  assert.equal(detectImageFormat(WEBP), 'webp');
  assert.equal(detectImageFormat(new Uint8Array([0, 1, 2, 3])), null);
});

test('validateInspectedImage confronte signature, décodeur et limites', () => {
  const base = {
    byteLength: 2048,
    detectedFormat: 'png' as const,
    decoderFormat: 'png',
    width: 512,
    height: 512,
    hasAlpha: true,
    type: 'sticker' as const,
  };

  const ok = validateInspectedImage(base);
  assert.equal(ok.ok, true);
  assert.equal(ok.ok && ok.value.extension, 'png');
  assert.equal(ok.ok && ok.value.mimeType, 'image/png');

  assert.equal(validateInspectedImage({ ...base, decoderFormat: 'jpeg' }).ok, false);
  assert.equal(validateInspectedImage({ ...base, byteLength: 5 * 1024 * 1024 + 1 }).ok, false);
  assert.equal(validateInspectedImage({ ...base, width: 8192 }).ok, false);
  assert.equal(validateInspectedImage({ ...base, height: 63 }).ok, false);
  assert.equal(validateInspectedImage({ ...base, width: 500 }).ok, false);
  assert.equal(validateInspectedImage({ ...base, hasAlpha: false }).ok, false);

  const jpegSticker = validateInspectedImage({
    ...base,
    detectedFormat: 'jpeg',
    decoderFormat: 'jpeg',
    hasAlpha: false,
  });
  assert.equal(jpegSticker.ok, false);

  const meme = validateInspectedImage({
    ...base,
    type: 'meme',
    width: 1080,
    height: 1350,
    hasAlpha: false,
  });
  assert.equal(meme.ok, true);
});

test('les chemins publics sont générés sans aucune donnée client', () => {
  assert.equal(
    buildCreationImagePath('meme', USER_ID, UPLOAD_ID, 'webp'),
    `creations/meme/${USER_ID}/${UPLOAD_ID}.webp`
  );
  assert.equal(
    buildCreationThumbnailPath('sticker', USER_ID, UPLOAD_ID),
    `creations/sticker/${USER_ID}/${UPLOAD_ID}-thumb.png`
  );
});
