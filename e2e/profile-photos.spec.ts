import { test, expect } from '@playwright/test';
import path from 'node:path';

const accounts = [
  ['Lucas', 'lucas@lucas.com', 'lucas', '9c3a726f-f994-4c22-8794-67c69552c315'],
  [
    'Clinica Integra',
    'clinica.demo.283e3a@example.com',
    'clinica',
    '1cf616c2-b011-433b-bbd3-c7456003645e',
  ],
  [
    'Camila Azevedo',
    'terapeuta.demo.283e3a@example.com',
    'camila',
    '487fb585-553f-4b64-b4d9-0eb053233cce',
  ],
  [
    'Rafael Monteiro',
    'medico.demo.283e3a@example.com',
    'rafael',
    'ed7bba43-1b0c-4f89-aec3-18b4c7e79a30',
  ],
  [
    'Colegio Caminhos do Saber',
    'escola.demo.283e3a@example.com',
    'escola',
    '96f0d7d5-7032-429f-9f01-6fbc92e5ecbd',
  ],
];

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

for (const [name, email, image, id] of accounts) {
  test(`demo photos: ${name}`, async ({ page }, info) => {
    test.skip(
      !process.env['PHOTO_PARENT_PASSWORD'] || !process.env['PHOTO_DEMO_PASSWORD'],
      'Requires demo credentials via environment variables',
    );
    test.setTimeout(180_000);
    // Optional read-only API bridge lets the local Docker frontend render the same
    // demo identities before deployment, without changing its development proxy.
    if (process.env['PHOTO_API_ORIGIN']) {
      await page.route('**/api/**', async (route) => {
        const request = route.request();
        const pathname = new URL(request.url()).pathname;
        if (request.method() !== 'GET' && !pathname.startsWith('/api/auth/')) {
          throw new Error(
            `Photo testing must not mutate API data: ${request.method()} ${pathname}`,
          );
        }
        try {
          const response = await route.fetch({
            url: `${process.env['PHOTO_API_ORIGIN']}${pathname}${new URL(request.url()).search}`,
            timeout: 90_000,
          });
          await route.fulfill({ response });
        } catch {
          if (!page.isClosed()) throw new Error(`Demo API request failed: ${pathname}`);
        }
      });
    }
    const businessWrites: string[] = [];
    page.on('request', (r) => {
      if (
        r.url().includes('/api/') &&
        !r.url().includes('/api/auth/') &&
        !['GET', 'OPTIONS'].includes(r.method())
      )
        businessWrites.push(r.url());
    });
    await page.goto('/login');
    await page.locator('[formControlName=email]').fill(email);
    await page
      .locator('[formControlName=password]')
      .fill(process.env[image === 'lucas' ? 'PHOTO_PARENT_PASSWORD' : 'PHOTO_DEMO_PASSWORD']!);
    await page.locator('button[type=submit]').click();
    await page.waitForURL((url) => !url.pathname.includes('login'), { timeout: 90_000 });
    await page.goto('/settings?section=account');
    const avatar = page.locator('.settings-photo-row img');
    await expect(avatar).toHaveAttribute('src', `/assets/demo-profiles/${image}.webp`, {
      timeout: 30_000,
    });
    await expect
      .poll(
        () => avatar.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
        { timeout: 15_000 },
      )
      .toBe(true);
    await expect
      .poll(() =>
        page.evaluate((userId) => localStorage.getItem(`mindway-account-photo-${userId}`), id),
      )
      .toBe(`/assets/demo-profiles/${image}.webp`);
    await page.reload();
    await expect(avatar).toHaveAttribute('src', `/assets/demo-profiles/${image}.webp`, {
      timeout: 30_000,
    });
    await page.screenshot({ path: `tmp/photos-${info.project.name}-${image}.png`, fullPage: true });
    if (image === 'lucas') {
      await page
        .locator('#account-photo')
        .setInputFiles(path.resolve('src/assets/demo-profiles/rafael.webp'));
      await expect(avatar).toHaveAttribute('src', /^data:image\/webp;base64,/);
      await page.reload();
      await expect(avatar).toHaveAttribute('src', /^data:image\/webp;base64,/, { timeout: 30_000 });
      await page.getByRole('button', { name: 'Remover', exact: true }).click();
      await page.reload();
      await expect(page.locator('.settings-photo-row')).toBeVisible({ timeout: 30_000 });
      await expect(avatar).toHaveCount(0);
      expect(
        await page.evaluate(
          (userId) => localStorage.getItem(`mindway-account-photo-${userId}`),
          id,
        ),
      ).toBe('');
      await page.evaluate(
        (userId) => localStorage.removeItem(`mindway-account-photo-${userId}`),
        id,
      );
    }
    await page.goto('/child-profile');
    const children = page.locator('.directory-card__avatar img');
    await expect(children).toHaveCount(5, { timeout: 30_000 });
    for (const img of await children.all()) {
      await expect
        .poll(() =>
          img.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0),
        )
        .toBe(true);
    }
    await page.screenshot({
      path: `tmp/photos-children-${info.project.name}-${image}.png`,
      fullPage: true,
    });
    if (image === 'lucas') {
      const childId = '78545131-3f10-4be0-a879-657e528d0215';
      await page.getByRole('button', { name: 'Ver mais sobre Gustavo', exact: true }).click();
      await expect(page.locator('#child-photo')).toBeAttached();
      await page
        .locator('#child-photo')
        .setInputFiles(path.resolve('src/assets/demo-profiles/rafael.webp'));
      await expect(page.locator('.profile-preview__child img')).toHaveAttribute(
        'src',
        /^data:image\/webp;base64,/,
      );
      await page.getByRole('button', { name: 'Remover foto da criança', exact: true }).click();
      await expect(page.locator('.profile-preview__child img')).toHaveCount(0);
      expect(
        await page.evaluate(
          (child) => JSON.parse(localStorage.getItem(`mindway-child-profile-${child}`)!).photo,
          childId,
        ),
      ).toBeNull();
      await page.reload();
      await expect(page.locator('.profile-preview__child')).toBeVisible({ timeout: 30_000 });
      await expect(page.locator('.profile-preview__child img')).toHaveCount(0);
      await page.evaluate((child) => {
        const key = `mindway-child-profile-${child}`;
        const existing = JSON.parse(localStorage.getItem(key) || '{}');
        localStorage.setItem(
          key,
          JSON.stringify({
            ...existing,
            photo: '/assets/demo-profiles/laura-baby.webp',
            photoRemoved: false,
            sections: [{ notes: 'Preserve this draft' }],
          }),
        );
      }, childId);
      await page.goto('/child-profile');
      await expect(page.locator('.directory-card__avatar img[src$="laura-baby.webp"]')).toHaveCount(
        2,
      );
      for (const route of ['/anamnesis', '/access-history', '/reports-child']) {
        await page.goto(route);
        await expect(page.locator('img[src$="laura-baby.webp"]').first()).toBeAttached({
          timeout: 30_000,
        });
      }
      expect(
        await page.evaluate(
          (child) =>
            JSON.parse(localStorage.getItem(`mindway-child-profile-${child}`)!).sections[0].notes,
          childId,
        ),
      ).toBe('Preserve this draft');
    }
    expect(businessWrites).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
  });
}
