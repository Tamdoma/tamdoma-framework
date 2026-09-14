import * as path from 'path';
import { repoRoot, resolveRepoPathField } from '../paths';

// Not interchangeable with a paths.ts resolveInRepo composition: drive-absolute
// and backslash-prefixed inputs pass through unchanged here.
export function resolveRulePath(inputPath: string): string {
  const normalized = inputPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (normalized === '.spec' || normalized.startsWith('.spec/')) {
    return resolveRepoPathField(inputPath);
  }
  if (inputPath.startsWith('/')) {
    return path.join(repoRoot(), inputPath.slice(1));
  }
  if (!path.isAbsolute(inputPath)) {
    return path.join(repoRoot(), inputPath);
  }
  return inputPath;
}
