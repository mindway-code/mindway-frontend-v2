import { expect, test, type APIRequestContext, type APIResponse } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const apiUrl = process.env['PLAYWRIGHT_API_URL'] ?? 'http://localhost:3333/api';

async function data<T>(response: APIResponse): Promise<T> {
  const body = await response.text();
  expect(response.ok(), `${response.status()} ${response.url()} ${body}`).toBeTruthy();
  return (JSON.parse(body) as { data: T }).data;
}

test('persists a profile access and serves the activity-history contract', async ({ request }: { request: APIRequestContext }) => {
  const suffix = randomUUID();
  const password = `History-${suffix}!`;
  const registration = await data<{ accessToken: string }>(await request.post(`${apiUrl}/auth/register`, {
    data: { name: 'Responsável Histórico E2E', email: `history-${suffix}@example.test`, password, confirmPassword: password, role: 'common' },
  }));
  const headers = { Authorization: `Bearer ${registration.accessToken}` };
  let childId = '';

  try {
    const child = await data<{ id: string }>(await request.post(`${apiUrl}/children`, {
      headers,
      data: { name: 'Criança Histórico E2E', age: 8, birthDate: '2018-01-01T00:00:00.000Z' },
    }));
    childId = child.id;

    await data(await request.get(`${apiUrl}/children/${childId}`, { headers }));
    const response = await request.get(`${apiUrl}/children/${childId}/activity-history?page=1&pageSize=10`, { headers });
    const history = await data<{
      items: Array<{ childId: string; area: string; action: string; actor: { name: string; role: string } }>;
      summary: { totalAccesses: number; totalChanges: number; distinctUsers: number; lastAccess: { action: string } | null };
    }>(response);

    expect(history.items.map(({ area, action }) => `${area}:${action}`)).toEqual(expect.arrayContaining(['CHILD_PROFILE:CREATED', 'CHILD_PROFILE:ACCESSED']));
    expect(history.summary).toMatchObject({ totalAccesses: 1, totalChanges: 1, distinctUsers: 1, lastAccess: { action: 'ACCESSED' } });
  } finally {
    if (childId) await request.delete(`${apiUrl}/children/${childId}`, { headers });
    await request.delete(`${apiUrl}/users/me`, { headers });
  }
});
