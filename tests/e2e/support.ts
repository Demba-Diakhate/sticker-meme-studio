import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { loadE2eEnv } from './env';

export const E2E_PASSWORD = 'E2eTest!234';

export type E2eUser = {
  id: string;
  email: string;
  password: string;
  displayName: string;
  role: 'user' | 'admin';
};

export function baseUrl(): string {
  return process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000';
}

export function serviceClient(): SupabaseClient {
  loadE2eEnv();
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.SUPABASE_SERVICE_ROLE_KEY as string,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

export function runId(): string {
  return `e2e-${Date.now().toString(36)}-${randomUUID().slice(0, 6)}`;
}

export async function createFixtureUser(input: {
  email: string;
  displayName: string;
  role?: 'user' | 'admin';
}): Promise<E2eUser> {
  const service = serviceClient();
  const { data, error } = await service.auth.admin.createUser({
    email: input.email,
    password: E2E_PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: input.displayName },
  });
  if (error || !data.user) {
    throw new Error(`Création du compte E2E impossible : ${error?.message ?? 'aucun utilisateur'}`);
  }

  const role = input.role ?? 'user';
  if (role === 'admin') {
    const { error: roleError } = await service
      .from('profiles')
      .update({ role })
      .eq('id', data.user.id);
    if (roleError) throw new Error(`Élévation E2E impossible : ${roleError.message}`);
  }

  return {
    id: data.user.id,
    email: input.email,
    password: E2E_PASSWORD,
    displayName: input.displayName,
    role,
  };
}

export async function findUserIdByDisplayName(displayName: string): Promise<string> {
  const service = serviceClient();
  const { data, error } = await service
    .from('profiles')
    .select('id')
    .eq('display_name', displayName)
    .maybeSingle();
  if (error || !data) {
    throw new Error(`Profil E2E introuvable : ${error?.message ?? displayName}`);
  }
  return data.id as string;
}

async function listStorageFiles(
  service: SupabaseClient,
  bucket: string,
  prefix: string
): Promise<string[]> {
  const { data, error } = await service.storage.from(bucket).list(prefix, { limit: 1000 });
  if (error) throw new Error(`Listage ${bucket}/${prefix} impossible : ${error.message}`);

  const paths: string[] = [];
  for (const item of data ?? []) {
    const path = `${prefix}/${item.name}`;
    if (item.id === null) {
      paths.push(...(await listStorageFiles(service, bucket, path)));
    } else {
      paths.push(path);
    }
  }
  return paths;
}

async function removeStorageFiles(
  service: SupabaseClient,
  bucket: string,
  paths: string[]
): Promise<void> {
  for (let index = 0; index < paths.length; index += 100) {
    const chunk = paths.slice(index, index + 100);
    const { error } = await service.storage.from(bucket).remove(chunk);
    if (error) throw new Error(`Suppression ${bucket} impossible : ${error.message}`);
  }
}

/** Nettoie les comptes, lignes et fichiers créés par une exécution E2E. */
export async function cleanupFixtureUsers(users: Array<E2eUser | undefined>): Promise<void> {
  const service = serviceClient();

  for (const user of users) {
    if (!user?.id) continue;

    const [creationFiles, projectFiles, thumbnailFiles] = await Promise.all([
      Promise.all(
        ['creations/meme', 'creations/sticker'].map((prefix) =>
          listStorageFiles(service, 'creations', `${prefix}/${user.id}`).catch(() => [])
        )
      ),
      listStorageFiles(service, 'projects', user.id).catch(() => []),
      listStorageFiles(service, 'thumbnails', user.id).catch(() => []),
    ]);

    await removeStorageFiles(service, 'creations', creationFiles.flat());
    await removeStorageFiles(service, 'projects', projectFiles);
    await removeStorageFiles(service, 'thumbnails', thumbnailFiles);

    await service.from('uploads').delete().eq('user_id', user.id);
    await service.from('creations').delete().eq('user_id', user.id);
    await service.from('projects').delete().eq('user_id', user.id);

    const { error } = await service.auth.admin.deleteUser(user.id);
    if (error) throw new Error(`Suppression du compte E2E impossible : ${error.message}`);
  }
}

export async function login(
  page: Page,
  email: string,
  password: string,
  next = '/dashboard'
): Promise<void> {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await expect(page.locator('input[name="next"]')).toHaveValue(next);
  await page.getByLabel('Adresse email').fill(email);
  await page.getByLabel('Mot de passe').fill(password);
  await page.getByRole('button', { name: 'Se connecter' }).click();

  const expectedUrl = new RegExp(`${next.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
  try {
    await page.waitForURL(expectedUrl, { timeout: 30_000 });
  } catch {
    const alerts = (await page.getByRole('alert').allInnerTexts()).filter((text) => text.trim());
    const hiddenNext = await page.locator('input[name="next"]').inputValue().catch(() => null);
    throw new Error(
      `Connexion impossible : URL ${page.url()}, next ${hiddenNext}, alertes ${JSON.stringify(alerts)}`
    );
  }
  await expect(page).toHaveURL(expectedUrl);
}

export async function openAuthenticatedPage(
  browser: Browser,
  storageState: NonNullable<Parameters<Browser['newContext']>[0]>['storageState'],
  path = '/dashboard'
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ storageState, baseURL: baseUrl() });
  const page = await context.newPage();
  await page.goto(path);
  return { context, page };
}

export function pngDimensions(bytes: Uint8Array): { width: number; height: number } {
  const png = Buffer.from(bytes);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (png.length < 24 || !png.subarray(0, 8).equals(signature)) {
    throw new Error('Fichier PNG invalide.');
  }
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

export async function readDownloadBytes(path: string | null): Promise<Uint8Array> {
  if (!path) throw new Error('Aucun fichier téléchargé.');
  return await readFile(path);
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(1);
}
