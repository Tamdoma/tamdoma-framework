import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';

export class MockupDependencyError extends Error {
  constructor(public readonly code: 'ESCAPE' | 'UNRESOLVED', message: string) {
    super(message);
    this.name = 'MockupDependencyError';
  }
}

const NON_LOCAL: RegExp = /^(https?:|data:|mailto:|tel:|#|\/\/)/i;

export function mapMockupReferences(content: string, extension: string, map: (ref: string) => string): string {
  const replace = (text: string, pattern: RegExp): string => text.replace(pattern,
    (_match: string, prefix: string, ref: string, suffix: string): string => prefix + map(ref) + suffix);
  if (extension === '.js' || extension === '.mjs') {
    const modules: string = content.replace(/(\b(?:from\s*|import\s*(?:\(\s*)?)["'])([^"']+)(["'])/g,
      (_match: string, prefix: string, ref: string, suffix: string): string =>
        prefix + (ref.startsWith('.') || ref.startsWith('/') ? map(ref) : ref) + suffix);
    return replace(modules, /(\bsrc\s*[:=]\s*["'])([^"']+)(["'])/g);
  }
  if (!['.html', '.htm', '.css'].includes(extension)) return content;
  const urls: string = replace(content, /(url\(\s*["']?)([^"')]+)(["']?\s*\))/gi);
  if (extension === '.css') return replace(urls, /(@import\s*["'])([^"']+)(["'])/gi);
  const attributes: string = replace(urls, /((?:src|href|poster|action)\s*=\s*["'])([^"']+)(["'])/gi);
  return attributes.replace(/(srcset\s*=\s*["'])([^"']+)(["'])/gi,
    (_match: string, prefix: string, candidates: string, suffix: string): string =>
      prefix + candidates.replace(/(^|,\s*)(\S+)/g,
        (_candidate: string, separator: string, ref: string): string => separator + map(ref)) + suffix);
}

function references(file: string): string[] {
  const extension: string = extname(file).toLowerCase();
  if (!['.html', '.htm', '.css', '.js', '.mjs'].includes(extension)) return [];
  const refs: Set<string> = new Set<string>();
  mapMockupReferences(readFileSync(file, 'utf8'), extension, (ref: string): string => {
    if (ref !== '' && !NON_LOCAL.test(ref)) refs.add(ref);
    return ref;
  });
  return [...refs];
}

export interface MockupDependency {
  path: string;
  status: 'present' | 'missing' | 'outside';
}

export function readMockupDependencies(entry: string, root: string): MockupDependency[] {
  const absoluteRoot: string = resolve(root);
  const realRoot: string = realpathSync(absoluteRoot);
  const files: Map<string, MockupDependency> = new Map<string, MockupDependency>();
  const visit = (file: string): void => {
    if (files.has(file)) return;
    if (!(file === absoluteRoot || file.startsWith(absoluteRoot + sep))) {
      files.set(file, { path: file, status: 'outside' });
      return;
    }
    if (!existsSync(file) || !statSync(file).isFile()) {
      files.set(file, { path: file, status: 'missing' });
      return;
    }
    const realFile: string = realpathSync(file);
    if (!(realFile === realRoot || realFile.startsWith(realRoot + sep))) {
      files.set(file, { path: file, status: 'outside' });
      return;
    }
    files.set(file, { path: file, status: 'present' });
    for (const ref of references(file)) {
      const clean: string = ref.split(/[?#]/)[0];
      if (clean !== '') visit(clean.startsWith('/') ? resolve(absoluteRoot, '.' + clean) : resolve(dirname(file), clean));
    }
  };
  visit(resolve(entry));
  return [...files.values()].sort((left: MockupDependency, right: MockupDependency): number => left.path.localeCompare(right.path));
}

export function mockupDependencyFiles(entry: string, root: string): string[] {
  const dependencies: MockupDependency[] = readMockupDependencies(entry, root);
  const invalid: MockupDependency | undefined = dependencies.find((dependency: MockupDependency): boolean => dependency.status !== 'present');
  if (invalid !== undefined) {
    throw new MockupDependencyError(invalid.status === 'outside' ? 'ESCAPE' : 'UNRESOLVED', invalid.path + ' is ' + invalid.status + ' under ' + root);
  }
  return dependencies.map((dependency: MockupDependency): string => dependency.path);
}
