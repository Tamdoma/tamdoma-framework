// Validates font delivery notes for a directory of variants, a gallery publish
// set, or a component library. index.html (the generated gallery) is covered by
// the directory-level _font-delivery.json note; a non-system family scanned in
// index.html with no covering entry yields FONT_INPUT_MISSING input=note.
// Usage: bun check-font-delivery.ts --dir <dir> | --publish-dir <dir> | --self-test
// Exit 0 when every note passes; exit 1 on any FONT_INPUT_MISSING, FONT_NOTE_STALE or FONT_VAR_UNRESOLVED line.
// No network calls: kit access is judged from the recorded access.status only.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';

type Source = 'local' | 'provider-embed' | 'google' | 'system';
type Owner = 'client' | 'operator';

export interface FontFile {
  path: string;
  weight_min?: number;
  weight_max?: number;
  style?: string;
}

export interface FontEntry {
  family: string;
  source: Source;
  files: FontFile[];
  embed_url: string | null;
  license_evidence: string;
  access: { status: string; owner: Owner };
}

export interface FontNote {
  assets_root: string;
  fonts: FontEntry[];
}

interface CheckResult {
  lines: string[];
  errors: string[];
}

const SOURCES: readonly string[] = ['local', 'provider-embed', 'google', 'system'];
const LOCAL_EXTENSIONS: readonly string[] = ['.woff2', '.woff', '.ttf'];
const GENERIC_FAMILIES: ReadonlySet<string> = new Set([
  'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy',
  'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace',
]);
const SYSTEM_FAMILIES: ReadonlySet<string> = new Set([
  '-apple-system', 'blinkmacsystemfont', 'segoe ui',
  'arial', 'helvetica', 'helvetica neue', 'verdana', 'tahoma', 'trebuchet ms',
  'times', 'times new roman', 'georgia', 'courier', 'courier new',
  'apple color emoji', 'segoe ui emoji', 'segoe ui symbol',
]);
const NOTE_RE: RegExp = /<script\b[^>]*\bid=["']font-delivery["'][^>]*>([\s\S]*?)<\/script>/i;
const STYLE_BLOCK_RE: RegExp = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
const STYLE_ATTR_RE: RegExp = /\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const FONT_FAMILY_RE: RegExp = /font-family\s*:\s*([^;}]+)/gi;
const CUSTOM_PROP_RE: RegExp = /(--[A-Za-z0-9_-]+)\s*:\s*([^;}]+)/g;
const CSS_WIDE_KEYWORDS: ReadonlySet<string> = new Set(['inherit', 'initial', 'revert', 'revert-layer', 'unset']);

export const parseFontDeliveryNote = (raw: string, origin: string): FontNote => {
  const data: unknown = JSON.parse(raw);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(origin + ': font delivery note is not an object');
  }
  const note: Record<string, unknown> = data as Record<string, unknown>;
  if (typeof note.assets_root !== 'string' || !Array.isArray(note.fonts)) {
    throw new Error(origin + ': font delivery note needs assets_root and fonts[]');
  }
  const fonts: FontEntry[] = (note.fonts as unknown[]).map((f: unknown, i: number): FontEntry => {
    if (!f || typeof f !== 'object' || Array.isArray(f)) {
      throw new Error(origin + ': fonts[' + i + '] is not an object');
    }
    const e: Record<string, unknown> = f as Record<string, unknown>;
    if (typeof e.family !== 'string' || typeof e.source !== 'string' || !SOURCES.includes(e.source)) {
      throw new Error(origin + ': fonts[' + i + '] needs family and a known source');
    }
    const access: Record<string, unknown> =
      e.access && typeof e.access === 'object' && !Array.isArray(e.access)
        ? (e.access as Record<string, unknown>)
        : {};
    const files: FontFile[] = Array.isArray(e.files)
      ? (e.files as unknown[]).map((x: unknown): FontFile => {
          const rec: Record<string, unknown> = x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {};
          const file: FontFile = { path: typeof rec.path === 'string' ? rec.path : '' };
          if (typeof rec.weight_min === 'number') file.weight_min = rec.weight_min;
          if (typeof rec.weight_max === 'number') file.weight_max = rec.weight_max;
          if (typeof rec.style === 'string') file.style = rec.style;
          return file;
        })
      : [];
    return {
      family: e.family,
      source: e.source as Source,
      files,
      embed_url: typeof e.embed_url === 'string' ? e.embed_url : null,
      license_evidence: typeof e.license_evidence === 'string' ? e.license_evidence : '',
      access: {
        status: typeof access.status === 'string' ? access.status : 'missing',
        owner: access.owner === 'client' ? 'client' : 'operator',
      },
    };
  });
  return { assets_root: note.assets_root, fonts };
};

interface FamilyScan {
  families: string[];
  unresolved: string[];
}

const collectProps = (bodies: string[]): Map<string, string[]> => {
  const props: Map<string, string[]> = new Map();
  for (const body of bodies) {
    for (const m of body.matchAll(CUSTOM_PROP_RE)) {
      const name: string = m[1];
      const value: string = m[2].replace(/!\s*important\s*$/i, '').trim();
      const declared: string[] | undefined = props.get(name);
      if (declared === undefined) props.set(name, [value]);
      else declared.push(value);
    }
  }
  return props;
};

const closeParen = (value: string, open: number): number => {
  let depth: number = 0;
  for (let i = open; i < value.length; i++) {
    if (value.charAt(i) === '(') depth++;
    else if (value.charAt(i) === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
};

const splitArgs = (args: string): { head: string; tail: string | null } => {
  let depth: number = 0;
  for (let i = 0; i < args.length; i++) {
    const c: string = args.charAt(i);
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === ',' && depth === 0) return { head: args.slice(0, i), tail: args.slice(i + 1) };
  }
  return { head: args, tail: null };
};

const substitute = (
  name: string,
  fallback: string | null,
  props: Map<string, string[]>,
  seen: Set<string>,
  dead: Set<string>,
  touched: string[],
): string => {
  if (seen.has(name)) {
    dead.add(name);
    return '';
  }
  const declared: string[] | undefined = props.get(name);
  if (declared !== undefined) {
    const next: Set<string> = new Set(seen);
    next.add(name);
    return declared.map((v: string): string => resolveValue(v, props, next, dead, touched)).join(',');
  }
  if (fallback === null) {
    dead.add(name);
    return '';
  }
  const resolved: string = resolveValue(fallback, props, seen, dead, touched);
  if (resolved.trim() === '') {
    dead.add(name);
    return '';
  }
  return resolved;
};

const resolveValue = (
  value: string,
  props: Map<string, string[]>,
  seen: Set<string>,
  dead: Set<string>,
  touched: string[],
): string => {
  let out: string = '';
  let i: number = 0;
  while (i < value.length) {
    const start: number = value.indexOf('var(', i);
    if (start < 0) return out + value.slice(i);
    const prev: string = start > 0 ? value.charAt(start - 1) : '';
    if (prev !== '' && /[A-Za-z0-9_-]/.test(prev)) {
      out += value.slice(i, start + 4);
      i = start + 4;
      continue;
    }
    out += value.slice(i, start);
    const close: number = closeParen(value, start + 3);
    if (close < 0) return out + value.slice(start);
    const args: { head: string; tail: string | null } = splitArgs(value.slice(start + 4, close));
    const name: string = args.head.trim();
    if (!touched.includes(name)) touched.push(name);
    out += substitute(name, args.tail, props, seen, dead, touched);
    i = close + 1;
  }
  return out;
};

const stripQuotes = (part: string): string => part.trim().replace(/^['"]+|['"]+$/g, '').trim();

const scanFamilies = (bodies: string[]): FamilyScan => {
  const props: Map<string, string[]> = collectProps(bodies);
  const families: string[] = [];
  const unresolved: string[] = [];
  for (const body of bodies) {
    for (const m of body.matchAll(FONT_FAMILY_RE)) {
      const dead: Set<string> = new Set();
      const touched: string[] = [];
      const resolved: string = resolveValue(m[1], props, new Set(), dead, touched);
      const parts: string[] = resolved
        .split(',')
        .map(stripQuotes)
        .filter((part: string): boolean => part !== '' && !CSS_WIDE_KEYWORDS.has(part.toLowerCase()));
      if (parts.length === 0) {
        for (const name of touched) if (dead.has(name) && !unresolved.includes(name)) unresolved.push(name);
        continue;
      }
      for (const part of parts) {
        if (!GENERIC_FAMILIES.has(part.toLowerCase())) families.push(part);
      }
    }
  }
  return { families, unresolved };
};

const htmlBodies = (html: string): string[] => {
  const bodies: string[] = [];
  for (const m of html.matchAll(STYLE_BLOCK_RE)) bodies.push(m[1]);
  for (const m of html.matchAll(STYLE_ATTR_RE)) bodies.push(m[1] ?? m[2]);
  return bodies;
};

const gateEntry = (entry: FontEntry, assetsRoot: string): string[] => {
  const missing = (input: string): string =>
    'FONT_INPUT_MISSING family=' + entry.family + ' input=' + input + ' owner=' + entry.access.owner;
  const lines: string[] = [];
  if (entry.source === 'local') {
    if (entry.license_evidence.trim() === '') lines.push(missing('license'));
    if (entry.files.length === 0) {
      lines.push(missing('files'));
    } else {
      for (const f of entry.files) {
        if (!LOCAL_EXTENSIONS.includes(extname(f.path).toLowerCase()) || !existsSync(join(assetsRoot, f.path))) {
          lines.push(missing('files'));
        }
      }
    }
  } else if (entry.source === 'provider-embed') {
    if (entry.license_evidence.trim() === '') lines.push(missing('license'));
    if (entry.embed_url === null || entry.embed_url.trim() === '' || entry.access.status !== 'granted') {
      lines.push(missing('kit-access'));
    }
  } else if (entry.source === 'google' && (entry.embed_url === null || entry.embed_url.trim() === '')) {
    lines.push(missing('embed-url'));
  }
  return lines;
};

const checkDir = (dir: string): CheckResult => {
  const lines: string[] = [];
  const errors: string[] = [];
  const htmlFiles: string[] = readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isFile() && (d.name === 'index.html' || d.name === 'final.html' || /^variant-.*\.html$/.test(d.name)))
    .map((d) => d.name)
    .sort();

  // The directory-level note is parsed first so its families can cover
  // index.html, which carries no embedded note of its own.
  let dirFamilies: string[] = [];
  const jsonPath: string = join(dir, '_font-delivery.json');
  if (existsSync(jsonPath)) {
    try {
      const note: FontNote = parseFontDeliveryNote(readFileSync(jsonPath, 'utf8'), '_font-delivery.json');
      dirFamilies = note.fonts.map((f) => f.family.toLowerCase());
      for (const f of note.fonts) lines.push(...gateEntry(f, join(dir, note.assets_root)));
    } catch (e) {
      errors.push('check-font-delivery: ' + (e as Error).message);
    }
  }

  for (const name of htmlFiles) {
    checkPage(join(dir, name), name, dirFamilies, name === 'index.html', lines, errors);
  }

  return { lines: [...new Set(lines)], errors };
};

const checkPage = (
  pageAbs: string,
  displayName: string,
  dirFamilies: string[],
  isGalleryIndex: boolean,
  lines: string[],
  errors: string[],
): void => {
  const html: string = readFileSync(pageAbs, 'utf8');
  const noteMatch: RegExpExecArray | null = NOTE_RE.exec(html);
  let families: string[] = [];
  if (noteMatch !== null) {
    try {
      const note: FontNote = parseFontDeliveryNote(noteMatch[1], displayName);
      families = note.fonts.map((f) => f.family.toLowerCase());
      // assets_root resolves against the page's own directory, which differs
      // from dir only for nested pages under --publish-dir.
      for (const f of note.fonts) lines.push(...gateEntry(f, join(dirname(pageAbs), note.assets_root)));
    } catch (e) {
      errors.push('check-font-delivery: ' + (e as Error).message);
    }
  }
  const coverage: string[] = [...families, ...dirFamilies];
  const scan: FamilyScan = scanFamilies(htmlBodies(html));
  for (const family of scan.families) {
    if (coverage.includes(family.toLowerCase())) continue;
    if (isGalleryIndex && SYSTEM_FAMILIES.has(family.toLowerCase())) continue;
    if (isGalleryIndex) {
      lines.push('FONT_INPUT_MISSING family=' + family + ' input=note owner=operator');
    } else {
      lines.push('FONT_NOTE_STALE file=' + displayName + ' family=' + family);
    }
  }
  for (const name2 of scan.unresolved) {
    lines.push('FONT_VAR_UNRESOLVED file=' + displayName + ' var=' + name2);
  }
};

const collectHtmlPaths = (root: string, sub: string, out: string[]): void => {
  for (const d of readdirSync(join(root, sub), { withFileTypes: true })) {
    const rel: string = sub === '' ? d.name : sub + '/' + d.name;
    if (d.isDirectory()) collectHtmlPaths(root, rel, out);
    else if (d.isFile() && extname(d.name).toLowerCase() === '.html') out.push(rel);
  }
};

export function checkPublishDir(dir: string): CheckResult {
  const lines: string[] = [];
  const errors: string[] = [];
  const htmlFiles: string[] = [];
  collectHtmlPaths(dir, '', htmlFiles);
  htmlFiles.sort();

  let dirFamilies: string[] = [];
  const jsonPath: string = join(dir, '_font-delivery.json');
  if (existsSync(jsonPath)) {
    try {
      const note: FontNote = parseFontDeliveryNote(readFileSync(jsonPath, 'utf8'), '_font-delivery.json');
      dirFamilies = note.fonts.map((f) => f.family.toLowerCase());
      for (const f of note.fonts) lines.push(...gateEntry(f, join(dir, note.assets_root)));
    } catch (e) {
      errors.push('check-font-delivery: ' + (e as Error).message);
    }
  }

  for (const rel of htmlFiles) {
    checkPage(join(dir, rel), rel, dirFamilies, rel === 'index.html', lines, errors);
  }

  return { lines: [...new Set(lines)], errors };
}

interface SelfTestCase {
  dir?: string;
  publishDir?: string;
  recording?: string;
  ok: boolean;
  expect: string;
}

const SELF_TEST_CASES: SelfTestCase[] = [
  { dir: 'all-sources-pass', ok: true, expect: '' },
  { dir: 'local-missing-file', ok: false, expect: 'FONT_INPUT_MISSING family=Brand Sans input=files owner=client' },
  { dir: 'local-empty-license', ok: false, expect: 'FONT_INPUT_MISSING family=Brand Sans input=license owner=client' },
  { dir: 'local-disallowed-extension', ok: false, expect: 'FONT_INPUT_MISSING family=Brand Sans input=files owner=operator' },
  { dir: 'provider-missing-embed-url', ok: false, expect: 'FONT_INPUT_MISSING family=Kit Serif input=kit-access owner=client' },
  { dir: 'provider-access-missing', ok: false, expect: 'FONT_INPUT_MISSING family=Kit Serif input=kit-access owner=client' },
  { dir: 'nested-path-variant', ok: true, expect: '' },
  { dir: 'nested-path-components', ok: true, expect: '' },
  { dir: 'repaired-variant-added-font', ok: false, expect: 'FONT_INPUT_MISSING family=Added input=files owner=client' },
  { dir: 'final-stale-font', ok: false, expect: 'FONT_NOTE_STALE file=final.html family=Sneaky' },
  { dir: 'empty-fonts', ok: true, expect: '' },
  { recording: 'variant-count-proofs/cases/mini-blueprint/plan', ok: true, expect: '' },
  { recording: 'variant-count-proofs/cases/one-design/plan', ok: true, expect: '' },
  { dir: 'synthetic-var-nested-fallback', ok: true, expect: '' },
  { dir: 'synthetic-var-nested-fallback-missing', ok: true, expect: '' },
  { dir: 'synthetic-var-undeclared-fallback', ok: true, expect: '' },
  {
    dir: 'synthetic-var-undeclared-no-fallback',
    ok: false,
    expect: 'FONT_VAR_UNRESOLVED file=variant-x.html var=--never-declared',
  },
  {
    dir: 'synthetic-custom-prop-stale-inactive',
    ok: false,
    expect: 'FONT_NOTE_STALE file=variant-x.html family=Sneaky Sans',
  },
  { dir: 'synthetic-var-generic-only', ok: true, expect: '' },
  {
    dir: 'gallery-index-uncovered',
    ok: false,
    expect: 'FONT_INPUT_MISSING family=Fixture Sans input=note owner=operator',
  },
  { dir: 'gallery-index-local-covered', ok: true, expect: '' },
  { dir: 'gallery-index-system-stack', ok: true, expect: '' },
  {
    dir: 'gallery-index-embed',
    ok: false,
    expect: 'FONT_INPUT_MISSING family=Kit Sans input=kit-access owner=client',
  },
  {
    publishDir: 'publish-nested-stale',
    ok: false,
    expect: 'FONT_NOTE_STALE file=pages/nested.html',
  },
  {
    publishDir: 'publish-nested-missing-files',
    ok: false,
    expect: 'FONT_INPUT_MISSING family=Nested Sans input=files',
  },
  { publishDir: 'publish-nested-pass', ok: true, expect: '' },
  {
    publishDir: 'publish-nested-index',
    ok: false,
    expect: 'FONT_NOTE_STALE file=pages/index.html',
  },
];

const runSelfTest = (): number => {
  const fixtureRoot: string = join(import.meta.dir, 'fixtures', 'font-delivery');
  const recordingsRoot: string = join(import.meta.dir, '..', '..', '..', 'workflow', 'scripts', 'recordings');
  let failures = 0;
  for (const c of SELF_TEST_CASES) {
    const target: string =
      c.recording !== undefined ? join(recordingsRoot, c.recording) : join(fixtureRoot, c.dir ?? c.publishDir ?? '');
    const result: CheckResult = c.publishDir !== undefined ? checkPublishDir(target) : checkDir(target);
    const ok: boolean = result.lines.length === 0 && result.errors.length === 0;
    const output: string = [...result.lines, ...result.errors].join('\n');
    const pass: boolean = ok === c.ok && (c.expect === '' || output.includes(c.expect));
    if (!pass) failures++;
    const detail: string = pass ? '' : ' got: ' + (output === '' ? '<no output>' : output);
    console.log((pass ? '[PASS] ' : '[FAIL] ') + (c.dir ?? c.publishDir ?? c.recording) + detail);
  }
  if (failures > 0) {
    console.error('check-font-delivery: ' + failures + ' self-test case(s) failed');
    return 1;
  }
  console.log('[PASS] font delivery fixtures verified');
  return 0;
};

if (import.meta.main) {
  const args: string[] = process.argv.slice(2);
  const dirIdx: number = args.indexOf('--dir');
  const publishIdx: number = args.indexOf('--publish-dir');
  if (args.includes('--self-test')) {
    process.exit(runSelfTest());
  } else if (dirIdx >= 0 && publishIdx < 0 && args[dirIdx + 1] !== undefined) {
    const dir: string = args[dirIdx + 1];
    if (!existsSync(dir)) {
      console.error('check-font-delivery: directory not found: ' + dir);
      process.exit(2);
    }
    const result: CheckResult = checkDir(dir);
    for (const line of result.lines) console.log(line);
    for (const err of result.errors) console.error(err);
    process.exit(result.lines.length === 0 && result.errors.length === 0 ? 0 : 1);
  } else if (publishIdx >= 0 && dirIdx < 0 && args[publishIdx + 1] !== undefined) {
    const dir: string = args[publishIdx + 1];
    if (!existsSync(dir)) {
      console.error('check-font-delivery: directory not found: ' + dir);
      process.exit(2);
    }
    const result: CheckResult = checkPublishDir(dir);
    for (const line of result.lines) console.log(line);
    for (const err of result.errors) console.error(err);
    process.exit(result.lines.length === 0 && result.errors.length === 0 ? 0 : 1);
  } else {
    console.error('usage: check-font-delivery.ts --dir <dir> | --publish-dir <dir> | --self-test');
    process.exit(2);
  }
}
