import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';

export class MockupDependencyError extends Error {
  constructor(public readonly code: 'ESCAPE' | 'UNRESOLVED', message: string) {
    super(message);
    this.name = 'MockupDependencyError';
  }
}

const NON_LOCAL: RegExp = /^(https?:|data:|mailto:|tel:|#|\/\/)/i;

// Page relations: a <link> whose rel lists only these is navigation.
const PAGE_RELATIONS: Set<string> = new Set<string>([
  'alternate', 'author', 'bookmark', 'canonical', 'help', 'license', 'next', 'prev', 'search', 'tag',
]);

// The tag enclosing a match position: slice plus parsed element name, or
// null when no '<' brackets it.
function enclosingTag(text: string, index: number): { tag: string; element: string } | null {
  const lt: number = text.lastIndexOf('<', index);
  if (lt < 0) return null;
  const gt: number = text.indexOf('>', index);
  if (gt < 0) return null;
  const tag: string = text.slice(lt, gt + 1);
  const name: RegExpExecArray | null = /^<\s*\/?\s*([a-zA-Z][\w-]*)/.exec(tag);
  if (name === null) return null;
  return { tag, element: name[1].toLowerCase() };
}

// The file-reference attribute rule shared by this module and
// stage-publish-set.ts localAssetRefs: exact names preceded by whitespace
// inside a tag, plus data-src on <video> only. The whitespace is consumed
// into group 1 so data-*/formaction suffixes never match; srcset is not in
// the scalar alternation because its value is a candidate list handled by
// FILE_REFERENCE_SRCSET. Both patterns are shared across modules: use them
// with replace/matchAll only, never exec loops (shared lastIndex).
export const FILE_REFERENCE_SCALAR: RegExp = /(\s(src|href|poster|action|xlink:href|data-src)\s*=\s*["'])([^"']+)(["'])/gi;
export const FILE_REFERENCE_SRCSET: RegExp = /(\ssrcset\s*=\s*["'])([^"']+)(["'])/gi;

// data-src is a file reference only inside a <video> tag; every other
// scalar name always is.
export function fileReferenceAttribute(attribute: string, text: string, index: number): boolean {
  if (attribute !== 'data-src') return true;
  return enclosingTag(text, index)?.element === 'video';
}

// Reference kinds: resource loads are dependencies; page links, canonical
// and alternate links and form destinations are navigation, which is left
// unchanged and never required to exist as a file. The kind is decided by
// element, attribute and relation, not by attribute name alone.
function navigationReference(text: string, index: number, attribute: string): boolean {
  const enclosing: { tag: string; element: string } | null = enclosingTag(text, index);
  if (enclosing === null) return false;
  const { tag, element }: { tag: string; element: string } = enclosing;
  if (attribute === 'action') return element === 'form';
  if (attribute !== 'href') return false;
  if (element === 'a' || element === 'area' || element === 'base') return true;
  if (element !== 'link') return false;
  const rel: RegExpExecArray | null = /\brel\s*=\s*["']([^"']*)["']/i.exec(tag);
  if (rel === null) return false;
  const tokens: string[] = rel[1].toLowerCase().split(/\s+/).filter((t: string): boolean => t !== '');
  return tokens.length > 0 && tokens.every((t: string): boolean => PAGE_RELATIONS.has(t));
}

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
  const attributes: string = urls.replace(FILE_REFERENCE_SCALAR,
    (match: string, prefix: string, attribute: string, ref: string, suffix: string, offset: number, str: string): string =>
      fileReferenceAttribute(attribute.toLowerCase(), str, offset)
        ? prefix + (navigationReference(str, offset, attribute.toLowerCase()) ? ref : map(ref)) + suffix
        : match);
  return attributes.replace(FILE_REFERENCE_SRCSET,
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
