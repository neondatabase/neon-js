# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).


## [Unreleased]

## [0.10.1-beta] - 2026-12-29

### Changed

- **`@neondatabase/auth` → `0.8.1-beta`**: picks up its security fix for server-side requests to Neon Auth. See the `@neondatabase/auth` changelog.

## [0.10.0-beta] - 2026-12-28

### Deprecated

- **`@neondatabase/neon-js` is deprecated** and this is its final release. Use [`@neon/neon-js`](https://github.com/neondatabase/neon-pkgs) instead. The Supabase-style `createClient` is now at `@neon/neon-js/supabase`, the `gen-types` CLI was dropped, and the UI subpaths (`auth/react/ui`, `auth/react/ui/server`, `ui/css`, `ui/tailwind`) were removed in favour of [Better Auth UI](https://neon.com/docs/auth/reference/ui-components) (`@better-auth-ui/react`).

### Changed

- **`@neondatabase/auth` → `0.8.0-beta`**: picks up the server-side phone number methods on `createNeonAuth()`, the corrected server endpoint paths and methods, the base-path-relative OAuth route classification, and Better Auth `1.7.16` with compatible `~1.7.16` ranges (clearing GHSA-965c-763c-88jm and GHSA-r4xp-prcw-77qf). See the `@neondatabase/auth` changelog.
- **`@neondatabase/postgrest-js` → `0.3.0-beta`**: deprecation notice only, no code changes.
- **`zod` dependency `4.1.12` → `4.6.6`**, clearing GHSA-mrhx-c7xc-m3w5 (high).

## [0.9.0-beta] - 2026-10-21

### Changed

- **`@neondatabase/auth` → `0.7.0-beta`**: picks up the OAuth provider client plugin, the `getUserIdentities` / `unlinkIdentity` fixes and the `UserIdentity` id changes. See the `@neondatabase/auth` changelog.

## [0.8.0-beta] - 2026-10-12

### Added

- **Server toolkit re-export (beta)**: New subpath **`@neondatabase/neon-js/auth/server`** mirrors **`@neondatabase/auth/server`** introduced in `@neondatabase/auth@0.5.0-beta`. Lets adopters of the full SDK build framework adapters (Hono, Remix, SolidStart, Express, Fastify, ...) on the framework-agnostic toolkit without adding `@neondatabase/auth` as a separate dependency. See `packages/auth/BUILDING-AN-ADAPTER.md`. Stability: **beta** — tracks the upstream toolkit.

### Changed

- **Better Auth `1.6.23` → `1.7.6`**: Transitive via `@neondatabase/auth`, matching the Neon Auth server.
- **`X-Neon-Client-Info` carries `betterAuthVersion`**: `createClient()` already stamps this header on both auth and Data API requests, and it now includes the Better Auth version (re-exported as **`BETTER_AUTH_VERSION`**) so Neon Auth recognizes the client as speaking the 1.7 contract.
- **BREAKING for direct Better Auth client users**: `accountId` now means the local `account.id` on `unlink-account`, `account-info`, `get-access-token` and `refresh-token`, and `unlink-account` no longer accepts `providerId`. The `SupabaseAuthAdapter` handles this internally; see the `@neondatabase/auth` changelog for details.
- **Better Auth alignment**: Transitive via `@neondatabase/auth` — Better Auth client stack is now **`1.6.23`** (matched to neon-auth server).
- **CLI internals**: Vendored `@supabase/postgres-meta` @ v0.93.1 (Apache-2.0)
  into `src/vendor/postgres-meta/` and removed it from runtime `dependencies`.
  Drops the upstream Fastify HTTP server, `@sentry/node`, `pgsql-parser`,
  `prettier-plugin-sql`, `@sinclair/typebox`, and the `npm:@supabase/pg@0.0.3`
  fork from the published tarball's transitive dependency tree. The
  `neon-js gen-types` CLI behaviour is unchanged. Direct runtime deps gained:
  `pg ^8.13`, `pg-format 1.0.4`, `postgres-array 3.0.4`, `prettier 3.8.1`.
  See `src/vendor/postgres-meta/README.md` for license + update procedure.

### Fixed

- **`X-Neon-Client-Info` no longer depends on the installed `@neondatabase/postgrest-js`**: neon-js now bundles its client-info helper, so the `betterAuthVersion` field is sent regardless of which `postgrest-js` version is installed.

### Added

- **`createClient` external auth provider support**: `createClient` now accepts a
  Data-API-only form for apps that authenticate with their own identity provider
  (Clerk, Auth0, …). Omit the `auth` block and pass `dataApi.getToken`; the token
  is attached to every Data API request and no Neon Auth client is created. This
  form returns a `NeonPostgrestClient` (no `.auth` property). New exported types:
  `CreateClientExternalConfig`, `CreateClientExternalDataApiConfig`, and
  `NeonDataApiTokenProvider`; `NeonPostgrestClient` is now re-exported from the
  package entry.

  ```typescript
  const neon = createClient({
    dataApi: {
      url: import.meta.env.VITE_NEON_DATA_API_URL,
      getToken: async () => await yourAuthProvider.getToken(),
    },
  });
  ```

- **Client Telemetry**: Automatically injects `X-Neon-Client-Info` header with SDK name, version, runtime environment (Node.js, Deno, Bun, Edge, Browser), and framework detection (Next.js, Remix, React, Vue, Angular).

### Deprecated

- UI exports from `@neondatabase/neon-js/auth/react/ui`, `@neondatabase/neon-js/auth/react/ui/server`, `@neondatabase/neon-js/ui/css`, and `@neondatabase/neon-js/ui/tailwind` are deprecated. Install `@neondatabase/auth-ui` and import UI components, server helpers, and styles directly from that package instead. These compatibility exports will be removed in the next major version.

### Removed

#### Breaking: Server Utilities Removed from `@neondatabase/neon-js/auth/next`

The following deprecated exports have been removed from `@neondatabase/neon-js/auth/next`:

- `authApiHandler` - Use `@neondatabase/neon-js/auth/next/server` instead
- `neonAuthMiddleware` - Use `@neondatabase/neon-js/auth/next/server` instead
- `neonAuth` - Use `@neondatabase/neon-js/auth/next/server` instead

**Migration:**

```diff
- import { authApiHandler, neonAuthMiddleware, neonAuth } from '@neondatabase/neon-js/auth/next';
+ import { authApiHandler, neonAuthMiddleware, neonAuth } from '@neondatabase/neon-js/auth/next/server';
```

This change enforces proper separation of server-only code (which depends on `next/headers`) from client code.

## [0.1.0-beta.18] - 2025-12-18

### Fixed

- Added missing `@neondatabase/neon-js/auth/next/server` export for server-side auth operations (createAuthServer)

## [0.1.0-alpha.9] - 2025-12-03

### Changed

- Bump @neondatabase/auth to 0.1.0-alpha.6


## [0.1.0-alpha.8] - 2025-12-03

### Changed

- Bump @neondatabase/auth to 0.1.0-alpha.5

## [0.1.0-alpha.7] - 2025-12-03

### Changed

- Bump @neondatabase/auth to 0.1.0-alpha.4

## [0.1.0-alpha.6] - 2025-11-27

### Changed

- Bump @neondatabase/auth to 0.1.0-alpha.3

## [0.1.0-alpha.5] - 2025-11-27

### Changed

- Bump @neondatabase/auth to 0.1.0-alpha.2

## [0.1.0-alpha.4] - 2025-11-26

### Internal
- update neon-auth dependency

## [0.1.0-alpha.3] - 2025-11-26

### Internal
- update neon-auth dependency

## [0.1.0-alpha.2] - 2025-11-26

### Added

#### New Architecture
- Explicit URL configuration with separate `auth.url` and `dataApi.url`
- Updated `createClient()` factory with flexible URL configuration
- Type-safe client factory with proper generics
- Comprehensive type tests in `src/__tests__/type-tests.ts`
- New client exports in `src/client/index.ts`

### Changed

- Renamed dependency from `@neondatabase/auth-js` to `@neondatabase/auth`
- Updated `NeonClient` to work with new auth adapter architecture
- Improved `client-factory.ts` with better type inference
- Updated documentation with dual URL mode examples

## [0.1.0-alpha.1] - 2025-10-24

### Added

#### Core SDK
- Unified TypeScript SDK for Neon Auth and Neon Data API
- `NeonClient` class extending PostgrestClient for seamless database queries
- `createClient()` factory function for easy client initialization
- Automatic token injection via auth-aware fetch wrapper
- Full TypeScript support with strict mode enabled
- Support for custom headers, fetch implementation, and schema configuration

#### Authentication
- Complete Supabase-compatible `AuthClient` interface for easy migration
- Better Auth adapter with 25+ authentication methods:
  - Email/password authentication (`signUp`, `signInWithPassword`)
  - OAuth social login (`signInWithOAuth`) with all Better Auth providers
  - Magic link/OTP authentication (`signInWithOtp`, `verifyOtp`)
  - Session management (`getSession`, `refreshSession`, `setSession`, `signOut`)
  - User management (`getUser`, `updateUser`, `getClaims`)
  - Identity linking (`linkIdentity`, `unlinkIdentity`, `getUserIdentities`)
  - Password reset (`resetPasswordForEmail`, `resend`)
  - OAuth callback handling (`exchangeCodeForSession`)
  - Re-authentication (`reauthenticate`)
  - State change monitoring (`onAuthStateChange`)
- Session caching optimization with TTL-based expiration (<5ms cached reads)
- JWT token validation with Zod schemas
- Comprehensive error handling with detailed error messages

#### Environment Support
- Full browser support with cross-tab authentication synchronization via BroadcastChannel
- Node.js support with automatic graceful degradation of browser-only features
- Server-side support with secret key authentication
- Memory and cookie-based token storage options

#### CLI Tool
- `neon-js` command-line tool for TypeScript type generation
- Database schema introspection using Supabase's postgres-meta
- Multi-schema support
- PostgREST v9 compatibility mode
- Configurable query timeouts
- Custom output path support

#### Testing Infrastructure
- Comprehensive test suite with 10+ test files covering:
  - Authentication flows
  - Session management
  - Error handling
  - OAuth flows (Node.js and browser environments)
  - OTP/magic link authentication
  - User management
  - Supabase API compatibility
- MSW (Mock Service Worker) for HTTP mocking
- Vitest test framework with Node.js and Bun runtime support
- Test utilities and shared fixtures

#### Documentation
- Comprehensive README with quick start guide
- Real-world migration example (Todo Guardian Pro)
- Supabase migration guide
- API reference for all authentication methods
- Architecture documentation
- Performance benchmarks

[unreleased]: https://github.com/neondatabase/neon-js/compare/v0.1.0-alpha.1...HEAD
[0.1.0-alpha.1]: https://github.com/neondatabase/neon-js/releases/tag/v0.1.0-alpha.1
