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
