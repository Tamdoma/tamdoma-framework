// path-args.ts: the one parse-time resolution for every path argument of the
// arch-discover-providers scripts (provider-path-resolve D1/D4). A relative
// input with a leading '..' segment escapes the repo base resolution, so it
// is refused at parse with a HALT line naming the flag; every other input
// resolves once through the shared repo-paths field resolution, so a script
// answers the same from any working directory.

import { normalizePath, resolveRepoPathField } from '../../_shared/libraries/repo-paths';

export function resolveRepoPathArg(flag: string, value: string): string {
  const normalized = normalizePath(value);
  const absolute = normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized);
  if (!absolute) {
    const stripped = normalized.replace(/^(\.\/)+/, '');
    if (stripped.split('/')[0] === '..') {
      throw new Error('HALT: INPUT_PATH_REFUSED: ' + flag + ': a relative path with a leading .. segment is refused: ' + value);
    }
  }
  return resolveRepoPathField(value);
}
