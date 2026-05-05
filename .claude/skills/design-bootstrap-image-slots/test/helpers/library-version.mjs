import { readFile } from 'node:fs/promises';
import path from 'node:path';

export async function readLibraryVersion(repoRoot, libraryName) {
  const versionPath = path.join(repoRoot, '.claude', 'shared', libraryName, 'version.json');
  const raw = await readFile(versionPath, 'utf8');
  const parsed = JSON.parse(raw);
  return parsed.version;
}

export async function readRequiredLibraryVersions(repoRoot) {
  const logoTemplates = await readLibraryVersion(repoRoot, 'logo-templates');
  const backgroundPatterns = await readLibraryVersion(repoRoot, 'background-patterns');
  return {
    'logo-templates': logoTemplates,
    'background-patterns': backgroundPatterns
  };
}
