# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).


## [Unreleased]

### Security

- **Server-side requests to Neon Auth no longer follow redirects** (internal tracking: LKB-29364). The auth proxy (`handleAuthProxyRequest`, the Next.js `createNeonAuth().handler()` route handler and `.middleware()`, OAuth verifier exchange and the session cache lookup) and server functions (`createNeonAuth()` / `createAuthServer()` methods such as `verifyEmail()` and `magicLink.verify()`, and `createAuthClient()` running in Node.js) followed Neon Auth's redirects on the app server. Neon Auth answers an email link that has a `callbackURL` with a redirect to that URL, and with `allow_localhost` enabled the `callbackURL` can point to localhost. Anyone who could reach an app's auth routes could therefore make the app server request any localhost port and path and read the response, without signing in. Upgrade to this release; until you can, turn off `allow_localhost` on production Neon Auth projects.

### Fixed

- **Auth links through your app redirect the browser**: the auth proxy now returns redirects from Neon Auth, such as the ones of email verification and password reset links under `/api/auth`, with their status and `Location`, so the browser goes to the `callbackURL` and keeps the session cookie. A callback path that Neon Auth resolved against its own host is returned as a path of your app.
- **`verifyEmail()` and `magicLink.verify()` with a `callbackURL` in server functions** return the result: a valid token succeeds and sets the session cookie, and an invalid or expired one returns its error. `callbackURL` does not navigate on a server, so redirect the user yourself. The same applies to `verifyEmail()` and `magicLink.verify()` of `createAuthClient()` in Node.js.

## [0.8.0-beta] - 2026-12-28

### Deprecated

- **`@neondatabase/auth` is deprecated** and this is its final release. Use [`@neon/auth`](https://github.com/neondatabase/neon-pkgs) instead; most subpaths carry over (e.g. `@neon/auth/next`), but the UI subpaths (`react/ui`, `react/ui/server`, `ui/css`, `ui/tailwind`) were removed in favour of [Better Auth UI](https://neon.com/docs/auth/reference/ui-components) (`@better-auth-ui/react`).

### Added

- **Phone number methods on `createNeonAuth()`**: The server-side auth object now exposes **`signIn.phoneNumber()`** and **`phoneNumber.sendOtp()`**, **`phoneNumber.verify()`**, **`phoneNumber.requestPasswordReset()`** and **`phoneNumber.resetPassword()`**. `signIn.phoneNumber()` and `phoneNumber.verify()` set the session cookies the same way as `signIn.email()`. Requires the phone number plugin to be enabled on the Neon Auth project.

### Fixed

- **Server `revokeOtherSessions()`, `emailOtp.resetPassword()` and `jwks()` call the right endpoints**: they requested `revoke-all-sessions`, `email-otp/passcode` and `jwt`, none of which exists in Better Auth or Neon Auth, so all three always failed. They now request `revoke-other-sessions`, `email-otp/reset-password` and `.well-known/jwks.json`. `verifyEmail()` now uses `GET` (token in the query string), and `admin.listUserSessions()` and `organization.checkSlug()` now use `POST`, matching Better Auth; they used the wrong HTTP method and were rejected.
- **OAuth provider routes are classified relative to the Better Auth base path**: the client skips the session cache for every request under `/oauth2/` relative to the configured `baseURL` path (or `basePath`, `/api/auth` by default), instead of matching a fixed list of OAuth provider endpoint names. OAuth provider routes added in later plugin versions always reach the server, and an `oauth2` segment inside the base path itself (for example a database named `oauth2`) does not mark other Better Auth routes as OAuth routes.
- **OAuth client key rotation is recognized**: `client/rotate-keys`, added by `@better-auth/oauth-provider@1.7.16`, is part of the documented OAuth provider surface and, like the other client management endpoints, is rejected by Neon for end users.

### Changed

- **Better Auth `1.7.6` → `1.7.16`** (`better-auth`, `@better-auth/core`, `@better-auth/oauth-provider`), aligning the SDK with the Better Auth version used by the Neon Auth server and `@neon/auth`. This clears GHSA-965c-763c-88jm (critical) and GHSA-r4xp-prcw-77qf (high), both fixed in `better-auth` `1.7.7`.
- **`zod` `4.5.4` → `4.6.6`**, clearing GHSA-mrhx-c7xc-m3w5 (high).
- **Better Auth dependencies use compatible ranges**: published dependencies use `better-auth`, `@better-auth/core` and `@better-auth/oauth-provider` at `~1.7.16`, `better-call` at `~1.4.5` (was `1.4.0`), and `@better-auth/utils` at `^0.5.1` (was `0.4.2`); `@better-fetch/fetch` is pinned to exactly `1.3.3` (was `1.3.2`), as required by Better Auth core. Installs can float to newer compatible 1.7.x patches, so consumers can deduplicate these dependencies with Better Auth UI and other Better Auth packages.
- **`BETTER_AUTH_VERSION` reports the supported range floor**: `X-Neon-Client-Info` sends the floor of the SDK's Better Auth dependency range, currently `1.7.16`, rather than the version installed in the consuming application. This remains a bare `major.minor.patch` value for the Neon Auth compatibility gate.
- **`@neondatabase/auth-ui` dependency → `0.5.0-beta`**, which accepts `@neondatabase/auth` `0.7.0-beta` and `0.8.0-beta` as its peer.
- **Development only**: the `next` dev dependency used by the test suite moves to `16.4.1` (GHSA-2464-fhr4-w9xw, GHSA-673q-mjm6-r5xr, GHSA-p3m5-59mp-jv5r). The optional `next` peer range (`>=16.0.0`) is unchanged; Next.js apps should upgrade to `16.4.1` or later.
- **Development only**: the repository's build and test tooling pins `cross-spawn` `7.1.1`, `domutils` `4.1.0` and `vite` `7.3.8` through root `pnpm.overrides`. These overrides are not published and do not change the dependencies your application installs.

## [0.7.0-beta] - 2026-10-21

### Added

- **OAuth provider client plugin**: every client (`createAuthClient()` and the Next.js `createAuthClient()`) now includes the Better Auth OAuth provider client (`@better-auth/oauth-provider`, pinned to `1.7.6`) for the login and consent pages of a Neon Auth project acting as an OAuth provider. The client exposes `oauth2.*`; `createNeonAuth()` and `createAuthServer()` expose the session-cookie user actions that Neon routes under `oauth2`: `consent`, `continue`, `publicClient`, `publicClientPrelogin`, `getConsent`, `getConsents`, `updateConsent` and `deleteConsent`. Client management is rejected by Neon for end users.

### Fixed

- **`/oauth2/token` is no longer answered from the session cache**: the client treated any URL containing `/token` as a `getSession` request. Requests to `/oauth2/token` (and every other `/oauth2/` path) now always reach the server.
- **`getUserIdentities` falls back to basic identities when `account-info` fails**: Since `0.6.0-beta`, a failed `account-info` lookup failed the whole call. Better Auth 1.7 rejects accounts with no stored provider access token with `400 ACCESS_TOKEN_NOT_FOUND`, which is the case for Google accounts created through `signInWithIdToken` without an `access_token`, so those users could not list any identities. Enrichment is now best-effort per account: a failed lookup logs a warning and returns the identity built from `list-accounts` (without `email` / `name` / `picture`), while session and `list-accounts` errors still return `{ data: null, error }`.
- **`unlinkIdentity` accepts an identity as `getUserIdentities` returned it**: it looked the identity up by `i.id === identity.identity_id`, which never matched the returned values, so unlinking failed with `identity_not_found`. It now matches and unlinks by `identity_id`.

### Changed

- **BREAKING for code reading `UserIdentity` ids from `getUserIdentities`**: the id fields now follow Supabase's `UserIdentity` semantics. `identity_id` is the identity row key (the Better Auth local `account.id`; it was the provider account id), `id` is the provider-side user id (`account.accountId`; it was the local `account.id`), and `user_id` is the owning user's id (it was the local `account.id`). Pass `identity_id` to `unlinkIdentity`; code that matched on `identity.id` or `identity.user_id` must be updated. `identity_data.provider_id` is unchanged.

## [0.6.0-beta] - 2026-10-12

### Added

- **Server toolkit (beta)**: New public subpath **`@neondatabase/auth/server`** exposes the framework-agnostic primitives the bundled `@neondatabase/auth/next/server` adapter is built on, so the community can build adapters for additional frameworks (Hono, Remix, SolidStart, Express, Fastify, ...) without forking the package. Exports include **`createAuthServer`**, **`handleAuthProxyRequest`**, **`processAuthMiddleware`**, **`shouldProtectRoute`**, **`checkSessionRequired`**, **`DEFAULT_AUTH_SKIP_ROUTES`**, **`validateCookieConfig`**, **`resolveNeonAuthLogging`**, **`classifyFetchFailure`**, **`parseSessionData`**, **`validateSessionData`**, cookie utilities (**`parseSetCookies`**, **`serializeSetCookie`**, **`parseCookieValue`**, **`extractNeonAuthCookies`**), protocol constants (**`NEON_AUTH_COOKIE_PREFIX`**, **`NEON_AUTH_SESSION_COOKIE_NAME`**, **`NEON_AUTH_SESSION_DATA_COOKIE_NAME`**, **`NEON_AUTH_SESSION_CHALLENGE_COOKIE_NAME`**, **`NEON_AUTH_SERVER_PROXY_HEADER`**, **`NEON_AUTH_HEADER_MIDDLEWARE_NAME`**, **`NEON_AUTH_NETWORK_ERROR_CODES`**), and types (**`NeonAuthServerConfig`**, **`RequestContext`**, **`RequestContextFactory`**, **`CookieOptions`**, **`NeonAuthConfig`**, **`NeonAuthMiddlewareConfig`**, **`AuthMiddlewareConfig`**, **`AuthProxyConfig`**, **`MiddlewareResult`**, **`SessionData`**, **`SessionCookieConfig`**, **`SessionCookieSameSite`**). Stability: **beta** — minor versions may include breaking changes with migration notes. See `BUILDING-AN-ADAPTER.md` for the adapter author guide.
- **`createAuthServer` cookie-secret validation**: The toolkit factory now invokes the same `validateCookieConfig` guard the Next.js adapter has always used; weak / empty `cookieSecret` (`<32` chars) and non-positive `sessionDataTtl` now throw at construction time. Closes a hardening gap surfaced by #161 review.
- **`BUILDING-AN-ADAPTER.md`** is now included in the published npm tarball (previously omitted from `package.json` `files` whitelist).
- **Next.js server observability (opt-out defaults)**: `createNeonAuth` / `NeonAuthConfig` support **`logger`** and **`logLevel`**. Defaults to **`warn`** on `console` (structured `error` / `warn` from the server proxy, middleware, and Better Auth server `fetch`). Set **`logLevel: 'silent'`** to disable Neon Auth `console` output (`'silent'` ignores any **`logger`**); use **`info`** / **`debug`** or a custom **`logger`** for more detail.
- **Logging types**: `NeonAuthLogLevel` includes **`'silent'`**; **`ResolvedNeonAuthLogging`** aligns with **`Required<NeonAuthLogger>`**. Exports: `resolveNeonAuthLogging`, `NeonAuthLogger`, `ResolvedNeonAuthLogging`, `NeonAuthLoggingInput` from `@neondatabase/auth` and `@neondatabase/auth/next/server`.
- **Upstream fetch error taxonomy**: Failed upstream `fetch` calls are classified into semver-stable JSON **`code`** values on synthetic **502** responses and in logs. Full set: **`NETWORK_ERROR`**, **`NETWORK_DNS`**, **`NETWORK_REFUSED`**, **`NETWORK_TIMEOUT`**, **`NETWORK_TLS`**, **`NETWORK_RESET`**, **`NETWORK_ABORT`** — see **`NEON_AUTH_NETWORK_ERROR_CODES`** and type **`NeonAuthNetworkErrorCode`** (`classifyFetchFailure` also exported). Internal/unclassified failures use a generic client-visible message; details stay in server logs only.
- **`NeonAuthServerApiError`**: Typed `{ message, status, statusText, code }` envelope for narrowing `error.code` from Better Auth server methods.

### Changed

- **Better Auth `1.4.18` → `1.6.23`**: Aligns the SDK with neon-auth server (backend) on the same Better Auth line. Related pins updated together via root `pnpm.overrides`: `@better-auth/core` / `passkey` / `telemetry` / `api-key` `1.6.23`, `@better-auth/utils` `0.4.2`, `@better-fetch/fetch` `1.3.1`, `better-call` `1.3.7`. This package's own `jose` dependency moves to `6.2.5` (direct dep of `@neondatabase/auth`, not a root override, so other workspace roots keep their own `jose` range).
- **Internal rename**: `createAuthServerInternal` (previously not exported to consumers) renamed to **`createAuthServer`** and surfaced via the new `@neondatabase/auth/server` toolkit. No public-API impact for existing `@neondatabase/auth/next/server` users.
- **Next.js middleware**: now consumes the shared **`DEFAULT_AUTH_SKIP_ROUTES`** constant from `@neondatabase/auth/server` (previously inlined as `SKIP_ROUTES`). Skip list unchanged; behavior is byte-for-byte identical and pinned by tests.
- **`AuthMiddlewareConfig.skipRoutes`** and `shouldProtectRoute` / `checkSessionRequired`: widened from `string[]` to `readonly string[]`. Non-breaking type widening — accepts both mutable and readonly arrays, including the new `DEFAULT_AUTH_SKIP_ROUTES` tuple.
- **`shouldProtectRoute` matcher**: switched from bare `pathname.startsWith(route)` to segment-aware matching (`pathname === route || pathname.startsWith(route + '/')`). Fixes a pre-existing prefix-bleed bug where `/auth/sign-in` would silently skip `/auth/sign-internal` and `/api/auth` would skip `/api/authz`. Now applies to anyone consuming the public toolkit's `DEFAULT_AUTH_SKIP_ROUTES`. Trailing slashes on route definitions are normalized.
- **Session helpers honor `logLevel: 'silent'`**: `parseSessionData`, `getSessionDataFromCookie`, `fetchSessionWithCookie`, `mintSessionDataFromResponse`, `mintSessionDataFromToken`, `trySessionCache`, and `handleAuthResponse` now accept an optional `log: ResolvedNeonAuthLogging` parameter and route diagnostics through it. `createAuthServer` and `handleAuthProxyRequest` plumb the resolved sink through automatically, so adapter authors who pass a logger (or `logLevel: 'silent'`) no longer get unsolicited `console.error` output from the session cache path. When no logger is provided, behavior is unchanged (falls back to `console.*`).
- **Toolkit decoupled from `@supabase/auth-js` types**: `AuthError`, `AuthApiError`, `isAuthError`, and `isAuthApiError` are no longer re-exported from `@neondatabase/auth/server`. They were Supabase-flavored and pinned the toolkit's public contract to an upstream vendor; the toolkit is now vendor-neutral. Adapter authors should narrow on the `code` field of `NeonAuthServerApiError` (e.g. `'NETWORK_*' | 'INTERNAL_ERROR' | (string & {})`) instead of `instanceof AuthError`. These symbols remain available from `@neondatabase/auth`, `@neondatabase/auth/next`, `@neondatabase/auth/next/server`, and `@neondatabase/auth/vanilla/adapters` (for Supabase adapter consumers).
- **Next.js middleware logging**: `auth.middleware()` forwards **`logger`**, **`logLevel`**, and a single pre-resolved **`log`** from **`createNeonAuth`** so mute/custom sinks apply to middleware (no per-request logger resolve when using **`createNeonAuth`**).
- **Better Auth server `fetch` wrapper**: Transport failures (`NETWORK_*`) still return `{ data: null, error: { … } }`; **non-transport** failures **rethrow** the original error (preserves prior framework error-boundary behavior). HTTP **4xx** upstream responses are logged at **`info`**; **5xx** at **`warn`**.
- **Next.js cookie SameSite**: Proxied cookies, server-method cookie application, locally minted or cleared `session_data` cookies, and middleware stale-cookie clearing now default to `SameSite=Lax` for cross-site top-level OAuth compatibility. Explicit `cookies.sameSite` values (`'strict'`, `'lax'`, or `'none'`) remain authoritative (`'none'` requires `Secure`, which these cookies already set).
- **Toolkit `log` config accepts partial loggers**: `AuthProxyConfig.log` and `NeonAuthServerConfig.log` now accept either a pre-resolved `ResolvedNeonAuthLogging` sink **or** a partial `NeonAuthLogger` (the same shape adapters expose to their own users). Partial loggers are normalized internally at the default `'warn'` level. Adapters can now forward their public `log?: NeonAuthLogger` directly into `createAuthServer` / `handleAuthProxyRequest` without a TS2322 compile error. Pre-resolved sinks pass through unchanged so caller-side level gating is preserved. Strict superset of the previous type — non-breaking.
- **Proxy response allowlist**: hop-by-hop / framing headers (`connection`, `transfer-encoding`, `content-length`) are no longer forwarded from upstream Neon Auth responses. The runtime owns framing; a forwarded stale `content-length` would corrupt a re-encoded body. Kept on the allowlist: `content-type`, `content-encoding`, `date`, `set-cookie`, `set-auth-jwt`, `set-auth-token`, `x-neon-ret-request-id`.

- **Better Auth `1.6.23` → `1.7.6`**: Matches the Neon Auth server, which runs `1.7.6`. Related pins updated together via root `pnpm.overrides`: `@better-auth/core` / `passkey` / `telemetry` / `api-key` `1.7.6`, `@better-fetch/fetch` `1.3.2`, `better-call` `1.4.0`. The `@better-auth/utils` override is now scoped to `@better-auth/utils@^0.4.0` so `better-call@1.4.0` can still resolve its own `^0.5.0`; the two versions coexist, matching how the server resolves them. This package's `zod` moves to `4.5.4` (required by `better-auth@1.7.6`).
- **`X-Neon-Client-Info` carries `betterAuthVersion`**: The client-info header now reports the Better Auth version the SDK was built against (exposed as **`BETTER_AUTH_VERSION`**). Neon Auth uses it to tell 1.7-contract clients from pre-1.7 ones; a client that omits the field is treated as pre-1.7 and has its requests rewritten by the server's compatibility shim. The value is always a bare `major.minor.patch` string — a semver range such as `^1.7.6` would not be recognized.
- **BREAKING for direct Better Auth client users — `accountId` now means the local `account.id`**: `unlink-account`, `account-info`, `get-access-token` and `refresh-token` select an identity by the local `account.id` row id rather than the provider-side `account.accountId`. `unlink-account` no longer accepts `providerId`. `refresh-token` returns the local id as `accountId`. The `SupabaseAuthAdapter` handles this internally, so `getUserIdentities` / `unlinkIdentity` callers are unaffected; code calling `authClient.unlinkAccount` / `accountInfo` directly (the vanilla and React adapters) must pass the local id.
- **`getUserIdentities` surfaces `account-info` failures**: A failed `account-info` lookup now returns `{ data: null, error }` instead of logging a warning and returning identities with silently missing `email` / `name` / `picture`. Accounts with `providerId: 'credential'` are skipped rather than queried, because `account-info` has no social provider for them and always rejects.

### Security

- **Release audit**: bumped pinned `next` (16.3.8), `sharp` (0.35.5), `brace-expansion` (1.1.20 / 2.1.6), `js-yaml` (4.3.2), `nanoid` (3.3.18), `browserslist` (4.28.7), and `source-map-js` (1.2.2) via root `pnpm.overrides` to clear high/critical advisories that block the release pipeline. The `next` peer range (`>=16.0.0`) is unchanged.
- **Forwarded cookies always carry `Secure`** (proxy + `createAuthServer` paths): cookies sanitized by `handleAuthResponse` and by the upstream-cookie loop in `createAuthServer` now stamp `Secure: true` regardless of whether upstream sent it. This matches the minting path (`session/minting.ts` has always hardcoded `secure: true`) and the documented "Secure is always applied" contract. Previously, when `effectiveSameSite === 'none'`, a cookie that lost upstream `Secure` would be silently dropped by the browser, breaking session continuity in third-party / iframe-embedded contexts. Closes a regression identified in #161 review (Andras FIX 1).

### Fixed

- **Middleware session checks carry `X-Neon-Client-Info`**: the protected-route session check (`processAuthMiddleware`) and the OAuth verifier exchange now send the SDK client-info header so Neon Auth can attribute middleware traffic instead of recording it as an unknown SDK; requests that already carry the header are unchanged.
- **`getAccessToken` is issued as `POST`**: `API_ENDPOINTS.getAccessToken` declared `GET`, but the upstream endpoint is `POST`. Because `fetchWithAuth` drops the body on a `GET`, the `accountId` selector never reached the server and the call could not succeed. Pre-existing bug, unrelated to the Better Auth version.
- **Identity profile fields are read from the `account-info` `user` object**: `mapBetterAuthIdentity` read `data.user.*`, a path the response never contained, so populating an identity for a social account threw a `TypeError` and failed the whole `getUserIdentities` call. Profile fields now come from the top-level `user` (`email`, `name`, `image`, `emailVerified`); the emitted `identity_data` keys are unchanged.
- **Malformed `Max-Age` no longer serializes as `Max-Age=NaN`**: `parseSetCookies` passed the upstream parser's `NaN` straight through for an unparseable `Max-Age`, which `serializeSetCookie` then wrote into the outgoing cookie. Such values now yield `undefined`, so the attribute is omitted; `Max-Age=0` deletion cookies are preserved.
- **`X-Neon-Client-Info` survives the Next.js proxy**: the proxy's request header allowlist dropped it, so Neon Auth could not identify the SDK behind a Next.js app. The header is now forwarded as-is, and the SDK's own server-side calls (`createAuthServer` and the `get-session` session lookup) stamp it. Requests that arrive without the header are still forwarded without one.
- **Exact session-cookie matching in minting** (`mintSessionDataFromResponse`): switched from substring scans (`cookieHeader.includes('session_token')` and `cookieHeader.toLowerCase().includes('max-age=0')`) to exact-name matching against `NEON_AUTH_SESSION_COOKIE_NAME` via `parseSetCookies`, and to parsed `maxAge` / `expires` for sign-out detection. The legacy scans false-matched two real classes of upstream payload: (a) any cookie whose **name** contained the substring `session_token` (e.g. `analytics_session_token_ref`) triggered minting, and (b) any session cookie whose **value** contained the literal `max-age=0` (alongside a real `Max-Age=3600`) was wrongly treated as a sign-out. `parseSetCookies` now also surfaces the `expires` attribute on `ParsedCookie`, enabling past-`Expires` deletion detection. Closes #161 review item (Andras FIX 2).

### Deprecated

- UI exports from `@neondatabase/auth/react`, `@neondatabase/auth/react/ui`, `@neondatabase/auth/react/ui/server`, `@neondatabase/auth/ui/css`, and `@neondatabase/auth/ui/tailwind` are deprecated. Install `@neondatabase/auth-ui` and import UI components, server helpers, and styles directly from that package instead. These compatibility exports will be removed in the next major version.

### Fixed

- **OAuth session challenge migration compatibility**: Next.js server OAuth verification now accepts both the canonical `session_challenge` cookie and the legacy misspelled `session_challange` cookie while Neon Auth server deployments migrate.
- **Server Actions no longer trigger spurious login redirects** (`processAuthMiddleware`): the middleware's internal session lookup is now always performed as a `GET`, regardless of the triggering request's method. A Next.js Server Action is a `POST` to the current page URL; when that page matched a protected route, the middleware previously forwarded the `POST` to the upstream `/get-session` endpoint (which only accepts `GET`) and skipped the cookie-cache fast path, so the upstream returned a non-OK response and the authenticated user was redirected to the login page. Matched routes that happened to be `GET` (page navigations, `GET` API routes) were unaffected; this change normalizes the session lookup to always issue a fresh `GET` request (cookies/headers preserved, body-framing headers like `Content-Length`/`Content-Type` dropped from the body-less request) regardless of the triggering request's method.
- **Next.js OAuth login redirects**: Same-origin unauthenticated middleware redirects retain parameters configured on `loginUrl` and append incoming query entries only for keys not already configured, preserving duplicate values and order. External-origin login URLs receive no request query parameters. Successful OAuth exchanges still remove the consumed `neon_auth_session_verifier` from the post-exchange redirect.
- **Next.js middleware skip routes**: `skipRoutes` now match only the configured route or its slash-delimited subpaths, without matching sibling paths that merely share a prefix. Trailing slashes are normalized, while `/` matches only the root route.
- **Reactive Session Minting**: `session_data` cookie is now automatically minted when missing, expired, or invalid
  - Middleware and session handlers now propagate newly minted cookies in response headers
  - Test coverage added for reactive minting scenarios



## [0.2.0-beta.1] - 2026-01-29

### Added

- **Session Data Caching**: Next.js SDK now caches session details with `session_data` cookie. 
  - Automatically created/refreshed when Neon Auth sets/refreshes `session_token` cookie
  - The cookie is JWT token with session and user details
  - The cookie needs to be signed with 32-characters long - `cookies.secret` 
  - The `/api/auth/get-session`, `auth.getSession()` and the middleware will try to parse user details from 
    `session_data` cookie with fallback on upstream `/get-session` 
  - The cookie has default 5 minutes TTL, can be customized with `cookies.sessionDataTtl`

- **Cross Domain Cookie**: Next.js SDK now supports settings `domain` attribute on cookie
  - Optional `cookie.domain` for cross-subdomain cookie sharing

- **Unified Entry Point**: New `createNeonAuth()` combines all server functionality in one place
  - Returns an object with all Better Auth server methods (spread from base server)
  - `.handler()` method for API route handlers (GET, POST, PUT, DELETE, PATCH)
  - `.middleware(config?)` method for route protection and session management
  - Single import instead of 3 separate imports
  - Config defined once, used everywhere

- **Framework-Agnostic Architecture**: All business logic moved to `packages/auth/src/server/`
  - New `server/proxy/` utilities (handler, request, response)
  - New `server/middleware/` utilities (processor, oauth, session, route-protection)
  - New `server/config.ts` with framework-agnostic config types
  - Next.js files now thin adapters (~40-50 lines, 38% smaller)

- **Required Configuration**: Explicit configuration with validation
  - `NeonAuthConfig` type with required `baseUrl` and `cookies` configuration
  - No more implicit environment variable fallbacks

### Changed

- **BREAKING**: Changed `createAuthServer()` to `createNeonAuth()` with explicit config
  - `baseUrl` and `cookies.secret` are mandatory parameters
  - No fallback to `process.env.NEON_AUTH_BASE_URL` or other environment variables
  - Environment variables must be explicitly passed to config objects

### Removed

- **BREAKING**: Removed `neonAuth()` utility function
  - Use `auth.getSession()` from `createNeonAuth()` instead
  - Returns consistent `{ data: session, error: null }` format
- **BREAKING**: `authApiHandler()` and `neonAuthMiddleware()` direct exports
  - Use `auth.handler()` from `createNeonAuth()` instead
  - Use `auth.middleware()` from `createNeonAuth()` instead

### Migration Guide

#### 1. Unified Entry Point

**Before:**
```typescript
// app/api/auth/[...path]/route.ts
import { authApiHandler } from '@neondatabase/auth/next/server'; // ❌ No longer works

export const { GET, POST } = authApiHandler();  // ❌ No longer works

// middleware.ts
import { neonAuthMiddleware } from '@neondatabase/auth/next/server'; // ❌ No longer works

export default neonAuthMiddleware({       // ❌ No longer works
  loginUrl: '/auth/sign-in',
});


// lib/auth/server.ts
import { createAuthServer } from '@neondatabase/auth/next/server'; // ❌ No longer works

export const authServer = createAuthServer();     // ❌ No longer works, 

// app/components/header.tsx
import { neonAuth } from '@neondatabase/auth/next/server';  // ❌ No longer works

const session = await neonAuth();     // ❌ No longer works
```

**After:**
```typescript

// lib/auth/server.ts - Config once
import { createNeonAuth } from '@neondatabase/auth/next/server';
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: {
    secret: process.env.NEON_AUTH_COOKIE_SECRET!,
    sessionDataTtl: 300,       // Optional: session data cache TTL in seconds (default: 300 = 5min)
    domain: '.example',        // Optional: for cross-subdomain cookies
  },
});

// app/api/auth/[...path]/route.ts
export const { GET, POST } = auth.handler();

// middleware.ts
export default auth.middleware({ loginUrl: '/auth/sign-in' });

// Server Component - All methods available
const { data: session } = await auth.getSession();
await auth.signIn.email({ email, password });
await auth.signOut();
```

#### 2. Migrating from `neonAuth()` to `auth.getSession()`

**Before:**
```typescript
import { neonAuth } from '@neondatabase/auth/next/server';

const session = await neonAuth();
if (!session.user) {
  // Not logged in
}
```

**After:**
```typescript
import { auth } from '@/lib/auth/server';  // From createNeonAuth()

const { data: session } = await auth.getSession();

if (!session?.user) {
  // Not logged in
}
```

## [0.1.0-beta.21] - 2026-01-14

### Removed

#### Breaking: Server Utilities Removed from `@neondatabase/auth/next`

The following deprecated exports have been removed from `@neondatabase/auth/next`:

- `authApiHandler` - Use `@neondatabase/auth/next/server` instead
- `neonAuthMiddleware` - Use `@neondatabase/auth/next/server` instead
- `neonAuth` - Use `@neondatabase/auth/next/server` instead

**Migration:**

```diff
- import { authApiHandler, neonAuthMiddleware, neonAuth } from '@neondatabase/auth/next';
+ import { authApiHandler, neonAuthMiddleware, neonAuth } from '@neondatabase/auth/next/server';
```

This change enforces proper separation of server-only code (which depends on `next/headers`) from client code.


## [0.1.0-beta.20] - 2025-12-23

### Added

- **Client Telemetry**: Automatically injects `X-Neon-Client-Info` header with SDK name, version, runtime environment (Node.js, Deno, Bun, Edge, Browser), and framework detection (Next.js, Remix, React, Vue, Angular).

## [0.1.0-beta.19] - 2025-12-21

### Fixed

- Session cache now properly updates when user profile is modified via `updateUser`.
- 
## [0.1.0-beta.18] - 2025-12-18

### Fixed

- Fixed import from `@neondatabase/auth/next`.

## [0.1.0-beta.17] - 2025-12-18

### Changed

- Mark server utility exports from `auth/next` in favor of `auth/next/server` to avoid accidental imports in client components.


## [0.1.0-beta.16] - 2025-12-17

### Added

- **Server-Side Auth API (`createAuthServer`)**: New server-side auth client for Next.js backends. Use in Server Actions, Route Handlers, and React Server Components to perform auth operations (sign in, sign out, manage users, organizations) without client-side JavaScript. Export from `@neondatabase/auth/next/server`.

### Changed

- **Server utilities also available from `next/server`**: `neonAuth`, `neonAuthMiddleware`, and `authApiHandler` are now also exported from `@neondatabase/auth/next/server` alongside `createAuthServer`. This provides a clearer separation of server-only code (which depends on `next/headers`) from client code. Both import paths (`next` and `next/server`) remain valid.

## [0.1.0-beta.15] - 2025-12-12

### Added

- **OAuth Popup Flow for Iframes**: Automatic popup-based OAuth flow when running inside iframes. OAuth providers block redirects in iframes due to X-Frame-Options/CSP restrictions - the SDK now detects this and opens OAuth in a popup window instead, communicating the result back via postMessage.

## [0.1.0-beta.14] - 2025-12-11

### Fixed

- **CSS generation**: Fixed CSS generation to include all necessary classes and avoid conflicts with Tailwind CSS v3.


## [0.1.0-beta.13] - 2025-12-10

### Added

- **Anonymous Token Support**: Added `anonymousTokenClient` plugin for fetching anonymous JWT tokens via `/token/anonymous` endpoint. When `allowAnonymous: true` is configured, unauthenticated users receive an anonymous token enabling RLS-based data access with the anonymous role.

## [0.1.0-beta.6] - 2025-12-08

### New exports
- **Type Definitions**: Re-exported all Better Auth plugin types from `@neondatabase/auth/types`

### Changed

- **Phone Number Client**: Removed `phoneNumberClient` plugin from supported plugins
- **Magic Link Client**: Removed `magicLinkClient` plugin from supported plugins


## [0.1.0-beta.1] - 2025-12-07

### Changed

#### Breaking: Package Renamed
- Package renamed from `@neondatabase/neon-auth` to `@neondatabase/auth`
- Update your imports: `@neondatabase/neon-auth` → `@neondatabase/auth`

#### New Export Structure
- Added subpath exports for better tree-shaking and organization:
  - `@neondatabase/auth` - Main exports (createAuthClient, types)
  - `@neondatabase/auth/react` - React adapter exports
  - `@neondatabase/auth/react/ui` - UI components re-exported from auth-ui
  - `@neondatabase/auth/react/ui/server` - Server-side utilities
  - `@neondatabase/auth/react/adapters` - BetterAuthReactAdapter
  - `@neondatabase/auth/vanilla` - Vanilla adapter exports
  - `@neondatabase/auth/vanilla/adapters` - SupabaseAuthAdapter, BetterAuthVanillaAdapter
  - `@neondatabase/auth/next` - Next.js integration (toNextJsHandler, neonAuthMiddleware, createAuthClient)
  - `@neondatabase/auth/ui/css` - Pre-built CSS
  - `@neondatabase/auth/ui/tailwind` - Tailwind CSS

### Added

- **Next.js Integration**: Added `toNextJsHandler`, `neonAuthMiddleware`, and `createAuthClient` for seamless Next.js support
- **Server Entrypoint**: Added `@neondatabase/auth/react/ui/server` for server-side utilities
- **CSS Distribution**: CSS files from auth-ui are now available via `@neondatabase/auth/ui/css` and `@neondatabase/auth/ui/tailwind`

### Fixed

- **ESM Exports**: Fixed `.mjs` exports for proper ESM module resolution
- **Use Client Directives**: Fixed preservation of `'use client'` directives in bundled output
- **Session/User Types**: Removed Supabase-specific type dependencies, now uses Better Auth native types
- **OAuth Middleware**: Fixed URL handling in OAuth callback middleware

### Removed

- **Supabase Type Dependencies**: Removed `Session` and `User` type mappings that mimicked Supabase structure; adapters now use Better Auth native types directly

## [0.1.0-alpha.8] - 2025-12-04

### Fixed

- **Session Cache**: Fixed cache to store Better Auth native format (`{ session, user }`) instead of mapped Supabase format, ensuring consistent data across all adapters
- **Cross-Tab Sync**: Fixed broadcast channel to use stable client ID per tab and filter own broadcasts, preventing duplicate event processing and infinite loops
- **Cache Lifecycle**: Centralized cache management in core hooks (`signIn`, `signUp`, `getSession`, `signOut`) instead of scattered adapter-level caching
- **Force Fetch**: Added `X-Force-Fetch` header support to bypass cache when explicit refresh is needed

### Changed

- **Type Definitions**: Simplified `better-auth-types.ts` to re-export Better Auth's native `Session` and `User` types instead of maintaining duplicate interfaces
- **Broadcast Payload**: Cross-tab broadcasts now use Better Auth native `sessionData` format; adapters map to their specific format (e.g., Supabase) only at API boundaries
- **Cache Read**: `getSession` now uses `beforeRequest` hook to return cached data as a Response, unifying cache behavior across all adapters


## [0.1.0-alpha.7] - 2025-12-03

### Fixed

- **OAuth Flow**: Fixed session verification by sending the `session_verifier` token during OAuth callback, and cleaning it from the URL after successful authentication

## [0.1.0-alpha.6] - 2025-12-03

### Added

- **Anonymous Sign-In**: Implemented `signInAnonymously` method using Better Auth's `anonymousClient` plugin, enabling anonymous authentication flows

### Changed

- **Type Inference**: Improved TypeScript type inference for Better Auth client with properly typed plugins via `SupportedBetterAuthClientPlugins` export
- **Error Handling**: Set `throw: false` in fetch options to ensure consistent error handling across all Better Auth calls

### Temporarily Disabled

- **Organization Client**: Disabled `organizationClient` plugin pending upstream Better Auth fix

## [0.1.0-alpha.2] - 2025-11-27

### Changed

#### Breaking: Factory Function Pattern for Adapters
- Replaced class-based adapter passing with factory functions
- Adapters are now invoked as functions: `SupabaseAuthAdapter()`, `BetterAuthVanillaAdapter()`, `BetterAuthReactAdapter()`
- Factory functions return builder functions that accept the URL internally
- Old: `adapter: SupabaseAuthAdapter` → New: `adapter: SupabaseAuthAdapter()`

#### API Rename
- Renamed `createNeonAuth` to `createAuthClient` for clearer naming

### Removed

- Removed `NeonAuthAdapterClass` type (no longer needed with factory pattern)
- Internal adapter classes are no longer exported (use factory functions instead)

## [0.1.0-alpha.1] - 2025-11-26

### Added

#### Core Interface
- `NeonAuthClientInterface` defining standard authentication interface
- Error types: `AuthError`, `AuthApiError` for consistent error handling
- Full TypeScript support with strict mode enabled

#### Better Auth Adapter
- Complete Better Auth adapter implementation (~1820 lines)
- 25+ authentication methods including:
  - Email/password authentication (`signUp`, `signInWithPassword`)
  - OAuth social login (`signInWithOAuth`) with all Better Auth providers
  - Magic link/OTP authentication (`signInWithOtp`, `verifyOtp`)
  - Session management (`getSession`, `refreshSession`, `setSession`, `signOut`)
  - User management (`getUser`, `updateUser`, `getClaims`)
  - Identity linking (`linkIdentity`, `unlinkIdentity`, `getUserIdentities`)
  - Password reset (`resetPasswordForEmail`, `resend`)
  - OAuth callback handling (`exchangeCodeForSession`)
  - Reauthentication (`reauthenticate`)
  - State change monitoring (`onAuthStateChange`)

#### Performance Optimizations
- Session caching with 60s TTL (or until JWT expires)
- TTL calculation from JWT `exp` claim minus clock skew buffer
- Lazy expiration checked on reads
- Request deduplication for `getSession()` and `getJwtToken()` calls
- 10x faster cold starts (10 concurrent calls: ~2000ms -> ~200ms)

#### Cross-Tab Synchronization
- BroadcastChannel-based cross-tab sync (browser only)
- Token refresh detection via 30s polling interval
- Synchronous cache clearing on sign-out
- Invalidation flag prevents race conditions

#### Event System
- `onAuthStateChange()` monitors: `SIGNED_IN`, `SIGNED_OUT`, `TOKEN_REFRESHED`, `USER_UPDATED`
- Synchronous emission in state-changing methods

#### Environment Support
- Full browser support with cross-tab authentication synchronization
- Node.js support with automatic graceful degradation of browser-only features

#### Testing
- Comprehensive test suite using real Better Auth SDK with MSW for network mocking
- Tests for authentication flows, session management, error handling
- OAuth flows testing for both Node.js and browser environments

