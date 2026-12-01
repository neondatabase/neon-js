import { describe, test, expect } from 'vitest';
import { deriveBetterAuthMethodFromUrl } from './better-auth-methods';

describe('deriveBetterAuthMethodFromUrl', () => {
  const baseURL = 'https://a.example.com/api/auth';
  const classify = (url: string, base = baseURL) =>
    deriveBetterAuthMethodFromUrl(url, base);

  test.each([
    ['https://a.example.com/api/auth/token', 'getSession'],
    ['https://a.example.com/api/auth/get-session', 'getSession'],
    ['https://a.example.com/api/auth/token/anonymous', 'anonymousToken'],
    ['https://a.example.com/api/auth/sign-in/email', 'signIn'],
  ])('%s -> %s', (url, expected) => {
    expect(classify(url)).toBe(expected);
  });

  test.each([
    'token',
    'consent',
    'continue',
    'public-client',
    'public-client-prelogin',
    'get-consent',
    'get-consents',
    'update-consent',
    'delete-consent',
    'introspect',
  ])('/oauth2/%s is not a session method', (name) => {
    expect(
      classify(
        `https://a.example.com/api/auth/oauth2/${name}`
      )
    ).toBeUndefined();
  });

  test('a host named oauth2 does not suppress classification', () => {
    expect(
      classify('https://oauth2.example.com/api/auth/token')
    ).toBe('getSession');
  });

  test('/oauth2/ in the query string does not suppress classification', () => {
    expect(
      classify(
        'https://a.example.com/api/auth/token?next=/oauth2/x'
      )
    ).toBe('getSession');
  });

  test.each([
    {
      name: 'no base',
      url: 'https://app.example.com/api/auth/oauth2/token',
      baseURL: undefined,
      basePath: undefined,
    },
    {
      name: 'pathless base',
      url: 'https://app.example.com/api/auth/oauth2/token',
      baseURL: 'https://app.example.com',
      basePath: undefined,
    },
    {
      name: 'relative base',
      url: 'https://app.example.com/relative/auth/oauth2/token',
      baseURL: '/relative/auth',
      basePath: undefined,
    },
    {
      name: 'custom basePath',
      url: 'https://app.example.com/custom/auth/oauth2/token',
      baseURL: undefined,
      basePath: '/custom/auth',
    },
  ])('$name resolves the effective base path', ({ url, baseURL, basePath }) => {
    expect(
      deriveBetterAuthMethodFromUrl(url, baseURL, basePath)
    ).toBeUndefined();
  });

  test('an unlisted oauth2 route bypasses handling with no configured base', () => {
    expect(
      deriveBetterAuthMethodFromUrl(
        'https://app.example.com/api/auth/oauth2/some-future-route/token'
      )
    ).toBeUndefined();
  });

  test.each([
    'https://a.example.com/api/auth/oauth2/token',
    'https://ep.example.com/oauth2/auth/oauth2/token',
    'https://a.example.com/api/auth/oauth2/client/rotate-secret',
    'https://a.example.com/api/auth/oauth2/end-session/confirm',
    'https://a.example.com/api/auth/oauth2/some-future-route/token',
  ])('%s is not a session method', (url) => {
    const base = url.includes('ep.example.com')
      ? 'https://ep.example.com/oauth2/auth'
      : baseURL;
    expect(classify(url, base)).toBeUndefined();
  });

  test('a database named oauth2 does not suppress classification', () => {
    const oauth2DatabaseBase = 'https://ep.example.com/oauth2/auth';
    expect(
      classify(
        'https://ep.example.com/oauth2/auth/get-session',
        oauth2DatabaseBase
      )
    ).toBe('getSession');
    expect(
      classify('https://ep.example.com/oauth2/auth/token', oauth2DatabaseBase)
    ).toBe('getSession');
  });

  test.each([
    'https://ep.example.com/oauth2/auth',
    'https://ep.example.com/api/oauth2/auth',
    'https://ep.example.com/oauth2/auth/',
  ])('session mutations remain classified under base %s', (base) => {
    const normalizedBase = base.replace(/\/$/, '');
    expect(classify(`${normalizedBase}/sign-in/email`, base)).toBe('signIn');
    expect(classify(`${normalizedBase}/update-user`, base)).toBe('updateUser');
    expect(classify(`${normalizedBase}/sign-out`, base)).toBe('signOut');
  });

  test.each([
    ['https://x.example.com/oauth2/sign-out', 'signOut'],
    ['https://x.example.com/oauth2/get-session', 'getSession'],
  ])('a base URL ending in /oauth2: %s -> %s', (url, expected) => {
    expect(classify(url, 'https://x.example.com/oauth2')).toBe(expected);
  });

  test('a trailing slash on an oauth2 endpoint is still not a session method', () => {
    expect(
      classify(
        'https://a.example.com/api/auth/oauth2/token/'
      )
    ).toBeUndefined();
  });
});
