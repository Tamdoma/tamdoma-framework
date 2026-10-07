import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';

export class MockupDependencyError extends Error {
  constructor(public readonly code: 'ESCAPE' | 'UNRESOLVED', message: string) {
    super(message);
    this.name = 'MockupDependencyError';
  }
}

const NON_LOCAL: RegExp = /^(https?:|data:|mailto:|tel:|#|\/\/)/i;

function references(file: string): string[] {
  const extension: string = extname(file).toLowerCase();
  if (!['.html', '.htm', '.css', '.js', '.mjs'].includes(extension)) return [];
  const content: string = readFileSync(file, 'utf8');
  const refs: Set<string> = new Set<string>();
  if (extension === '.js' || extension === '.mjs') {
    for (const match of content.matchAll(/\b(?:from\s*|import\s*(?:\(\s*)?)["']([^"']+)["']/g)) {
      if (match[1].startsWith('.') || match[1].startsWith('/')) refs.add(match[1]);
    }
  } else {
    for (const match of content.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) refs.add(match[1]);
    if (extension === '.css') {
      for (const match of content.matchAll(/@import\s*["']([^"']+)["']/gi)) refs.add(match[1]);
    } else {
      for (const match of content.matchAll(/(?:src|href|poster|action)\s*=\s*["']([^"']+)["']/gi)) refs.add(match[1]);
      for (const match of content.matchAll(/srcset\s*=\s*["']([^"']+)["']/gi)) {
        for (const candidate of match[1].split(',')) refs.add(candidate.trim().split(/\s+/)[0]);
      }
    }
  }
  return [...refs].filter((ref: string): boolean => ref !== '' && !NON_LOCAL.test(ref));
}

export function mockupDependencyFiles(entry: string, root: string): string[] {
  const absoluteRoot: string = resolve(root);
  const realRoot: string = realpathSync(absoluteRoot);
  const files: Set<string> = new Set<string>();
  const visit = (file: string): void => {
    if (!(file === absoluteRoot || file.startsWith(absoluteRoot + sep))) {
      throw new MockupDependencyError('ESCAPE', file + ' resolves outside ' + absoluteRoot);
    }
    if (!existsSync(file) || !statSync(file).isFile()) {
      throw new MockupDependencyError('UNRESOLVED', 'missing required local file ' + file);
    }
    const realFile: string = realpathSync(file);
    if (!(realFile === realRoot || realFile.startsWith(realRoot + sep))) {
      throw new MockupDependencyError('ESCAPE', file + ' resolves outside ' + realRoot);
    }
    if (files.has(file)) return;
    files.add(file);
    for (const ref of references(file)) {
      const clean: string = ref.split(/[?#]/)[0];
      if (clean !== '') visit(clean.startsWith('/') ? resolve(absoluteRoot, '.' + clean) : resolve(dirname(file), clean));
    }
  };
  visit(resolve(entry));
  return [...files].sort();
}
