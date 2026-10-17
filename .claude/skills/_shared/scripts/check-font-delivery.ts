// Validates font delivery notes for a directory of variants or a component library.
// Usage: bun check-font-delivery.ts --dir <dir> | --self-test
// Exit 0 when every note passes; exit 1 on any FONT_INPUT_MISSING or FONT_NOTE_STALE line.
// No network calls: kit access is judged from the recorded access.status only.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

type Source = 'local' | 'provider-embed' | 'google' | 'system';
type Owner = 'client' | 'operator';

interface FontFile {
  path: string;
}

interface FontEntry {
  family: string;
  source: Source;
  files: FontFile[];
  embed_url: string | null;
  license_evidence: string;
  access: { status: string; owner: Owner };
}

interface FontNote {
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
const NOTE_RE: RegExp = /<script\b[^>]*\bid=["']font-delivery["'][^>]*>([\s\S]*?)<\/script>/i;
const STYLE_BLOCK_RE: RegExp = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
const STYLE_ATTR_RE: RegExp = /\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const FONT_FAMILY_RE: RegExp = /font-family\s*:\s*([^;}]+)/gi;

const parseNote = (raw: string, origin: string): FontNote => {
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
          const p: unknown = x && typeof x === 'object' ? (x as Record<string, unknown>).path : undefined;
          return { path: typeof p === 'string' ? p : '' };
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

const cssFamilies = (css: string): string[] => {
  const names: string[] = [];
  for (const m of css.matchAll(FONT_FAMILY_RE)) {
    for (const part of m[1].split(',')) {
      const name: string = part.trim().replace(/^['"]+|['"]+$/g, '').trim();
      if (name !== '' && !GENERIC_FAMILIES.has(name.toLowerCase())) names.push(name);
    }
  }
  return names;
};

const htmlFamilies = (html: string): string[] => {
  const names: string[] = [];
  for (const m of html.matchAll(STYLE_BLOCK_RE)) names.push(...cssFamilies(m[1]));
  for (const m of html.matchAll(STYLE_ATTR_RE)) names.push(...cssFamilies(m[1] ?? m[2]));
  return names;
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
  }
  return lines;
};

const checkDir = (dir: string): CheckResult => {
  const lines: string[] = [];
  const errors: string[] = [];
  const htmlFiles: string[] = readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isFile() && (d.name === 'final.html' || /^variant-.*\.html$/.test(d.name)))
    .map((d) => d.name)
    .sort();

  for (const name of htmlFiles) {
    const filePath: string = join(dir, name);
    const html: string = readFileSync(filePath, 'utf8');
    const noteMatch: RegExpExecArray | null = NOTE_RE.exec(html);
    let families: string[] = [];
    if (noteMatch !== null) {
      try {
        const note: FontNote = parseNote(noteMatch[1], name);
        families = note.fonts.map((f) => f.family.toLowerCase());
        for (const f of note.fonts) lines.push(...gateEntry(f, join(dir, note.assets_root)));
      } catch (e) {
        errors.push('check-font-delivery: ' + (e as Error).message);
      }
    }
    for (const name2 of htmlFamilies(html)) {
      if (!families.includes(name2.toLowerCase())) {
        lines.push('FONT_NOTE_STALE file=' + name + ' family=' + name2);
      }
    }
  }

  const jsonPath: string = join(dir, '_font-delivery.json');
  if (existsSync(jsonPath)) {
    try {
      const note: FontNote = parseNote(readFileSync(jsonPath, 'utf8'), '_font-delivery.json');
      for (const f of note.fonts) lines.push(...gateEntry(f, join(dir, note.assets_root)));
    } catch (e) {
      errors.push('check-font-delivery: ' + (e as Error).message);
    }
  }

  return { lines: [...new Set(lines)], errors };
};

interface SelfTestCase {
  dir?: string;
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
];

const runSelfTest = (): number => {
  const fixtureRoot: string = join(import.meta.dir, 'fixtures', 'font-delivery');
  const recordingsRoot: string = join(import.meta.dir, '..', '..', '..', 'workflow', 'scripts', 'recordings');
  let failures = 0;
  for (const c of SELF_TEST_CASES) {
    const target: string =
      c.recording !== undefined ? join(recordingsRoot, c.recording) : join(fixtureRoot, c.dir ?? '');
    const result: CheckResult = checkDir(target);
    const ok: boolean = result.lines.length === 0 && result.errors.length === 0;
    const output: string = [...result.lines, ...result.errors].join('\n');
    const pass: boolean = ok === c.ok && (c.expect === '' || output.includes(c.expect));
    if (!pass) failures++;
    const detail: string = pass ? '' : ' got: ' + (output === '' ? '<no output>' : output);
    console.log((pass ? '[PASS] ' : '[FAIL] ') + (c.dir ?? c.recording) + detail);
  }
  if (failures > 0) {
    console.error('check-font-delivery: ' + failures + ' self-test case(s) failed');
    return 1;
  }
  console.log('[PASS] font delivery fixtures verified');
  return 0;
};

const args: string[] = process.argv.slice(2);
const dirIdx: number = args.indexOf('--dir');
if (args.includes('--self-test')) {
  process.exit(runSelfTest());
} else if (dirIdx >= 0 && args[dirIdx + 1] !== undefined) {
  const dir: string = args[dirIdx + 1];
  if (!existsSync(dir)) {
    console.error('check-font-delivery: directory not found: ' + dir);
    process.exit(2);
  }
  const result: CheckResult = checkDir(dir);
  for (const line of result.lines) console.log(line);
  for (const err of result.errors) console.error(err);
  process.exit(result.lines.length === 0 && result.errors.length === 0 ? 0 : 1);
} else {
  console.error('usage: check-font-delivery.ts --dir <dir> | --self-test');
  process.exit(2);
}
