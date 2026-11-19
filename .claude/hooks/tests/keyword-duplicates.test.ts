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
 * - rows come from parseIaRows (arch-create-ia/scripts/ia-tree.ts), which reads only the
 *   ## Page Hierarchy tree and refuses an IA without one.
 * - map-unit-types reads the stamped page plan; its emitted YAML keeps the seven mapped keys.
 */

import { describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { writeStampedPlan } from './harness/stamped-plan';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const CHECK: string = path.join(repoRoot, '.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts');
const MAP: string = path.join(repoRoot, '.claude/skills/write-content/scripts/map-unit-types.ts');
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

describe('passes distinct keywords and noindex dashes; refuses rows outside a ## Page Hierarchy tree (criterion 2)', () => {
  test('diacritic, suffix, dash and empty rows pass; the same rows with no ## Page Hierarchy heading are refused', () => {
    const tree: string = hierarchy([
        HOME,
        '├── 📦 Garage | /shop/garage/ | CATEGORY | CATEGORY | "garažni pod"',
        '│   └── 🛒 Tile | /products/tile/ | PRODUCT | PRODUCT | "garazni pod"',
        '├── 📦 Floors | /shop/floors/ | CATEGORY | CATEGORY | "pod za garažu"',
        '├── 📖 Guide | /guides/floors/ | BUYING-GUIDE | BUYING-GUIDE | "pod za garažu vodič"',
        '├── ⚙️ Cart | /cart/ | FUNCTIONAL | FUNCTIONAL | -',
        '├── ⚙️ Checkout | /checkout/ | FUNCTIONAL | FUNCTIONAL | -',
        '├── 📄 Shipping | /shipping/ | SECONDARY | SECONDARY | ""',
        '└── 📄 Returns | /returns/ | SECONDARY | SECONDARY | ""',
    ]);
    const result: CliResult = check(tree);
    expect(result.stderr).toBe('');
    expect(result.code).toBe(0);
    const flat: CliResult = check(tree.replace('## Page Hierarchy', '## Site Tree'));
    expect(flat.code).toBe(1);
    expect(flat.stderr).toContain('check-keyword-duplicates: IA_TREE_INVALID');
    expect(flat.stderr).toContain('## Page Hierarchy');
  });
});

describe('the keyword field leaves map-unit-types output unchanged (criterion 4)', () => {
  test('emitted pages keep exactly the seven mapped keys', () => {
    const plan: string = writeStampedPlan(fs.readFileSync(ECOM_TEMPLATE, 'utf8'), path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'keyword-duplicates-plan-')), 'page-plan.yaml'));
    const result: CliResult = spawn([MAP, plan, 'ECOMMERCE']);
    const pages = (yaml.load(result.stdout) as { pages: Record<string, string | boolean | null>[] }).pages;
    expect(pages.length).toBeGreaterThan(0);
    for (const page of pages) {
      expect(Object.keys(page)).toEqual(['unit_id', 'route', 'type', 'unit_type', 'output_relpath', 'page_title', 'has_child_pages']);
    }
  });
});
