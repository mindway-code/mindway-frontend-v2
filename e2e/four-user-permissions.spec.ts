import { expect, test, type APIRequestContext, type APIResponse } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const api = process.env['PLAYWRIGHT_API_URL'] ?? 'http://localhost:4207/api';
type Actor = { role: string; token: string };

async function data<T>(response: APIResponse): Promise<T> {
  const body = await response.text();
  expect(response.ok(), `${response.status()} ${response.url()} ${body}`).toBeTruthy();
  return (JSON.parse(body) as { data: T }).data;
}

function headers(actor: Actor) {
  return { Authorization: `Bearer ${actor.token}` };
}

test('four Brazilian users complete the child and report flow with two concurrent readers', async ({
  request,
  page,
}) => {
  const suffix = randomUUID();
  const actors: Actor[] = [];
  let familyActor: Actor | undefined;
  let childId = '';

  async function register(name: string, role: string): Promise<Actor> {
    const password = `Mindway-${randomUUID()}!`;
    const result = await data<{ accessToken: string }>(
      await request.post(`${api}/auth/register`, {
        data: {
          name,
          email: `carga-${role}-${suffix}@example.test`,
          password,
          confirmPassword: password,
          role,
        },
      }),
    );
    const actor = { role, token: result.accessToken };
    actors.push(actor);
    return actor;
  }

  try {
    await page.goto('/');
    await expect(page.locator('app-root')).toBeVisible();

    const [family, therapist] = await Promise.all([
      register('Mariana Oliveira', 'common'),
      register('Dra. Camila Souza', 'therapist'),
    ]);
    familyActor = family;
    const child = await data<{ id: string; accessCode: string }>(
      await request.post(`${api}/children`, {
        headers: headers(family),
        data: {
          name: 'Ana Clara Oliveira',
          age: 8,
          birthDate: '2018-04-12T00:00:00.000Z',
          observation: 'Acompanhamento escolar e terapêutico.',
        },
      }),
    );
    childId = child.id;

    const [update, association] = await Promise.all([
      request.patch(`${api}/children/${childId}`, {
        headers: headers(family),
        data: { observation: 'Perfil atualizado pela família.' },
      }),
      request.post(`${api}/association-children`, {
        headers: headers(therapist),
        data: { accessCode: child.accessCode },
      }),
    ]);
    expect(update.ok()).toBeTruthy();
    expect(association.ok()).toBeTruthy();
    expect((await data<{ observation: string }>(update)).observation).toBe(
      'Perfil atualizado pela família.',
    );

    const therapistReport = await data<{ id: string }>(
      await request.post(`${api}/reports-children/child/${childId}`, {
        headers: headers(therapist),
        data: { title: 'Acompanhamento terapêutico', behavior: 'Participa das atividades.' },
      }),
    );
    expect(
      (
        await request.patch(`${api}/reports-children/${therapistReport.id}/draft`, {
          headers: headers(family),
          data: { title: 'Alteração por outra pessoa' },
        })
      ).status(),
    ).toBe(403);
    await data(
      await request.post(`${api}/reports-children/${therapistReport.id}/submissions`, {
        headers: headers(therapist),
        data: {},
      }),
    );

    const [professional, enterprise] = await Promise.all([
      register('Dr. Rafael Mendes', 'professional'),
      register('Instituto Escola e Clínica Aurora', 'enterprise'),
    ]);
    const beforeAssociation = await Promise.all(
      [professional, enterprise].flatMap((actor) => [
        request.get(`${api}/reports-children/${therapistReport.id}`, { headers: headers(actor) }),
        request.get(`${api}/children/${childId}/activity-history`, { headers: headers(actor) }),
      ]),
    );
    for (const response of beforeAssociation) expect(response.status()).toBe(403);
    const links = await Promise.all(
      [professional, enterprise].map((actor) =>
        request.post(`${api}/association-children`, {
          headers: headers(actor),
          data: { accessCode: child.accessCode },
        }),
      ),
    );
    for (const link of links) expect(link.ok()).toBeTruthy();

    const [professionalView, schoolReport] = await Promise.all([
      request.get(`${api}/reports-children/${therapistReport.id}`, {
        headers: headers(professional),
      }),
      request.post(`${api}/reports-children/child/${childId}`, {
        headers: headers(enterprise),
        data: { title: 'Relatório escolar', behavior: 'Participa das atividades em grupo.' },
      }),
    ]);
    expect((await data<{ id: string }>(professionalView)).id).toBe(therapistReport.id);
    const school = await data<{ id: string }>(schoolReport);
    await data(
      await request.post(`${api}/reports-children/${school.id}/submissions`, {
        headers: headers(enterprise),
        data: {},
      }),
    );

    const [history, reports, clinicHistory, forbiddenUpdate] = await Promise.all([
      request.get(`${api}/children/${childId}/activity-history`, { headers: headers(family) }),
      request.get(`${api}/reports-children/child/${childId}`, { headers: headers(enterprise) }),
      request.get(`${api}/children/${childId}/activity-history`, { headers: headers(enterprise) }),
      request.patch(`${api}/children/${childId}`, {
        headers: headers(therapist),
        data: { observation: 'Unauthorized change' },
      }),
    ]);
    expect((await data<{ items: Array<{ area: string; action: string }> }>(history)).items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ area: 'CHILD_PROFILE', action: 'UPDATED' }),
      ]),
    );
    expect((await data<Array<{ id: string }>>(reports)).map((report) => report.id)).toEqual(
      expect.arrayContaining([therapistReport.id, school.id]),
    );
    expect(clinicHistory.status()).toBe(200);
    for (const actor of [therapist, professional, enterprise]) {
      const linkedHistory = await data<{ items: Array<{ area: string; action: string }> }>(
        await request.get(`${api}/children/${childId}/activity-history`, {
          headers: headers(actor),
        }),
      );
      expect(linkedHistory.items).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ area: 'CHILD_PROFILE', action: 'UPDATED' }),
        ]),
      );
    }
    expect(forbiddenUpdate.status()).toBe(403);
    expect(
      (
        await request.get(`${api}/reports-children/${therapistReport.id}/revisions`, {
          headers: headers(enterprise),
        })
      ).ok(),
    ).toBeTruthy();

    const rounds = Number(process.env['LOAD_ROUNDS'] ?? 10);
    expect(Number.isInteger(rounds) && rounds >= 0 && rounds <= 50).toBeTruthy();
    const timings: number[] = [];
    const started = performance.now();
    for (let index = 0; index < rounds; index++) {
      const pairStarted = performance.now();
      const pair = await Promise.all([
        request.get(`${api}/reports-children/${therapistReport.id}`, {
          headers: headers(professional),
        }),
        request.get(`${api}/reports-children/child/${childId}`, { headers: headers(enterprise) }),
      ]);
      for (const response of pair) expect(response.ok()).toBeTruthy();
      timings.push(performance.now() - pairStarted);
    }
    test.info().annotations.push({
      type: 'load',
      description: `${rounds * 2} requests, two users per round, ${Math.round(performance.now() - started)} ms total, slowest pair ${Math.round(Math.max(0, ...timings))} ms`,
    });
  } finally {
    if (childId && familyActor) {
      const response = await request.delete(`${api}/children/${childId}`, {
        headers: headers(familyActor),
      });
      expect(response.ok(), `child cleanup: ${response.status()}`).toBeTruthy();
    }
    for (const actor of actors.reverse()) {
      const response = await request.delete(`${api}/users/me`, { headers: headers(actor) });
      expect(response.ok(), `user cleanup: ${actor.role} ${response.status()}`).toBeTruthy();
    }
  }
});
