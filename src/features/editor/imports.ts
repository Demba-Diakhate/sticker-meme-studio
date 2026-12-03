import { createStore, del, get, keys, set } from 'idb-keyval';
import { validateImageFile } from '@/lib/editor/validation.ts';

const IMPORT_LIMIT = 50;
const store = createStore('meme-studio-imports', 'images');

export type StoredImport = {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: string;
};

function readDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Lecture impossible.'));
    reader.readAsDataURL(file);
  });
}

export async function listImports(): Promise<StoredImport[]> {
  const allKeys = await keys(store);
  const entries = await Promise.all(
    allKeys.map(async (key) => [String(key), await get<StoredImport>(key, store)] as const)
  );
  return entries
    .filter((entry): entry is readonly [string, StoredImport] => Boolean(entry[1]))
    .map(([, value]) => value)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Conserve au maximum 50 images ; la plus ancienne est retirée au-delà. */
export async function saveImport(file: File): Promise<StoredImport[]> {
  const check = validateImageFile(file);
  if (!check.ok) throw new Error(check.error);
  const entry: StoredImport = {
    id: crypto.randomUUID(),
    name: file.name.slice(0, 200),
    dataUrl: await readDataUrl(file),
    createdAt: new Date().toISOString(),
  };
  const current = await listImports();
  await set(entry.id, entry, store);
  const overflow = current.slice(IMPORT_LIMIT - 1);
  await Promise.all(overflow.map((item) => del(item.id, store)));
  return listImports();
}

export async function removeImport(id: string): Promise<StoredImport[]> {
  await del(id, store);
  return listImports();
}
