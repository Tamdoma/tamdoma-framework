/**
 * keyword-duplicates.test.ts
 *
 * Proves the arch-create-ia keyword duplicate check (leaf keyword-duplicates).
 * The tests drive the real CLI over small IA files written to a temp dir.
 *
 * Contract under test:
 *   bun .claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts <ia_path>
 * - exit 0 when no two distinct routes hold the same normalized keyword part.
 * - non-zero exit when they do, with stderr naming the shared phrase and both routes.
 * - rows come from parseIaRows (write-content/scripts/map-unit-types.ts); its emitted
 *   YAML stays unchanged by the keyword field it now returns.
 */

import { describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as yaml from 'js-yaml';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const CHECK: string = path.join(repoRoot, '.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts');
const MAP: string = path.join(repoRoot, '.claude/skills/write-content/scripts/map-unit-types.ts');
const SPINE_IA: string = path.join(repoRoot, '.claude/hooks/tests/fixtures/schema-spine/family/ia/ecommerce.md');
const ECOM_TEMPLATE: string = path.join(repoRoot, '.claude/skills/arch-create-ia/kit/architecture-template-ecommerce.md');

interface CliResult { code: number; stdout: string; stderr: string }
const spawn = (args: readonly string[]): CliResult => {
  const proc = Bun.spawnSync(['bun', ...args], { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
};

const writeIa = (body: string): string => {
  const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'keyword-duplicates-'));
  const file: string = path.join(dir, 'ia.md');
  fs.writeFileSync(file, `# Information Architecture\n\n${body}`);
  return file;
};

const hierarchy = (rows: readonly string[]): string =>
  `## Page Hierarchy\n\n\`\`\`\n${rows.join('\n')}\n\`\`\`\n`;

const check = (body: string): CliResult => spawn([CHECK, writeIa(body)]);

const HOME = '🏠 Home | / | HOME | CUSTOM | "outdoor gear"';

describe('refuses two routes holding the same normalized keyword (criterion 1)', () => {
  const refuses = (category: string, product: string, phrase: string): void => {
    const result: CliResult = check(hierarchy([
      HOME,
      `├── 📦 Mats | /shop/mats/ | CATEGORY | CATEGORY | ${category}`,
      `│   └── 🛒 Mat | /products/mat/ | PRODUCT | PRODUCT | ${product}`,
    ]));
    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain(phrase);
    expect(result.stderr).toContain('/shop/mats/');
    expect(result.stderr).toContain('/products/mat/');
  };

  test('case and inner whitespace differ', () => {
    refuses('"Podloga protiv umora"', '"podloga  protiv umora"', 'podloga protiv umora');
  });
  test('one " / " part shared between two cells', () => {
    refuses('"garažni pod / garage floor tiles"', '"garažne podne ploče / garage floor tiles"', 'garage floor tiles');
  });
  test('&amp; versus &', () => {
    refuses('"mats &amp; tiles"', '"mats & tiles"', 'mats & tiles');
  });
  test('composed versus decomposed garažni', () => {
    refuses('"garažni pod"', `"${'garažni pod'.normalize('NFD')}"`, 'garažni pod'.normalize('NFC'));
  });
  test('quoted versus unquoted', () => {
    refuses('"gumeni pod za štalu"', 'gumeni pod za štalu', 'gumeni pod za štalu');
  });
});

describe('passes distinct keywords, noindex dashes and repeated routes (criterion 2)', () => {
  test('diacritic, suffix, dash, empty and repeated-route rows pass', () => {
    const result: CliResult = check([
      hierarchy([
        HOME,
        '├── 📦 Garage | /shop/garage/ | CATEGORY | CATEGORY | "garažni pod"',
        '│   └── 🛒 Tile | /products/tile/ | PRODUCT | PRODUCT | "garazni pod"',
        '├── 📦 Floors | /shop/floors/ | CATEGORY | CATEGORY | "pod za garažu"',
        '├── 📖 Guide | /guides/floors/ | BUYING-GUIDE | BUYING-GUIDE | "pod za garažu vodič"',
        '├── ⚙️ Cart | /cart/ | FUNCTIONAL | FUNCTIONAL | -',
        '├── ⚙️ Checkout | /checkout/ | FUNCTIONAL | FUNCTIONAL | -',
        '├── 📄 Shipping | /shipping/ | SECONDARY | SECONDARY | ""',
        '└── 📄 Returns | /returns/ | SECONDARY | SECONDARY | ""',
      ]),
      '## Page Inventory',
      '',
      '- Garage | /shop/garage/ | COLLECTION | COLLECTION | "garažni pod"',
      '- Tile | /products/tile/ | PRODUCT | PRODUCT | "garazni pod"',
      '- Floors | /shop/floors/ | CATEGORY | CATEGORY | "pod za garažu"',
      '',
    ].join('\n'));
    expect(result.stderr).toBe('');
    expect(result.code).toBe(0);
  });
});

describe('parseIaRows keyword field leaves map-unit-types output unchanged (criterion 4)', () => {
  test('committed spine e-commerce IA fixture prints its base output', () => {
    const result: CliResult = spawn([MAP, SPINE_IA, 'ECOMMERCE']);
    expect(result.code).toBe(0);
    expect(result.stdout).toBe('pages: []\n');
  });
  test('emitted pages keep exactly the seven mapped keys', () => {
    const result: CliResult = spawn([MAP, ECOM_TEMPLATE, 'ECOMMERCE']);
    const pages = (yaml.load(result.stdout) as { pages: Record<string, string | boolean | null>[] }).pages;
    expect(pages.length).toBeGreaterThan(0);
    for (const page of pages) {
      expect(Object.keys(page)).toEqual(['unit_id', 'route', 'type', 'unit_type', 'output_relpath', 'page_title', 'has_child_pages']);
    }
  });
});
