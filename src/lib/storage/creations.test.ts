import assert from 'node:assert/strict';
import test from 'node:test';
import { isCreationImagePath, isCreationThumbnailPath } from './creations.ts';

const USER_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const ASSET_ID = '9f8c7b6a-1234-4c56-8def-0123456789ab';

test('les chemins du bucket public sont strictement bornés', () => {
  assert.equal(isCreationImagePath(`creations/meme/${USER_ID}/${ASSET_ID}.webp`), true);
  assert.equal(isCreationImagePath(`creations/sticker/${USER_ID}/${ASSET_ID}.png`), true);
  assert.equal(isCreationThumbnailPath(`creations/meme/${USER_ID}/${ASSET_ID}-thumb.png`), true);

  assert.equal(isCreationImagePath(`creations/meme/${USER_ID}/${ASSET_ID}-thumb.png`), false);
  assert.equal(isCreationImagePath(`creations/admin/${USER_ID}/${ASSET_ID}.png`), false);
  assert.equal(isCreationImagePath(`creations/meme/${USER_ID}/${ASSET_ID}.png?token=x`), false);
  assert.equal(isCreationImagePath(`creations/meme/${USER_ID}/../${ASSET_ID}.png`), false);
  assert.equal(isCreationImagePath('creations/meme/not-a-uuid/image.png'), false);
  assert.equal(isCreationThumbnailPath(`creations/sticker/${USER_ID}/${ASSET_ID}.png`), false);
});
