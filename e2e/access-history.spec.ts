import { expect, test, type Page, type Route } from '@playwright/test';

const child = {
  id: 'child-activity-1',
  responsibleId: 'responsible-1',
  secondaryResponsibleId: null,
  name: 'Lia Martins',
  age: 8,
  birthDate: '2018-04-12T00:00:00.000Z',
  observation: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-11-20T00:00:00.000Z',
};

const records = [
  {
    id: 'activity-1',
    childId: child.id,
    actor: { userId: 'user-1', name: 'Marina Souza', role: 'therapist' },
    area: 'CHILD_PROFILE',
    action: 'ACCESSED',
    section: 'PROFILE',
    occurredAt: '2026-11-21T16:35:00.000Z',
  },
  {
    id: 'activity-2',
    childId: child.id,
    actor: { userId: 'user-2', name: 'Carlos Lima', role: 'professional' },
    area: 'ANAMNESIS',
    action: 'UPDATED',
    section: 'HEALTH',
    occurredAt: '2026-11-21T14:10:00.000Z',
  },
  {
    id: 'activity-3',
    childId: child.id,
    actor: { userId: 'user-1', name: 'Marina Souza', role: 'therapist' },
    area: 'REPORT',
    action: 'SUBMITTED',
    section: 'REVISION',
    occurredAt: '2026-11-20T18:20:00.000Z',
  },
  {
    id: 'activity-4',
    childId: child.id,
    actor: { userId: 'user-3', name: 'Renata Alves', role: 'common' },
    area: 'REPORT',
    action: 'VALIDATED',
    section: 'REVISION',
    occurredAt: '2026-11-20T18:32:00.000Z',
  },
];

async function mockApi(page: Page, requestedHistoryUrls: string[]): Promise<void> {
  await page.route('**/api/**', async (route: Route) => {
    const url = new URL(route.request().url());
    const json = (body: unknown) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

    if (url.pathname.endsWith('/users/me')) {
      return json({
        success: true,
        data: { id: 'responsible-1', name: 'Renata Alves', role: 'common' },
      });
    }
    if (url.pathname.endsWith('/children/me')) {
      return json({ success: true, data: [child] });
    }
    if (url.pathname.endsWith(`/children/${child.id}/activity-history`)) {
      requestedHistoryUrls.push(url.toString());
      const role = url.searchParams.get('role');
      const area = url.searchParams.get('area');
      const action = url.searchParams.get('action');
      const filtered = records.filter(
        (record) =>
          (!role || record.actor.role === role) &&
          (!area || record.area === area) &&
          (!action || record.action === action),
      );
      return json({
        success: true,
        data: {
          items: filtered,
          summary: {
            totalAccesses: 12,
            totalChanges: 8,
            distinctUsers: 3,
            lastAccess: { actor: records[0]!.actor, occurredAt: records[0]!.occurredAt },
          },
        },
        meta: { pagination: { page: 1, pageSize: 10, total: filtered.length, totalPages: 1 } },
      });
    }
    return route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, error: { code: 'NOT_FOUND', message: 'Not found' } }),
    });
  });
}

test('renders and filters the frontend-first child activity contract', async ({
  page,
}, testInfo) => {
  const requestedHistoryUrls: string[] = [];
  await mockApi(page, requestedHistoryUrls);
  await page.addInitScript(() =>
    sessionStorage.setItem('accessToken', 'playwright-contract-token'),
  );

  // The running Angular development server does not rewrite deep links. Enter through
  // the app shell, then let Angular's history listener perform the client-side navigation.
  await page.goto('/');
  await page.evaluate(() => {
    window.history.pushState({}, '', '/access-history');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });

  const main = page.locator('main.access-history');
  await expect(main.getByRole('heading', { name: 'Histórico de atividades' })).toBeVisible();
  await expect(main.getByText('12', { exact: true })).toBeVisible();
  await expect(main.getByText('8', { exact: true })).toBeVisible();
  await expect(main.getByText('3', { exact: true })).toBeVisible();
  await expect(main.getByText('Marina Souza').first()).toBeVisible();
  await expect(main.locator('tbody .activity-row')).toHaveCount(4);
  await expect(main.getByText('Instituição', { exact: true })).toHaveCount(0);

  const controls = main.locator('select, input[type="month"], input[type="search"], .access-clear');
  const controlCount = await controls.count();
  for (let index = 0; index < controlCount; index += 1) {
    const box = await controls.nth(index).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }

  await main.getByLabel('Função do usuário').selectOption('therapist');
  await expect.poll(() => requestedHistoryUrls.at(-1)).toContain('role=therapist');
  await expect(main.locator('tbody .activity-row')).toHaveCount(2);

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  expect(hasHorizontalOverflow).toBeFalsy();

  const screenshot = testInfo.outputPath(`access-history-${testInfo.project.name}.png`);
  await page.screenshot({ path: screenshot, fullPage: true });
  await testInfo.attach('access-history', { path: screenshot, contentType: 'image/png' });
});
