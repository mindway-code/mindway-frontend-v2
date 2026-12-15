import { test, expect, type APIResponse } from '@playwright/test';
import { randomUUID } from 'node:crypto';
const api = process.env['PLAYWRIGHT_API_URL'] ?? 'http://localhost:4207/api';
async function data<T>(r: APIResponse): Promise<T> {
  const text = await r.text();
  expect(r.ok(), `${r.status()} ${text}`).toBeTruthy();
  return (JSON.parse(text) as { data: T }).data;
}
test('settings connects by code, persists, cancels and disconnects without deleting shared records', async ({
  page,
  request,
}) => {
  const actors: Array<{ token: string; email: string }> = [];
  const password = `Connection-${randomUUID()}!`;
  const run = randomUUID();
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  let childId = '';
  try {
    for (const role of ['common', 'therapist', 'professional']) {
      const email = `connections-${role}-${run}@example.test`;
      const result = await data<{ accessToken: string }>(
        await request.post(`${api}/auth/register`, {
          data: { name: `Conexões ${role}`, email, role, password, confirmPassword: password },
        }),
      );
      actors.push({ token: result.accessToken, email });
    }
    const [owner, therapist, observer] = actors;
    const child = await data<{ id: string; accessCode: string }>(
      await request.post(`${api}/children`, {
        headers: auth(owner.token),
        data: { name: 'Clara Conexões', age: 8, birthDate: '2018-04-12T00:00:00.000Z' },
      }),
    );
    childId = child.id;
    await data(
      await request.post(`${api}/association-children`, {
        headers: auth(observer.token),
        data: { accessCode: child.accessCode },
      }),
    );
    expect((await request.get(`${api}/association-children`)).status()).toBe(401);
    expect((await request.delete(`${api}/association-children/${childId}`)).status()).toBe(401);
    expect(
      (
        await request.delete(`${api}/association-children/invalid`, {
          headers: auth(therapist.token),
        })
      ).status(),
    ).toBe(400);
    await page.goto('/login');
    await page.locator('[formControlName=email]').fill(therapist.email);
    await page.locator('[formControlName=password]').fill(password);
    await page.locator('button[type=submit]').click();
    await page.waitForURL((url) => !url.pathname.includes('login'));
    await page.goto('/settings');
    await page.getByRole('button', { name: /Crianças conectadas/ }).click();
    await expect(
      page.getByText('Você ainda não conectou nenhuma criança por código.'),
    ).toBeVisible();
    await page.getByLabel('Código de acesso', { exact: true }).fill('INVALID0');
    await page.getByRole('button', { name: 'Conectar criança', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('Código não encontrado');
    await page.getByLabel('Código de acesso', { exact: true }).fill(child.accessCode);
    await page.getByRole('button', { name: 'Conectar criança', exact: true }).click();
    await expect(page.locator('.links-child')).toHaveCount(1);
    await page.reload();
    await expect(page.locator('.links-child')).toContainText('Clara Conexões');
    await page.getByLabel('Código de acesso', { exact: true }).fill(child.accessCode);
    await page.getByRole('button', { name: 'Conectar criança', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Você já tem acesso' })).toBeVisible();
    await expect(page.locator('.links-child')).toHaveCount(1);
    const report = await data<{ id: string }>(
      await request.post(`${api}/reports-children/child/${childId}`, {
        headers: auth(therapist.token),
        data: { title: 'Registro preservado após desconexão' },
      }),
    );
    await page.getByRole('button', { name: 'Desconectar Clara Conexões', exact: true }).click();
    await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
    await expect(page.locator('.links-child')).toHaveCount(1);
    await page.getByRole('button', { name: 'Desconectar Clara Conexões', exact: true }).click();
    await page.getByRole('button', { name: 'Confirmar desconexão', exact: true }).click();
    await expect(page.locator('.links-child')).toHaveCount(0);
    await page.reload();
    await expect(
      page.getByText('Você ainda não conectou nenhuma criança por código.'),
    ).toBeVisible();
    for (const path of [
      `children/${childId}`,
      `children/${childId}/anamnesis`,
      `children/${childId}/activity-history`,
      `reports-children/${report.id}`,
    ]) {
      expect(
        (await request.get(`${api}/${path}`, { headers: auth(therapist.token) })).status(),
      ).toBe(403);
    }
    await data(
      await request.get(`${api}/reports-children/${report.id}`, { headers: auth(owner.token) }),
    );
    await data(
      await request.get(`${api}/children/${childId}/activity-history`, {
        headers: auth(observer.token),
      }),
    );
    await data(
      await request.delete(`${api}/association-children/${childId}`, {
        headers: auth(therapist.token),
      }),
    );
    // A responsible user's self-disconnect cannot remove responsibility.
    await data(
      await request.delete(`${api}/association-children/${childId}`, {
        headers: auth(owner.token),
      }),
    );
    await data(await request.get(`${api}/children/${childId}`, { headers: auth(owner.token) }));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      await page.evaluate(() => innerWidth),
    );
  } finally {
    if (childId && actors[0])
      await data(
        await request.delete(`${api}/children/${childId}`, { headers: auth(actors[0].token) }),
      );
    for (const actor of actors.reverse())
      await data(await request.delete(`${api}/users/me`, { headers: auth(actor.token) }));
  }
});
