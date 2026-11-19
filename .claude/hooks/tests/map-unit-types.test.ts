/**
 * map-unit-types.test.ts
 *
 * Proves the Step-4 unit-type mapping, which lives in
 * .claude/skills/write-content/scripts/map-unit-types.ts (custom-page-unit
 * leaf, design hub-unit 3a). The tests drive the real CLI over the real
 * arch-create-ia architecture templates and over a scratch IA written to a
 * temp dir.
 *
 * Contract under test:
 *   bun .claude/skills/write-content/scripts/map-unit-types.ts <ia_path> <LOCAL|NATIONAL|ECOMMERCE> [--has-ecommerce]
 * - stdout: YAML `pages:` with one entry per IA page row
 *   {unit_id, route, type, unit_type, output_relpath, page_title, has_child_pages};
 *   unmapped rows carry null unit_type/output_relpath/page_title/has_child_pages.
 * - exit 0 when every row maps; exit 1 with one stderr line per unmatched row:
 *   `UNMAPPED_IA_PAGE <page name> | <TYPE> | <route> | <scope>`
 * - URL-keyed rows bind before TYPE-keyed rows; --has-ecommerce unions the
 *   Ecommerce TYPE rows onto a LOCAL or NATIONAL scope.
 */

import { describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { PAGE_TYPES } from '../../skills/write-content/scripts/map-unit-types';

const repoRoot = path.resolve(import.meta.dir, '../../..');
const SCRIPT = path.join(repoRoot, '.claude/skills/write-content/scripts/map-unit-types.ts');
const TEMPLATE_DIR = path.join(repoRoot, '.claude/skills/arch-create-ia/kit');

interface CliResult { code: number; stdout: string; stderr: string }
function run(iaPath: string, scope: string, extra: string[] = []): CliResult {
  const proc = Bun.spawnSync(['bun', SCRIPT, iaPath, scope, ...extra], {
    cwd: repoRoot,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

interface MappedPage {
  unit_id: string;
  route: string;
  type: string;
  unit_type: string | null;
  output_relpath: string | null;
  page_title: string | null;
  has_child_pages: boolean | null;
}
const pages = (r: CliResult): MappedPage[] =>
  ((yaml.load(r.stdout) as { pages?: MappedPage[] } | null)?.pages ?? []);

interface IaRow { name: string; route: string; type: string; pageType: string }

// Rows inside the `## Page Hierarchy` code block: `[tree][emoji] Name | /url/ | TYPE | pageType | "kw"`.
function templateRows(file: string): IaRow[] {
  const text = fs.readFileSync(file, 'utf8');
  const section = text.split(/^## Page Hierarchy\s*$/m)[1]?.split(/^## /m)[0] ?? '';
  const rows: IaRow[] = [];
  for (const line of section.split('\n')) {
    if (!line.includes('|')) continue;
    const body = line.replace(/^[\s│├└─-]+/, '');
    const fields = body.split('|').map((f) => f.trim());
    if (fields.length < 4 || !fields[1].startsWith('/')) continue;
    const name = fields[0].replace(/^\p{Extended_Pictographic}\s*/u, '').trim();
    rows.push({ name, route: fields[1], type: fields[2], pageType: fields[3] });
  }
  return rows;
}

const CORE: Readonly<Record<string, string>> = {
  '/': 'core-homepage',
  '/about': 'core-about',
  '/contact': 'core-contact',
  '/privacy': 'legal-page',
  '/terms': 'legal-page',
  '/pricing': 'core-pricing',
};

// Templates write routes in the project's route form; core bindings compare
// the slash-free key so either producer spelling keeps the same assertion.
const routeKey = (route: string): string => {
  const key = route.replace(/\/+$/, '');
  return key === '' ? '/' : key;
};
const CORE_DIRS: Readonly<Record<string, string>> = {
  'core-homepage': 'core-pages',
  'core-about': 'core-pages',
  'core-contact': 'core-pages',
  'legal-page': 'legal-pages',
  'core-pricing': 'pricing-pages',
};

const TEMPLATES: ReadonlyArray<{ file: string; scope: string }> = [
  { file: 'architecture-template-service-area-business.md', scope: 'LOCAL' },
  { file: 'architecture-template-physical-location-business.md', scope: 'LOCAL' },
  { file: 'architecture-template-b2b.md', scope: 'NATIONAL' },
  { file: 'architecture-template-b2c.md', scope: 'NATIONAL' },
  { file: 'architecture-template-ecommerce.md', scope: 'ECOMMERCE' },
];

describe('every page row of the real architecture templates gets exactly one outcome', () => {
  for (const { file, scope } of TEMPLATES) {
    test(`${file} (${scope})`, () => {
      const rows = templateRows(path.join(TEMPLATE_DIR, file));
      expect(rows.length).toBeGreaterThan(0);
      const r = run(path.join(TEMPLATE_DIR, file), scope);
      const out = pages(r);
      const byRoute = new Map(out.map((p) => [p.route, p]));
      for (const row of rows) {
        const mapped = byRoute.get(row.route);
        if (routeKey(row.route) in CORE) {
          // URL-keyed core routes keep their unit_type whatever TYPE the template gives them.
          expect(mapped, `${row.route} missing from stdout`).toBeDefined();
          expect(mapped!.unit_type, `${row.route} TYPE ${row.type}`).toBe(CORE[routeKey(row.route)]);
          expect(mapped!.output_relpath).toBe(`${CORE_DIRS[CORE[routeKey(row.route)]]}/${mapped!.unit_id}.md`);
        } else if (row.type === 'CUSTOM') {
          expect(mapped, `${row.route} missing from stdout`).toBeDefined();
          expect(mapped!.unit_type, `${row.route} CUSTOM row`).toBe('custom-page');
          expect(mapped!.output_relpath).toBe(`custom-pages/${mapped!.unit_id}.md`);
          expect(mapped!.page_title, `${row.route} page_title`).toBe(row.name);
          expect(typeof mapped!.has_child_pages).toBe('boolean');
        } else {
          // Exactly one outcome: a resolved unit_type on the stdout row, or an
          // UNMAPPED_IA_PAGE stderr line (the row still appears with null fields).
          const refused = r.stderr.split('\n').some((line) =>
            line.includes('UNMAPPED_IA_PAGE') && line.includes(row.route) && line.includes(row.type));
          const resolved = mapped !== undefined && mapped.unit_type !== null;
          expect(resolved || refused, `${row.route} (${row.type}) got no outcome`).toBe(true);
          expect(!(resolved && refused), `${row.route} got two outcomes`).toBe(true);
        }
      }
      expect(r.code === 0 || r.stderr.includes('UNMAPPED_IA_PAGE'),
        `${file} exit ${r.code} with no refusal text`).toBe(true);
      if (r.code !== 0) {
        for (const line of r.stderr.split('\n').filter((l) => l.includes('UNMAPPED_IA_PAGE'))) {
          expect(line, 'refusal names name | TYPE | route | scope').toMatch(/\S.*\|.*\|.*\|.*\S/);
        }
      }
    });
  }
});

test('LOCAL templates exit 0: every template row resolves', () => {
  for (const file of ['architecture-template-service-area-business.md', 'architecture-template-physical-location-business.md']) {
    const r = run(path.join(TEMPLATE_DIR, file), 'LOCAL');
    expect(r.code, `${file} stderr: ${r.stderr}`).toBe(0);
  }
});

// status-pages-get-a-writer: SECONDARY rows now map to custom-page, so the
// refusal is proven on a LOCAL SOLUTION row (a National-only TYPE) instead.
test('an IA row no mapping claims exits non-zero naming each unmatched row; the reported hub resolves at head', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'map-unit-types-'));
  const ia = path.join(dir, 'ia.md');
  fs.writeFileSync(ia, [
    '# Information Architecture',
    '',
    '## Page Inventory',
    '',
    '- Home | / | HOME | HOME | "kw"',
    '- Injectable Services | /services/injectables/ | CUSTOM | CUSTOM | "kw"',
    '- Botox | /services/injectables/botox/ | SERVICE | SERVICE | "kw"',
    '- New Patients | /new-patients/ | CUSTOM | CUSTOM | "kw"',
    '- Careers | /careers/ | SECONDARY | SECONDARY | "kw"',
    '- Help Center | /help/ | SECONDARY | SECONDARY | "kw"',
    '- Fleet Software | /solutions/fleet/ | SOLUTION | SOLUTION | "kw"',
    '',
  ].join('\n'));
  const r = run(ia, 'LOCAL');
  expect(r.code).toBe(1);
  const refusal = r.stderr;
  expect(refusal).toContain('UNMAPPED_IA_PAGE Fleet Software | SOLUTION | /solutions/fleet/ | LOCAL');
  expect(refusal.split('\n').filter((line) => line.includes('UNMAPPED_IA_PAGE'))).toHaveLength(1);
  for (const route of ['/careers/', '/help/']) {
    expect(refusal).not.toContain(route);
    expect(pages(r).find((p) => p.route === route)!.unit_type, `${route} SECONDARY row`).toBe('custom-page');
  }
  // The reported hub row (#301) resolves to custom-page at the leaf head and is not refused.
  expect(refusal).not.toContain('/services/injectables/');
  const out = pages(r);
  const hub = out.find((p) => p.route === '/services/injectables/');
  expect(hub).toBeDefined();
  expect(hub!.unit_type).toBe('custom-page');
  expect(hub!.output_relpath).toBe('custom-pages/injectables.md');
  expect(hub!.page_title).toBe('Injectable Services');
  expect(hub!.has_child_pages).toBe(true);
  const childless = out.find((p) => p.route === '/new-patients/');
  expect(childless).toBeDefined();
  expect(childless!.unit_type).toBe('custom-page');
  expect(childless!.has_child_pages).toBe(false);
  const home = out.find((p) => p.route === '/');
  expect(home!.unit_id).toBe('homepage');
  expect(home!.unit_type).toBe('core-homepage');
});

// status-pages-get-a-writer criterion 1: every SECONDARY row no URL rule binds
// maps to custom-page in every scope, with no route list; URL rules still win.
describe('SECONDARY rows map to custom-page in every scope (status-pages-get-a-writer criterion 1)', () => {
  const mapIa = (scope: string, rows: readonly string[]): { result: CliResult; types: Record<string, string | null> } => {
    const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'map-unit-types-secondary-'));
    const ia: string = path.join(dir, 'ia.md');
    try {
      fs.writeFileSync(ia, ['# IA', '', '## Page Inventory', '', ...rows, ''].join('\n'));
      const result: CliResult = run(ia, scope);
      return { result, types: Object.fromEntries(pages(result).map((page) => [page.route, page.unit_type])) };
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
  const HOME_ROW = '- Home | / | HOME | HOME | "kw"';
  const secondary = (name: string, route: string): string => `- ${name} | ${route} | SECONDARY | SECONDARY | -`;

  test('LOCAL: /thank-you, /form-error and an unlisted status route map to custom-page; /privacy, /terms, /contact keep their URL rules', () => {
    const { result, types } = mapIa('LOCAL', [
      HOME_ROW,
      secondary('Thank You', '/thank-you/'),
      secondary('Form Error', '/form-error/'),
      secondary('Booking Received', '/booking-received/'),
      secondary('Privacy Policy', '/privacy/'),
      secondary('Terms of Service', '/terms/'),
      secondary('Contact', '/contact/'),
    ]);
    expect(result.stderr).not.toContain('UNMAPPED_IA_PAGE');
    expect(result.code, result.stderr).toBe(0);
    expect(types).toEqual({
      '/': 'core-homepage',
      '/thank-you/': 'custom-page',
      '/form-error/': 'custom-page',
      '/booking-received/': 'custom-page',
      '/privacy/': 'legal-page',
      '/terms/': 'legal-page',
      '/contact/': 'core-contact',
    });
    const thanks: MappedPage = pages(result).find((page) => page.route === '/thank-you/')!;
    expect(thanks.output_relpath).toBe('custom-pages/thank-you.md');
    expect(thanks.page_title).toBe('Thank You');
  });

  test('NATIONAL: /careers maps to custom-page; /pricing and /privacy keep their URL rules', () => {
    const { result, types } = mapIa('NATIONAL', [
      HOME_ROW,
      secondary('Careers', '/careers/'),
      secondary('Pricing', '/pricing/'),
      secondary('Privacy Policy', '/privacy/'),
    ]);
    expect(result.stderr).not.toContain('UNMAPPED_IA_PAGE');
    expect(result.code, result.stderr).toBe(0);
    expect(types).toEqual({ '/': 'core-homepage', '/careers/': 'custom-page', '/pricing/': 'core-pricing', '/privacy/': 'legal-page' });
  });

  test('ECOMMERCE: /returns and /shipping map to custom-page; /terms keeps its URL rule', () => {
    const { result, types } = mapIa('ECOMMERCE', [
      HOME_ROW,
      secondary('Returns', '/returns/'),
      secondary('Shipping', '/shipping/'),
      secondary('Terms of Service', '/terms/'),
    ]);
    expect(result.stderr).not.toContain('UNMAPPED_IA_PAGE');
    expect(result.code, result.stderr).toBe(0);
    expect(types).toEqual({ '/': 'core-homepage', '/returns/': 'custom-page', '/shipping/': 'custom-page', '/terms/': 'legal-page' });
  });
});

// status-pages-get-a-writer criterion 2: business-facts.ts checks trust-file
// page_types against this export, so it keeps the same values in the same order.
test('PAGE_TYPES keeps the same pageType set (status-pages-get-a-writer criterion 2)', () => {
  expect(PAGE_TYPES).toEqual([
    'SERVICE', 'SERVICE-LOCATION', 'SERVICE-AREA-COMBO', 'LOCATION', 'SERVICE-AREA', 'SOLUTION', 'INDUSTRY',
    'RESOURCE', 'PRODUCT', 'CATEGORY', 'COLLECTION', 'BUYING-GUIDE', 'COMPARISON', 'FUNCTIONAL', 'CUSTOM', 'SECONDARY',
  ]);
});

test('has_ecommerce unions ecommerce TYPE rows onto the primary scope', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'map-unit-types-hybrid-'));
  const ia = path.join(dir, 'ia.md');
  fs.writeFileSync(ia, [
    '- Home | / | HOME | HOME | "kw"',
    '- Botox | /services/botox/ | SERVICE | SERVICE | "kw"',
    '- A Product | /products/widget/ | PRODUCT | PRODUCT | "kw"',
    '',
  ].join('\n'));
  const localOnly = run(ia, 'LOCAL');
  expect(localOnly.code).toBe(1);
  expect(localOnly.stderr).toContain('/products/widget/');
  const hybrid = run(ia, 'LOCAL', ['--has-ecommerce']);
  const product = pages(hybrid).find((p) => p.route === '/products/widget/');
  expect(product).toBeDefined();
  expect(product!.unit_type).toBe('product-page');
  expect(hybrid.code, `hybrid stderr: ${hybrid.stderr}`).toBe(0);
  const service = pages(hybrid).find((p) => p.route === '/services/botox/');
  expect(service!.unit_type).toBe('service-page');
});

test('missing arguments exit 2 with usage', () => {
  const proc = Bun.spawnSync(['bun', SCRIPT], { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
  expect(proc.exitCode).toBe(2);
  expect(proc.stderr.toString()).toContain('map-unit-types');
});


test('editorial Page Names containing format or legend remain mapped', () => {
  const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'map-unit-types-names-'));
  const ia: string = path.join(dir, 'ia.md');
  const source: string = fs.readFileSync(path.join(repoRoot, '.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/ia/ia.md'), 'utf8');
  try {
    for (const title of ['Patient Information', 'Legend']) {
      fs.writeFileSync(ia, source.replace('Patient Resources | /new-patients/', `${title} | /new-patients/`));
      const result: CliResult = run(ia, 'LOCAL');
      expect(result.code, result.stderr).toBe(0);
      expect(pages(result).find((page) => page.route === '/new-patients/')).toEqual(expect.objectContaining({
        unit_type: 'custom-page', page_title: title, output_relpath: 'custom-pages/new-patients.md',
      }));
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});


test('documented location and combo routes keep distinct spec and output paths', () => {
  const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'map-unit-types-combos-'));
  const ia: string = path.join(dir, 'ia.md');
  try {
    for (const mapping of ['local-pages.md']) {
      const source: string = fs.readFileSync(path.join(repoRoot, '.claude/skills/arch-create-ia/subroutines/mapping', mapping), 'utf8');
      const rows: string[] = source.split('\n')
        .filter((line) => /^\| (LOCATION|SERVICE-LOCATION|SERVICE-AREA|SERVICE-AREA-COMBO) \|/.test(line))
        .map((line) => {
          const fields: string[] = line.split('|').map((field) => field.trim());
          return `- ${fields[2]} | ${fields[3]} | ${fields[4]} | ${fields[4]} | "kw"`;
        });
      expect(rows.length).toBe(3);
      fs.writeFileSync(ia, rows.join('\n'));
      const result: CliResult = run(ia, 'LOCAL');
      expect(result.code, result.stderr).toBe(0);
      const mapped: MappedPage[] = pages(result);
      expect(mapped.length).toBe(rows.length);
      expect(new Set(mapped.map((page) => `unit-specs/${page.unit_id}.yaml`)).size).toBe(rows.length);
      expect(new Set(mapped.map((page) => page.output_relpath)).size).toBe(rows.length);
      fs.writeFileSync(ia, rows.toReversed().join('\n'));
      expect(pages(run(ia, 'LOCAL')).toReversed()).toEqual(mapped);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// build-routes criterion 5: when any IA row carries a tree prefix, tree nesting
// decides has_child_pages for every row (true exactly when the next tree row is
// deeper, depth read by comparing prefix lengths), whatever heading holds the
// tree. The inventory hub test above keeps URL descent for IAs with no tree.
describe('tree IA: has_child_pages follows tree nesting (build-routes criterion 5)', () => {
  const treeRows = (lines: readonly string[]): string => lines.join('\n');
  const flags = (text: string): Record<string, boolean | null> => {
    const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'map-unit-types-tree-'));
    const ia: string = path.join(dir, 'ia.md');
    try {
      fs.writeFileSync(ia, text);
      const result: CliResult = run(ia, 'LOCAL');
      expect(result.code, result.stderr).toBe(0);
      return Object.fromEntries(pages(result).map((page) => [page.route, page.has_child_pages]));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
  const ROWS: readonly string[] = [
    '🏠 Home | / | HOME | HOME | "kw"',
    '├── 📂 Services | /services | CUSTOM | CUSTOM | "kw"',
    '│   ├── 🔧 Bed Bugs | /bed-bugs | SERVICE | SERVICE | "kw"',
    '│   └── 🔧 Ants | /ants | SERVICE | SERVICE | "kw"',
    '├── 📍 Bed Bugs in Amherst | /bed-bugs/amherst-ny | SERVICE-LOCATION | SERVICE-LOCATION | "kw"',
    '├── 📂 About | /about | CUSTOM | CUSTOM | "kw"',
    '│   └── 📂 Our Team | /team | CUSTOM | CUSTOM | "kw"',
    '└── 📄 Contact | /contact | SECONDARY | SECONDARY | "kw"',
  ];
  const EXPECTED: Readonly<Record<string, boolean>> = {
    '/': true,
    '/services': true,
    '/bed-bugs': false,
    '/ants': false,
    '/bed-bugs/amherst-ny': false,
    '/about': true,
    '/team': false,
    '/contact': false,
  };

  test('Page Hierarchy tree: the hub over root services is true, a root service beside its town row is false', () => {
    expect(flags(['# IA', '', '## Page Hierarchy', '', '```', treeRows(ROWS), '```', ''].join('\n'))).toEqual(EXPECTED);
  });

  test('depth compares prefix lengths, never a fixed width', () => {
    const narrow: string[] = ROWS.map((row) => row.replace(/── /g, '─ ').replace(/│ {3}/g, '│ '));
    expect(narrow[2].startsWith('│ ├─ ')).toBe(true);
    expect(flags(['# IA', '', '## Page Hierarchy', '', '```', treeRows(narrow), '```', ''].join('\n'))).toEqual(EXPECTED);
  });

  test('a tree under any heading decides by nesting', () => {
    expect(flags(['# IA', '', '## Site Tree Diagram', '', '```', treeRows(ROWS), '```', ''].join('\n'))).toEqual(EXPECTED);
  });

  test('classify is unchanged on a tree IA', () => {
    const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'map-unit-types-tree-classify-'));
    const ia: string = path.join(dir, 'ia.md');
    try {
      fs.writeFileSync(ia, ['## Page Hierarchy', '', '```', treeRows(ROWS), '```', ''].join('\n'));
      const types: Record<string, string | null> = Object.fromEntries(pages(run(ia, 'LOCAL')).map((page) => [page.route, page.unit_type]));
      expect(types).toEqual({
        '/': 'core-homepage',
        '/services': 'custom-page',
        '/bed-bugs': 'service-page',
        '/ants': 'service-page',
        '/bed-bugs/amherst-ny': 'service-page',
        '/about': 'core-about',
        '/team': 'custom-page',
        '/contact': 'core-contact',
      });
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
