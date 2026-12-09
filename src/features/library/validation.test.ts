import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLibraryQuery,
  buildTemplateQuery,
  isSlug,
  parseCreationQuery,
  parseTemplateQuery,
} from './validation.ts';

test('parseCreationQuery applique des valeurs par défaut sûres', () => {
  const result = parseCreationQuery(new URLSearchParams());
  assert.equal(result.ok, true);
  assert.deepEqual(result.ok && result.value, {
    type: 'all',
    category: null,
    q: null,
    sort: 'recent',
    page: 1,
    pageSize: 12,
  });
});

test('parseCreationQuery accepte des filtres valides et la première valeur d’un tableau', () => {
  const result = parseCreationQuery({
    type: 'sticker',
    category: 'stickers-texte',
    q: '  bonjour   monde  ',
    sort: 'popular',
    page: ['2', '9'],
    pageSize: '24',
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.ok && result.value, {
    type: 'sticker',
    category: 'stickers-texte',
    q: 'bonjour monde',
    sort: 'popular',
    page: 2,
    pageSize: 24,
  });
});

test('parseCreationQuery refuse les valeurs non autorisées', () => {
  assert.equal(parseCreationQuery({ type: 'admin' }).ok, false);
  assert.equal(parseCreationQuery({ category: '../secret' }).ok, false);
  assert.equal(parseCreationQuery({ q: 'a'.repeat(81) }).ok, false);
  assert.equal(parseCreationQuery({ q: 'foo(bar)' }).ok, false);
  assert.equal(parseCreationQuery({ sort: 'random' }).ok, false);
  assert.equal(parseCreationQuery({ page: '0' }).ok, false);
  assert.equal(parseCreationQuery({ page: '1.5' }).ok, false);
  assert.equal(parseCreationQuery({ pageSize: '25' }).ok, false);
});

test('parseTemplateQuery valide le type, la catégorie, la recherche et le tri', () => {
  const valid = parseTemplateQuery({
    type: 'meme',
    category: 'humour',
    q: '  bonjour  ',
    sort: 'alpha',
    page: '2',
  });
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.ok && valid.value, {
    type: 'meme',
    category: 'humour',
    q: 'bonjour',
    sort: 'alpha',
    page: 2,
    pageSize: 36,
  });
  assert.equal(parseTemplateQuery({ type: 'all', category: 'Humour' }).ok, false);
  assert.equal(parseTemplateQuery({ sort: 'popular' }).ok, true);
  assert.equal(parseTemplateQuery({ sort: 'pertinence' }).ok, false);
  assert.equal(parseTemplateQuery({ page: '0' }).ok, false);
  assert.equal(isSlug('reactions'), true);
  assert.equal(isSlug('réactions'), false);
});

test('buildTemplateQuery n’émet que les paramètres nécessaires', () => {
  assert.equal(buildTemplateQuery({}), '');
  assert.equal(
    buildTemplateQuery({
      q: 'chat',
      category: 'humour',
      type: 'meme',
      sort: 'alpha',
      page: 2,
      pageSize: 36,
    }),
    '?q=chat&category=humour&type=meme&sort=alpha&page=2'
  );
});

test('buildLibraryQuery n’émet que les paramètres nécessaires', () => {
  assert.equal(buildLibraryQuery({}), '');
  assert.equal(
    buildLibraryQuery({
      type: 'meme',
      category: 'humour',
      q: 'chat',
      sort: 'popular',
      page: 2,
      pageSize: 12,
    }),
    '?q=chat&category=humour&type=meme&sort=popular&page=2'
  );
});
