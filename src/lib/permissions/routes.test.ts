import assert from 'node:assert/strict';
import test from 'node:test';
import { safeNextPath } from './routes.ts';

test('safeNextPath accepte uniquement une redirection interne', () => {
  assert.equal(safeNextPath('/dashboard'), '/dashboard');
  assert.equal(safeNextPath('/editor/meme?format=square'), '/editor/meme?format=square');
  assert.equal(safeNextPath('/favorites#list'), '/favorites#list');
  assert.equal(safeNextPath(null), '/dashboard');
});

test('safeNextPath refuse les URL ouvertes et les caractères de contrôle', () => {
  assert.equal(safeNextPath('https://evil.example'), '/dashboard');
  assert.equal(safeNextPath('//evil.example'), '/dashboard');
  assert.equal(safeNextPath('/\\evil.example'), '/dashboard');
  assert.equal(safeNextPath('/dashboard\u0000'), '/dashboard');
  assert.equal(safeNextPath('/dashboard', '/login'), '/dashboard');
});
