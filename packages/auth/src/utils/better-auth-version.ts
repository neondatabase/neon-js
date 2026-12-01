import pkg from '../../package.json' with { type: 'json' };

// The Neon Auth server reads this value with /^(\d+)\.(\d+)/ to pick the
// protocol generation, so report the floor without the dependency range prefix.
const match = /^[~=]?(\d+\.\d+\.\d+)$/.exec(pkg.dependencies['better-auth']);
if (!match) {
  throw new Error(
    `Cannot derive a better-auth version from ${pkg.dependencies['better-auth']}`
  );
}

export const BETTER_AUTH_VERSION: string = match[1];
