import { readFile } from 'node:fs/promises';
import path from 'node:path';

export async function loadTextFixture(root, relativePath) {
  return readFile(path.join(root, relativePath), 'utf8');
}

export async function loadJsonFixture(root, relativePath) {
  return JSON.parse(await loadTextFixture(root, relativePath));
}
