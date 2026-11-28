import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { E2E_PASSWORD, baseUrl, login, runId, serviceClient } from './support';

test.describe.configure({ mode: 'serial' });

const id = runId();
const ownerEmail = `e2e-security-owner-${id}@example.test`;
const visitorEmail = `e2e-security-visitor-${id}@example.test`;

let service: SupabaseClient;
let ownerId: string;
let visitorId: string;
let projectId: string;
let creationId: string;

async function signedInPage(browser: Browser, email: string): Promise<{ context: Awaited<ReturnType<Browser['newContext']>>; page: Page }> {
  const context = await browser.newContext({ baseURL: baseUrl() });
  const page = await context.newPage();
  await login(page, email, E2E_PASSWORD);
  return { context, page };
}

test.beforeAll(async () => {
  service = serviceClient();

  const owner = await service.auth.admin.createUser({
    email: ownerEmail,
    password: E2E_PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: `E2E security owner ${id}` },
  });
  const visitor = await service.auth.admin.createUser({
    email: visitorEmail,
    password: E2E_PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: `E2E security visitor ${id}` },
  });
  if (!owner.data.user || !visitor.data.user) {
    throw new Error('Création des comptes de sécurité impossible.');
  }
  ownerId = owner.data.user.id;
  visitorId = visitor.data.user.id;

  const project = await service
    .from('projects')
    .insert({
      user_id: ownerId,
      title: `Projet sécurité ${id}`,
      type: 'meme',
      canvas_data: {
        version: 1,
        mode: 'meme',
        width: 1080,
        height: 1080,
        background: '#0f172a',
        objects: [],
      },
    })
    .select('id')
    .single();
  if (project.error || !project.data) throw new Error(project.error?.message ?? 'Projet non créé.');
  projectId = project.data.id;

  const creation = await service
    .from('creations')
    .insert({
      user_id: ownerId,
      title: `Création sécurité ${id}`,
      type: 'meme',
      slug: `securite-${id}`,
      image_url: 'https://example.invalid/phase8.png',
      file_format: 'png',
      width: 1080,
      height: 1080,
      status: 'published',
    })
    .select('id')
    .single();
  if (creation.error || !creation.data) {
    throw new Error(creation.error?.message ?? 'Création non publiée.');
  }
  creationId = creation.data.id;
});

test.afterAll(async () => {
  await service.from('creations').delete().eq('id', creationId);
  await service.from('projects').delete().eq('id', projectId);
  await service.auth.admin.deleteUser(visitorId);
  await service.auth.admin.deleteUser(ownerId);
});

test('anonyme : routes privées refusées et tables internes invisibles en RLS', async ({ request }) => {
  expect((await request.get('/api/projects')).status()).toBe(401);
  expect((await request.get('/api/favorites')).status()).toBe(401);
  expect((await request.get('/api/admin/reports')).status()).toBe(401);

  const anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
  for (const table of ['uploads', 'reports', 'moderation_logs', 'projects'] as const) {
    const { data, error } = await anon.from(table).select('id');
    expect(error, table).toBeNull();
    expect(data, table).toEqual([]);
  }
});

test('projets : le visiteur ne lit pas le projet de l’auteur', async ({ browser, request }) => {
  expect((await request.get(`/api/projects/${projectId}`)).status()).toBe(401);

  const owner = await signedInPage(browser, ownerEmail);
  try {
    expect((await owner.page.request.get(`/api/projects/${projectId}`)).status()).toBe(200);
  } finally {
    await owner.context.close();
  }

  const visitor = await signedInPage(browser, visitorEmail);
  try {
    expect((await visitor.page.request.get(`/api/projects/${projectId}`)).status()).toBe(404);
  } finally {
    await visitor.context.close();
  }
});

test('likes et favoris : unicité, isolation et compteur serveur', async ({ browser }) => {
  const visitor = await signedInPage(browser, visitorEmail);
  const owner = await signedInPage(browser, ownerEmail);

  try {
    expect((await visitor.page.request.post(`/api/creations/${creationId}/like`)).status()).toBe(200);
    expect((await visitor.page.request.post(`/api/creations/${creationId}/like`)).status()).toBe(200);
    expect((await visitor.page.request.post(`/api/creations/${creationId}/favorite`)).status()).toBe(200);
    expect((await visitor.page.request.post(`/api/creations/${creationId}/favorite`)).status()).toBe(200);

    const visitorDetail = await visitor.page.request.get(`/api/creations/${creationId}`);
    expect(visitorDetail.status()).toBe(200);
    const visitorBody = (await visitorDetail.json()) as {
      viewer: { liked: boolean; favorited: boolean };
      creation: { likesCount: number };
    };
    expect(visitorBody.viewer).toEqual({ liked: true, favorited: true });
    const stored = await service
      .from('creations')
      .select('likes_count')
      .eq('id', creationId)
      .maybeSingle();
    expect(stored.error).toBeNull();
    expect(stored.data?.likes_count).toBe(1);
    expect(visitorBody.creation.likesCount).toBe(1);

    const favorites = await visitor.page.request.get('/api/favorites');
    expect(favorites.status()).toBe(200);
    expect(((await favorites.json()) as { items: unknown[] }).items).toHaveLength(1);

    const ownerFavorites = await owner.page.request.get('/api/favorites');
    expect(((await ownerFavorites.json()) as { items: unknown[] }).items).toHaveLength(0);

    expect((await visitor.page.request.delete(`/api/creations/${creationId}/like`)).status()).toBe(200);
    expect((await visitor.page.request.delete(`/api/creations/${creationId}/favorite`)).status()).toBe(200);
    const afterDelete = await visitor.page.request.get(`/api/creations/${creationId}`);
    const afterBody = (await afterDelete.json()) as {
      viewer: { liked: boolean; favorited: boolean };
      creation: { likesCount: number };
    };
    expect(afterBody.viewer).toEqual({ liked: false, favorited: false });
    expect(afterBody.creation.likesCount).toBe(0);
  } finally {
    await owner.context.close();
    await visitor.context.close();
  }
});

test('administration : refus JSON 403 et élévation de rôle impossible', async ({ browser }) => {
  const visitor = await signedInPage(browser, visitorEmail);
  try {
    const reports = await visitor.page.request.get('/api/admin/reports');
    expect(reports.status()).toBe(403);
    expect((await reports.json()) as { error: string }).toEqual({
      error: expect.stringContaining('administrateur'),
    });
  } finally {
    await visitor.context.close();
  }

  const anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
  const { data, error } = await anon.auth.signInWithPassword({
    email: visitorEmail,
    password: E2E_PASSWORD,
  });
  expect(error).toBeNull();
  const authenticated = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
    {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: `Bearer ${data?.session?.access_token ?? ''}` } },
    }
  );
  const roleAttempt = await authenticated
    .from('profiles')
    .update({ role: 'admin' })
    .eq('id', visitorId);
  expect(roleAttempt.error?.code).toBe('P0001');

  const { data: profile } = await service
    .from('profiles')
    .select('role')
    .eq('id', visitorId)
    .maybeSingle();
  expect(profile?.role).toBe('user');
});

test('upload : authentification requise et signature binaire vérifiée', async ({ browser, request }) => {
  const anonymous = await request.post('/api/uploads', {
    multipart: {
      file: { name: 'faux.png', mimeType: 'image/png', buffer: Buffer.from('pas un png') },
      type: 'meme',
    },
  });
  expect(anonymous.status()).toBe(401);

  const visitor = await signedInPage(browser, visitorEmail);
  try {
    const forged = await visitor.page.request.post('/api/uploads', {
      multipart: {
        file: { name: 'faux.png', mimeType: 'image/png', buffer: Buffer.from('pas un png') },
        type: 'meme',
      },
    });
    expect(forged.status()).toBe(400);

    const { data, error } = await service.from('uploads').select('id').eq('user_id', visitorId);
    expect(error).toBeNull();
    expect(data).toEqual([]);
  } finally {
    await visitor.context.close();
  }
});
