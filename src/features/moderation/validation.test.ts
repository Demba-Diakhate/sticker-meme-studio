import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MODERATION_ACTION_STATUS,
  validateModerateCreationPayload,
  validateReportPayload,
  validateResolveReportPayload,
} from './validation.ts';

const UUID = '7c8f6f2a-9b34-4d0a-8f1c-2f9c9f4f8a11';

test('validateReportPayload accepte un signalement complet', () => {
  const result = validateReportPayload({
    creationId: UUID,
    reason: 'inappropriate',
    description: '  Contenu offensant  ',
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.deepEqual(result.value, {
      creationId: UUID,
      reason: 'inappropriate',
      description: 'Contenu offensant',
    });
  }
});

test('validateReportPayload refuse un motif ou un identifiant hostile', () => {
  assert.equal(validateReportPayload({ creationId: UUID, reason: 'other' }).ok, true);
  assert.equal(validateReportPayload({ creationId: 'x', reason: 'other' }).ok, false);
  assert.equal(validateReportPayload({ creationId: UUID, reason: 'admin' }).ok, false);
  assert.equal(
    validateReportPayload({ creationId: UUID, reason: 'spam', status: 'resolved' }).ok,
    false
  );
  assert.equal(
    validateReportPayload({ creationId: UUID, reason: 'spam', description: 'x'.repeat(501) }).ok,
    false
  );
});

test('validateResolveReportPayload n’accepte que les décisions autorisées', () => {
  const accepted = validateResolveReportPayload({ status: 'resolved' });
  assert.equal(accepted.ok, true);
  if (accepted.ok) {
    assert.deepEqual(accepted.value, { status: 'resolved', note: null });
  }
  assert.equal(validateResolveReportPayload({ status: 'pending' }).ok, false);
  assert.equal(validateResolveReportPayload({ status: 'resolved', reason: 'x' }).ok, false);
  assert.equal(validateResolveReportPayload({ status: 'dismissed', note: 'ok' }).ok, true);
});

test('validateModerateCreationPayload exige une action et une raison autorisées', () => {
  for (const action of ['hide', 'remove', 'restore'] as const) {
    const result = validateModerateCreationPayload({ action, reason: 'Signalement vérifié' });
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.value.action, action);
  }
  assert.equal(validateModerateCreationPayload({ action: 'delete', reason: 'x' }).ok, false);
  assert.equal(validateModerateCreationPayload({ action: 'hide', reason: '   ' }).ok, false);
  assert.equal(
    validateModerateCreationPayload({ action: 'hide', reason: 'x'.repeat(501) }).ok,
    false
  );
});

test('chaque action de modération a un statut cible explicite', () => {
  assert.deepEqual(MODERATION_ACTION_STATUS, {
    hide: 'hidden',
    remove: 'removed',
    restore: 'published',
  });
});
