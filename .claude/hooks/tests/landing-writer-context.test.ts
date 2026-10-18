/**
 * landing-writer-context.test.ts
 *
 * Proves the real injector's context for write-draft-landing-copy carries the
 * hero subroutine with a Page Title field and no retired library section, that
 * SKILL.md declares the voc inputs, and that the discovery guide lists the
 * voc/research.md row.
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

const routes = ['prep', 'execution', 'wireframe', 'default', 'apply-change'] as const;
type Route = (typeof routes)[number];

// The retired library filename is joined from parts so cleanup greps stay clean.
const retiredLibrary: string = ['joanna', 'wiebe', 'methodology'].join('-');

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
  wireframe: buildContext('wireframe'),
  default: buildContext('default'),
  'apply-change': buildContext('apply-change'),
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
  }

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

  test('wireframe carries the wireframe-spec subroutine', () => {
    const spec: string | undefined = sectionsOf(results.wireframe.stdout).find((s) =>
      s.startsWith('## Subroutine: prep/wireframe-spec'),
    );
    expect(spec, 'wireframe stdout has no prep/wireframe-spec subroutine').toBeDefined();
  });
});

interface InputDecl { key: string }
interface SkillFrontmatter { inputs: { required: InputDecl[]; optional: InputDecl[] } }

const skillText: string = fs.readFileSync(skillMd, 'utf8');
const frontmatter = yaml.load(skillText.split(/^---$/m)[1]) as SkillFrontmatter;
const step2: string = skillText.split(/^### /m).find((s) => s.startsWith('Step 2:')) ?? '';

describe('write-draft-landing-copy customer words come from the research file', () => {
  test('voc_research_path is required and no_customer_words_approval is optional', () => {
    expect(frontmatter.inputs.required.map((i) => i.key)).toContain('voc_research_path');
    expect(frontmatter.inputs.optional.map((i) => i.key)).toContain('no_customer_words_approval');
  });

  test('Step 2 names NO_CUSTOMER_WORDS and the check script', () => {
    expect(step2).toContain('NO_CUSTOMER_WORDS');
    expect(step2).toContain('write-research-voc/scripts/check-voc-research.ts');
  });

  test('business data discovery lists the voc/research.md row', () => {
    expect(fs.readFileSync(discoveryMd, 'utf8')).toMatch(/\|\s*VOC research\s*\|\s*`<business_data_path>\/voc\/research\.md`\s*\|/);
  });
});
