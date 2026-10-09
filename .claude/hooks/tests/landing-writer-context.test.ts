/**
 * landing-writer-context.test.ts
 *
 * Proves the real injector's context for write-draft-landing-copy carries no
 * formula stock (library, deleted subroutines, retired names, formula markers,
 * word caps) and that the execution route carries the hero subroutine with a
 * Page Title field. Checks absence and one field's presence, never wording.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';
import * as yaml from 'js-yaml';

const repoRoot: string = path.resolve(__dirname, '../../..');
const script: string = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
const skillDir: string = path.join(repoRoot, '.claude/skills/write-draft-landing-copy');
const skillMd: string = path.join(skillDir, 'SKILL.md');
const discoveryMd: string = path.join(repoRoot, '.claude/skills/_shared/business-data-discovery.md');
const skillName = 'write-draft-landing-copy';
const tmpDir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'landing-writer-context-'));

afterAll(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

const routes = ['prep', 'execution', 'default', 'targeted'] as const;
type Route = (typeof routes)[number];

interface Forbidden { label: string; pattern: RegExp }

const escapeRegExp = (token: string): string => token.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

// The retired library filename is joined from parts so cleanup greps stay clean.
const retiredLibrary: string = ['joanna', 'wiebe', 'methodology'].join('-');

const pathTokens: string[] = [
  retiredLibrary,
  'framework/rule-of-one',
  'validation/rule-of-one',
  'validation/seven-sweeps',
];
const wordTokens: string[] = [
  'SPO', 'Trojan Horse', 'Russian Doll', 'Citation Nugget', 'Entity Anchoring', 'Bursty',
  'Token Proximity', 'Simulated Specificity', 'Double Duty', 'vectorized', '12 principles',
  'Rule of One', 'Sweep', 'PAS', 'Even If', 'I Want To', 'twist the knife', 'best friend',
];

const forbidden: Forbidden[] = [
  ...pathTokens.map((t): Forbidden => ({ label: t, pattern: new RegExp(escapeRegExp(t), 'i') })),
  ...wordTokens.map((t): Forbidden => ({ label: t, pattern: new RegExp(`\\b${escapeRegExp(t)}\\b`, 'i') })),
  { label: 'word cap', pattern: /\b\d+(\s*[-–]\s*\d+)?\s+words?\b/i },
];

const leaks = (text: string, where: string): string[] =>
  forbidden.flatMap(({ label, pattern }): string[] => {
    const match = pattern.exec(text);
    return match ? [`"${label}" leaked in ${where}: matched "${match[0]}"`] : [];
  });

interface RunResult { code: number; stdout: string; stderr: string }

const buildContext = (route: Route): RunResult => {
  const handoff: string = path.join(tmpDir, `handoff-${route}.json`);
  fs.writeFileSync(
    handoff,
    JSON.stringify({ $schema: 'handoff-v1', mode: 'direct', route, inputs: {}, outputs: {} }),
  );
  const proc = Bun.spawnSync(['bun', script, skillName, handoff, route], {
    cwd: repoRoot,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
};

const results: Record<Route, RunResult> = {
  prep: buildContext('prep'),
  execution: buildContext('execution'),
  default: buildContext('default'),
  targeted: buildContext('targeted'),
};

// Sections are joined by "\n---\n\n"; cut only where a known section heading follows.
const sectionsOf = (stdout: string): string[] =>
  stdout.split(/\n---\n\n(?=## (?:Handoff|Principles|Quick reference|Contracts|Library: |Subroutine: |Log facts))/);

describe('write-draft-landing-copy injector context', () => {
  for (const route of routes) {
    test(`${route}: injector exits 0`, () => {
      const { code, stderr } = results[route];
      expect(code, `route ${route} exit ${code}: ${stderr}`).toBe(0);
    });

    test(`${route}: stdout carries no formula stock`, () => {
      expect(leaks(results[route].stdout, `route ${route}`)).toEqual([]);
    });
  }

  test('SKILL.md body carries no formula stock', () => {
    const body: string = fs.readFileSync(skillMd, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
    expect(leaks(body, 'SKILL.md body')).toEqual([]);
  });

  test('execution carries the hero subroutine with a Page Title field', () => {
    const hero: string | undefined = sectionsOf(results.execution.stdout).find((s) =>
      s.startsWith('## Subroutine: sections/hero'),
    );
    expect(hero, 'execution stdout has no sections/hero subroutine').toBeDefined();
    expect(hero ?? '', 'hero subroutine has no Page Title field').toMatch(/page title/i);
  });

  test(`execution carries no ${retiredLibrary} library section`, () => {
    const library: string | undefined = sectionsOf(results.execution.stdout).find(
      (s) => s.startsWith('## Library: ') && s.split('\n')[0].toLowerCase().includes(retiredLibrary),
    );
    expect(library, `execution stdout has a ${retiredLibrary} library section`).toBeUndefined();
  });
});

interface InputDecl { key: string }
interface SkillFrontmatter { inputs: { required: InputDecl[]; optional: InputDecl[] } }

const skillFiles: string[] = fs.readdirSync(skillDir, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.join(entry.parentPath, entry.name));

// Backticks are dropped so a code-quoted key (`voc_data` NOT provided) still matches.
const filesContaining = (token: string): string[] =>
  skillFiles.filter((file) => fs.readFileSync(file, 'utf8').replaceAll('`', '').includes(token)).map((file) => path.relative(repoRoot, file));

const skillText: string = fs.readFileSync(skillMd, 'utf8');
const frontmatter = yaml.load(skillText.split(/^---$/m)[1]) as SkillFrontmatter;
const step2: string = skillText.split(/^### /m).find((s) => s.startsWith('Step 2:')) ?? '';

describe('write-draft-landing-copy customer words come from the research file', () => {
  test('voc_research_path is required and no_customer_words_approval is optional', () => {
    expect(frontmatter.inputs.required.map((i) => i.key)).toContain('voc_research_path');
    expect(frontmatter.inputs.optional.map((i) => i.key)).toContain('no_customer_words_approval');
  });

  for (const token of [
    'voc_data',
    'infer from context',
    'voc_data NOT provided',
    'based on inferred VOC data',
    'inferred VOC',
    'voc/testimonials.md',
  ]) {
    test(`no "${token}" in the skill folder`, () => {
      expect(filesContaining(token)).toEqual([]);
    });
  }

  test('Step 2 names NO_CUSTOMER_WORDS and the check script', () => {
    expect(step2).toContain('NO_CUSTOMER_WORDS');
    expect(step2).toContain('write-research-voc/scripts/check-voc-research.ts');
  });

  test('business data discovery lists the voc/research.md row', () => {
    expect(fs.readFileSync(discoveryMd, 'utf8')).toMatch(/\|\s*VOC research\s*\|\s*`<business_data_path>\/voc\/research\.md`\s*\|/);
  });
});
