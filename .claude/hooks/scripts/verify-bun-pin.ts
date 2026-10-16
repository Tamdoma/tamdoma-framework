#!/usr/bin/env bun

/**
 * verify-bun-pin
 *
 * Asserts the running Bun is the pinned canary: the installed node_modules/bun
 * package version carries a "+<revision>" suffix that must match both the root
 * package.json devDependencies.bun pin (minus the suffix) and the running
 * binary's Bun.revision prefix. Repo root binds to this file, never cwd.
 * Exits 0 on success, or 1 with a named JSON error on stderr.
 *
 * BunPinPackageMissing and BunPinMissingRevisionHash prevent the cheap check
 * running on whatever Bun is on PATH because node_modules/bun is absent or was
 * installed from a plain release without the canary "+<revision>" suffix.
 * Accepts any installed canary whose version has a non-empty suffix.
 *
 * BunPinMismatch prevents a stale node_modules/bun from an older lockfile
 * passing after package.json moved the pin. Accepts the pin and the installed
 * base version being equal, whatever the pin value is.
 *
 * BunRuntimeRevisionMismatch prevents the scripts running under a different
 * Bun binary than the pinned package, even when the package itself matches.
 * Accepts a full Bun.revision that starts with the shorter pinned prefix.
 */

import * as fs from 'fs';
import * as path from 'path';

const repoRoot = path.resolve(import.meta.dir, '../../..');

interface PackageJson {
  version?: unknown;
  devDependencies?: Record<string, string>;
}

function readPackageJson(packagePath: string): PackageJson | null {
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    return typeof parsed === 'object' && parsed !== null ? (parsed as PackageJson) : null;
  } catch {
    return null;
  }
}

function fail(error: string, detail: Record<string, string>): never {
  console.error(JSON.stringify({ error, ...detail }));
  process.exit(1);
}

const bunPackage = readPackageJson(path.join(repoRoot, 'node_modules', 'bun', 'package.json'));
const installedVersion = typeof bunPackage?.version === 'string' ? bunPackage.version : null;

if (installedVersion === null) {
  fail('BunPinPackageMissing', { expected: 'node_modules/bun/package.json' });
}

const plusIndex = installedVersion.indexOf('+');
const pinnedRevisionPrefix = plusIndex === -1 ? '' : installedVersion.slice(plusIndex + 1);

if (plusIndex <= 0 || pinnedRevisionPrefix.length === 0) {
  fail('BunPinMissingRevisionHash', { installedVersion });
}

const rootPackage = readPackageJson(path.join(repoRoot, 'package.json'));
const pin = rootPackage?.devDependencies?.bun;
const installedBase = installedVersion.slice(0, plusIndex);

if (pin !== installedBase) {
  fail('BunPinMismatch', {
    pin: typeof pin === 'string' ? pin : '<missing>',
    installedVersion,
  });
}

if (!Bun.revision.startsWith(pinnedRevisionPrefix)) {
  fail('BunRuntimeRevisionMismatch', {
    revision: Bun.revision,
    requiredPrefix: pinnedRevisionPrefix,
  });
}

console.log(`verify-bun-pin: running pinned Bun (revision ${Bun.revision})`);
