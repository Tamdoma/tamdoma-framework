// path-args.ts: the one parse-time resolution for every path argument of the
// arch-discover-providers scripts (provider-path-resolve D1/D4). A relative
// input with a leading '..' segment escapes the repo base resolution, so it
// is refused at parse with a HALT line naming the flag; every other input
// resolves once through the shared repo-paths field resolution, so a script
// answers the same from any working directory. research-worker-commands
// binding decision 3: the resolved input must canonicalize inside the
// project root or the spec root; an input that escapes both is refused at
// parse naming the path, so no caller can read or write outside the project
// through a script argument.

import { existsSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { normalizePath, repoRoot, resolveRepoPathField, rootSpecDir } from '../../_shared/libraries/repo-paths';

// Canonical form of a possibly-nonexistent path: realpath the nearest
// existing ancestor, then re-append the missing tail (the same resolution
// pretool-read's canonicalTail performs), so a symlink inside the repo
// pointing outside is caught instead of trusted.
function canonicalTail(abs: string): string {
  let cur: string = abs;
  const missing: string[] = [];
  while (!existsSync(cur)) {
    missing.unshift(basename(cur));
    const parent: string = dirname(cur);
    if (parent === cur) return abs;
    cur = parent;
  }
  const real: string = realpathSync(cur);
  return missing.length > 0 ? join(real, ...missing) : real;
}

function insideRoot(canonical: string, canonicalRoot: string): boolean {
  return canonical === canonicalRoot || canonical.startsWith(canonicalRoot + '/');
}

export function resolveRepoPathArg(flag: string, value: string): string {
  const normalized = normalizePath(value);
  const absolute = normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized);
  if (!absolute) {
    const stripped = normalized.replace(/^(\.\/)+/, '');
    if (stripped.split('/')[0] === '..') {
      throw new Error('HALT: INPUT_PATH_REFUSED: ' + flag + ': a relative path with a leading .. segment is refused: ' + value);
    }
  }
  // An absolute input is the plain path it names, whatever its first
  // segment: the shared resolver's artifact-field re-rooting of
  // repo-relative first segments does not apply to parse-time script
  // arguments (provider-path-resolve review-F1).
  const resolved: string = absolute ? resolve(value) : resolveRepoPathField(value);
  const canonical: string = canonicalTail(resolved);
  const scoped: boolean = insideRoot(canonical, canonicalTail(repoRoot()))
    || insideRoot(canonical, canonicalTail(rootSpecDir()));
  if (!scoped) {
    throw new Error('HALT: INPUT_PATH_REFUSED: ' + flag + ': the path resolves outside the project and spec roots: ' + resolved);
  }
  return resolved;
}

// research-worker-commands binding decision 3: a capture or probe URL whose
// scheme is not http or https (any case) is refused at parse naming the
// URL, so a script never fetches a file:, data: or other non-web scheme.
export function assertHttpUrl(url: string): void {
  const scheme = /^([A-Za-z][A-Za-z0-9+.-]*):/.exec(url)?.[1];
  if (scheme === undefined || (scheme.toLowerCase() !== 'http' && scheme.toLowerCase() !== 'https')) {
    throw new Error('HALT: INPUT_URL_REFUSED: --url: a capture or probe URL must carry the http or https scheme: ' + url);
  }
}
