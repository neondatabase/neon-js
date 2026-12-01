import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { jwt } from 'better-auth/plugins/jwt';
import { oauthProvider } from '@better-auth/oauth-provider';
import { describe, expect, test } from 'vitest';
import { deriveBetterAuthMethodFromUrl } from '../core/better-auth-methods';

const auth = betterAuth({
  baseURL: 'http://localhost',
  secret: 'test-secret-at-least-32-characters-long!',
  database: memoryAdapter({}),
  plugins: [
    jwt(),
    oauthProvider({ loginPage: '/sign-in', consentPage: '/consent' }),
  ],
});

const routes = new Map<string, Set<string>>();
for (const route of Object.values(auth.api as unknown as Record<string, unknown>)) {
  const { path, options } = route as {
    path?: unknown;
    options?: { method?: string | string[] };
  };
  if (typeof path !== 'string' || !path.startsWith('/oauth2/')) continue;
  const methods = [options?.method ?? []].flat();
  const known = routes.get(path) ?? new Set<string>();
  for (const m of methods) known.add(m.toUpperCase());
  routes.set(path, known);
}

const bases = [
  'https://plain.example.com/api/auth',
  'https://ep.example.com/oauth2/auth',
];

describe('oauthProvider plugin routes bypass session classification', () => {
  test('discovers plugin routes', () => {
    expect(routes.size).toBeGreaterThan(0);
  });

  test.each(
    [...routes.keys()].flatMap((path) =>
      bases.map((baseURL) => ({ baseURL, path }))
    )
  )('$baseURL$path', ({ baseURL, path }) => {
    expect(deriveBetterAuthMethodFromUrl(`${baseURL}${path}`, baseURL)).toBe(
      undefined
    );
  });
});
