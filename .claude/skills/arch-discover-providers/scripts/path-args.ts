// path-args.ts: the one parse-time resolution for every path argument of the
// arch-discover-providers scripts (provider-path-resolve D1/D4). A relative
// input with a leading '..' segment escapes the repo base resolution, so it
// is refused at parse with a HALT line naming the flag; every other input
// resolves once through the shared repo-paths field resolution, so a script
// answers the same from any working directory.

import { resolve } from 'node:path';
import { normalizePath, resolveRepoPathField, REPO_ROOT_MARKERS } from '../../_shared/libraries/repo-paths';

export function resolveRepoPathArg(flag: string, value: string): string {
  const normalized = normalizePath(value);
  const absolute = normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized);
  if (!absolute) {
    const stripped = normalized.replace(/^(\.\/)+/, '');
    if (stripped.split('/')[0] === '..') {
      throw new Error('HALT: INPUT_PATH_REFUSED: ' + flag + ': a relative path with a leading .. segment is refused: ' + value);
    }
  }
  if (absolute && !REPO_ROOT_MARKERS.has(normalized.replace(/^\/+/, '').split('/')[0])) {
    // An absolute input is the plain path it names: the shared resolver's
    // artifact-field re-rooting of repo-relative first segments does not
    // apply to parse-time script arguments (provider-path-resolve review-F1).
    return resolve(value);
  }
  return resolveRepoPathField(value);
}
