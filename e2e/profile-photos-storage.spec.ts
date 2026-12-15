import { test, expect } from '@playwright/test';
import {
  getAccountPhoto,
  getChildProfilePhoto,
  saveChildProfilePhoto,
} from '../src/app/shared/profile-photos';

test('photo storage preserves drafts, honors removal and survives unavailable storage', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map<string, string>();
  const child = { id: '78545131-3f10-4be0-a879-657e528d0215' };
  const key = `mindway-child-profile-${child.id}`;
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
  try {
    values.set(
      key,
      JSON.stringify({
        photo: null,
        sections: [{ notes: 'Existing notes' }],
        careProviders: [{ name: 'Camila' }],
      }),
    );
    expect(getChildProfilePhoto(child)).toBe('/assets/demo-profiles/gustavo.webp');
    expect(JSON.parse(values.get(key)!)).toMatchObject({
      sections: [{ notes: 'Existing notes' }],
      careProviders: [{ name: 'Camila' }],
    });
    saveChildProfilePhoto(child.id, 'data:image/png;base64,custom');
    expect(getChildProfilePhoto(child)).toBe('data:image/png;base64,custom');
    saveChildProfilePhoto(child.id, null);
    expect(getChildProfilePhoto(child)).toBeNull();
    expect(JSON.parse(values.get(key)!)).toMatchObject({
      photoRemoved: true,
      sections: [{ notes: 'Existing notes' }],
    });
    values.set(key, '{incomplete draft');
    expect(getChildProfilePhoto(child)).toBe('/assets/demo-profiles/gustavo.webp');
    expect(values.get(key)).toBe('{incomplete draft');
    values.set(key, JSON.stringify([{ notes: 'Legacy draft' }]));
    expect(getChildProfilePhoto(child)).toBe('/assets/demo-profiles/gustavo.webp');
    expect(JSON.parse(values.get(key)!)).toMatchObject({ sections: [{ notes: 'Legacy draft' }] });
    values.clear();
    storage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    expect(getChildProfilePhoto(child)).toBe('/assets/demo-profiles/gustavo.webp');
    expect(getAccountPhoto('9c3a726f-f994-4c22-8794-67c69552c315')).toBe(
      '/assets/demo-profiles/lucas.webp',
    );
    storage.getItem = () => {
      throw new Error('SecurityError');
    };
    expect(getChildProfilePhoto(child)).toBe('/assets/demo-profiles/gustavo.webp');
    expect(getAccountPhoto('unrelated-user')).toBeNull();
    expect(getChildProfilePhoto({ id: 'unrelated-child' })).toBeNull();
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
