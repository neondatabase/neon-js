import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { BETTER_AUTH_METHODS_CACHE } from '../core/better-auth-methods';
import { createAuthClient } from './index';

describe('Next.js createAuthClient OAuth routing', () => {
  const originalFetch = globalThis.fetch;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn(async () => Response.json({ access_token: 'oauth-token' }));
    globalThis.fetch = fetchMock as unknown as typeof globalThis.fetch;
    BETTER_AUTH_METHODS_CACHE.setCachedSession({
      session: { token: 'cached-session' },
      user: { id: 'u1' },
    } as never);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    BETTER_AUTH_METHODS_CACHE.clearSessionCache();
  });

  test('uses the default /api/auth base for OAuth provider routes', async () => {
    const auth = createAuthClient();
    await (auth as any).$fetch('/oauth2/token', { method: 'POST' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('/api/auth/oauth2/token');
  });
});
