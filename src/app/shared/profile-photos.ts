import type { UserRecord } from '../api/interfaces/user.interface';

// Fictional imagery for the explicitly selected demonstration profiles only.
// Custom uploads and explicit removal always take precedence over these defaults.
const asset = (name: string): string => `/assets/demo-profiles/${name}.webp`;
const demoAccounts: Record<string, string> = {
  '9c3a726f-f994-4c22-8794-67c69552c315': asset('lucas'),
  '1cf616c2-b011-433b-bbd3-c7456003645e': asset('clinica'),
  '487fb585-553f-4b64-b4d9-0eb053233cce': asset('camila'),
  'ed7bba43-1b0c-4f89-aec3-18b4c7e79a30': asset('rafael'),
  '96f0d7d5-7032-429f-9f01-6fbc92e5ecbd': asset('escola'),
};
const demoEmails: Record<string, string> = {
  'lucas@lucas.com': asset('lucas'),
  'clinica.demo.283e3a@example.com': asset('clinica'),
  'terapeuta.demo.283e3a@example.com': asset('camila'),
  'medico.demo.283e3a@example.com': asset('rafael'),
  'escola.demo.283e3a@example.com': asset('escola'),
};
const demoChildren: Record<string, string> = {
  '78545131-3f10-4be0-a879-657e528d0215': asset('gustavo'),
  'de05280b-b3f3-47b1-baa5-dbb5b5233ccd': asset('joao-a'),
  '1839252e-a7cf-4467-946d-873ad7f34100': asset('joao-b'),
  '17d4276d-a5ba-4fcb-92a8-fe15cc1ab00c': asset('jonas-toddler'),
  'd2fd2638-183c-4062-a322-65f2436cb30d': asset('laura-baby'),
};

export function getAccountPhoto(userId: string, fallback = demoAccounts[userId]): string | null {
  try {
    const key = `mindway-account-photo-${userId}`;
    const stored = localStorage.getItem(key);
    // An empty string records a deliberate removal, including for demo profiles.
    if (stored !== null) return stored || null;
    if (fallback) localStorage.setItem(key, fallback);
  } catch {
    // Storage can be blocked or full; bundled images still work in this case.
  }
  return fallback || null;
}

export function seedDemoAccountPhoto(user: UserRecord): void {
  getAccountPhoto(user.id, demoAccounts[user.id] ?? demoEmails[user.email?.toLowerCase() ?? '']);
}

export function getChildProfilePhoto(child: { id: string }): string | null {
  const data = child as { id: string } & Record<string, unknown>;
  const serverPhoto = ['photoUrl', 'avatarUrl', 'imageUrl', 'photo']
    .map((key) => data[key])
    .find((value): value is string => typeof value === 'string' && Boolean(value.trim()));
  const fallback = serverPhoto || demoChildren[child.id] || null;
  try {
    const key = `mindway-child-profile-${child.id}`;
    const saved = localStorage.getItem(key);
    const parsed: unknown = saved ? JSON.parse(saved) : {};
    if (!parsed || typeof parsed !== 'object') return fallback;
    const profile = parsed as Record<string, unknown>;
    if (profile['photoRemoved'] === true) return null;
    if (typeof profile['photo'] === 'string' && profile['photo']) return profile['photo'];
    if (typeof profile['photoUrl'] === 'string' && profile['photoUrl']) return profile['photoUrl'];
    if (fallback) {
      // Preserve all profile sections and migrate the legacy array draft shape.
      const draft = Array.isArray(parsed) ? { sections: parsed } : profile;
      localStorage.setItem(key, JSON.stringify({ ...draft, photo: fallback }));
    }
  } catch {
    // Never overwrite an unreadable draft or require storage for rendering.
  }
  return fallback;
}

export function saveChildProfilePhoto(childId: string, photo: string | null): void {
  const key = `mindway-child-profile-${childId}`;
  const saved = localStorage.getItem(key);
  const parsed: unknown = saved ? JSON.parse(saved) : {};
  if (!parsed || typeof parsed !== 'object') throw new Error('Invalid profile draft');
  const draft = Array.isArray(parsed) ? { sections: parsed } : parsed;
  localStorage.setItem(key, JSON.stringify({ ...draft, photo, photoRemoved: photo === null }));
}
