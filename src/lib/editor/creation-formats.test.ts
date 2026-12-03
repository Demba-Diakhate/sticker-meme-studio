import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CREATION_FORMATS,
  creationFormatLabel,
  customCreationFormat,
  findCreationFormat,
  parsePositiveDimension,
  toEditorFormat,
} from './creation-formats.ts';

test('CREATION_FORMATS expose les dix presets attendus', () => {
  assert.equal(CREATION_FORMATS.length, 10);
  assert.deepEqual(
    CREATION_FORMATS.map((format) => format.id),
    [
      'meme-carre',
      'meme-portrait',
      'meme-paysage',
      'story',
      'sticker-whatsapp',
      'sticker-telegram',
      'emote-discord',
      'avatar',
      'banniere',
      'custom',
    ]
  );
});

test('findCreationFormat accepte les identifiants historiques', () => {
  const square = findCreationFormat('square');
  assert.equal(square?.id, 'meme-carre');
  assert.equal(findCreationFormat('sticker-512')?.id, 'sticker-whatsapp');
  assert.equal(findCreationFormat('inconnu'), null);
});

test('parsePositiveDimension accepte les bornes 50 à 4096', () => {
  assert.equal(parsePositiveDimension('50'), 50);
  assert.equal(parsePositiveDimension('4096'), 4096);
  assert.equal(parsePositiveDimension('49'), null);
  assert.equal(parsePositiveDimension('4097'), null);
  assert.equal(parsePositiveDimension('12.5'), null);
  assert.equal(parsePositiveDimension('abc'), null);
});

test('customCreationFormat produit un format valide ou null', () => {
  const custom = customCreationFormat(800, 600);
  assert.equal(custom?.id, 'custom');
  assert.equal(custom?.mode, 'meme');
  assert.equal(custom?.transparent, false);
  const square = customCreationFormat(512, 512);
  assert.equal(square?.mode, 'sticker');
  assert.equal(square?.transparent, true);
  assert.equal(customCreationFormat(49, 100), null);
});

test('toEditorFormat conserve les dimensions et un libellé lisible', () => {
  const format = findCreationFormat('story');
  assert.ok(format);
  const editorFormat = toEditorFormat(format);
  assert.equal(editorFormat.id, 'story');
  assert.equal(editorFormat.width, 1080);
  assert.equal(editorFormat.height, 1920);
  assert.equal(editorFormat.label, creationFormatLabel(format));
});
