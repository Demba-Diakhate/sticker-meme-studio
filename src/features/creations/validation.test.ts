import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createCreationSlug,
  isCreationSlug,
  isUuid,
  validateIdempotencyKey,
  validatePublishCreationPayload,
  validateUpdateCreationPayload,
} from './validation.ts';

const UPLOAD_ID = '9f8c7b6a-1234-4c56-8def-0123456789ab';
const PROJECT_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

test('validatePublishCreationPayload accepte une publication minimale', () => {
  const checked = validatePublishCreationPayload({
    title: '  Mon meilleur meme  ',
    type: 'meme',
    uploadId: UPLOAD_ID,
  });
  assert.equal(checked.ok, true);
  assert.deepEqual(checked.ok && checked.value, {
    title: 'Mon meilleur meme',
    description: null,
    type: 'meme',
    uploadId: UPLOAD_ID,
    projectId: null,
    categoryId: null,
  });
});

test('validatePublishCreationPayload rejette les champs et identifiants hostiles', () => {
  const valid = { title: 'Titre', type: 'sticker', uploadId: UPLOAD_ID };
  assert.equal(
    validatePublishCreationPayload({ ...valid, status: 'published' }).ok,
    false
  );
  assert.equal(validatePublishCreationPayload({ ...valid, type: 'admin' }).ok, false);
  assert.equal(validatePublishCreationPayload({ ...valid, uploadId: '../secret' }).ok, false);
  assert.equal(validatePublishCreationPayload({ ...valid, slug: 'impose' }).ok, false);
  assert.equal(validatePublishCreationPayload({ ...valid, projectId: PROJECT_ID }).ok, true);
  assert.equal(validatePublishCreationPayload({ ...valid, description: 'x'.repeat(501) }).ok, false);
});

test('createCreationSlug produit un slug stable et sûr', () => {
  const slug = createCreationSlug(' Ça va très bien — 123 ! ', 'A1B2C3D4');
  assert.equal(slug, 'ca-va-tres-bien-123-a1b2c3d4');
  assert.equal(isCreationSlug(slug), true);
  assert.equal(isCreationSlug('../secret'), false);
  assert.equal(isCreationSlug('Titre_Majuscule'), false);
  assert.equal(isCreationSlug(createCreationSlug('!!!', 'abcdef12')), true);
});

test('validateUpdateCreationPayload borne les modifications', () => {
  assert.equal(validateUpdateCreationPayload({}).ok, false);
  assert.equal(validateUpdateCreationPayload({ title: 'Nouveau titre' }).ok, true);
  assert.equal(validateUpdateCreationPayload({ description: null }).ok, true);
  assert.equal(validateUpdateCreationPayload({ categoryId: PROJECT_ID }).ok, true);
  assert.equal(validateUpdateCreationPayload({ status: 'hidden' }).ok, false);
  assert.equal(validateUpdateCreationPayload({ categoryId: 'not-a-uuid' }).ok, false);
});

test('la clé d’idempotence doit être un UUID', () => {
  assert.equal(isUuid(UPLOAD_ID), true);
  assert.equal(isUuid('not-a-uuid'), false);
  assert.equal(validateIdempotencyKey(UPLOAD_ID).ok, true);
  assert.equal(validateIdempotencyKey(null).ok, false);
  assert.equal(validateIdempotencyKey('123').ok, false);
});
