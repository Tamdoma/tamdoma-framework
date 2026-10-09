/**
 * research-voc-context.test.ts
 *
 * Proves write-research-voc names source types, never a tool or connector, in
 * its SKILL.md body and subroutines, and that the real injector's context
 * loads the voc-mining library with its no-inferred-quotes rule intact.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';

const repoRoot: string = path.resolve(__dirname, '../../..');
const script: string = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
const skillName = 'write-research-voc';
const skillDir: string = path.join(repoRoot, '.claude/skills', skillName);
const vocMining: string = path.join(repoRoot, '.claude/skills/_shared/libraries/r0-intel-method/voc-mining.md');
const VOC_MINING_REL = '_shared/libraries/r0-intel-method/voc-mining.md';
const LOCAL_FACTS_HEADING = '## Library: libraries/local-facts.md';
// voc-mining.md's rule that inferred phrasing is a hypothesis, never a quote (plan D2).
const INFERRED_RULE =
  'Quote real language with a source tag; never paraphrase into marketing-speak. When direct sources are thin, label inferred phrasing as a hypothesis — never as a real quote.';
const TOOL_TOKENS: string[] = ['blepsis', 'claude-in-chrome', 'WebFetch', 'WebSearch', 'mcp__'];

const tmpDir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'research-voc-context-'));
afterAll(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

interface RunResult { code: number; stdout: string; stderr: string }

const buildContext = (route: string = 'default'): RunResult => {
  const handoff: string = path.join(tmpDir, `handoff-${route}.json`);
  fs.writeFileSync(handoff, JSON.stringify({ $schema: 'handoff-v1', mode: 'direct', route, inputs: {}, outputs: {} }));
  const proc = Bun.spawnSync(['bun', script, skillName, handoff, route], { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
};

const stripFrontmatter = (text: string): string => text.replace(/^---\n[\s\S]*?\n---\n/, '');

const bodyFiles: string[] = [
  path.join(skillDir, 'SKILL.md'),
  ...fs.readdirSync(path.join(skillDir, 'subroutines'), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name)),
];

const result: RunResult = buildContext();

describe('write-research-voc context', () => {
  test('SKILL.md body and subroutines name no tool or connector', () => {
    expect(bodyFiles.length).toBeGreaterThan(1);
    const hits: string[] = bodyFiles.flatMap((file) => {
      const body: string = stripFrontmatter(fs.readFileSync(file, 'utf8'));
      return TOOL_TOKENS.filter((token) => body.includes(token)).map((token) => `${path.relative(repoRoot, file)}: ${token}`);
    });
    expect(hits).toEqual([]);
  });

  test('the injector exits 0 and loads the voc-mining library', () => {
    expect(result.code, `inject-context exit ${result.code}: ${result.stderr}`).toBe(0);
    const libraryHeadings: string[] = result.stdout.split('\n').filter((line) => line.startsWith('## Library: '));
    expect(libraryHeadings.some((line) => line.endsWith(VOC_MINING_REL))).toBe(true);
  });

  test('the injector on route local exits 0 and loads the local-facts library', () => {
    const local: RunResult = buildContext('local');
    expect(local.code, `inject-context exit ${local.code}: ${local.stderr}`).toBe(0);
    expect(local.stdout.split('\n')).toContain(LOCAL_FACTS_HEADING);
    expect(result.stdout.split('\n')).not.toContain(LOCAL_FACTS_HEADING);
  });

  test('voc-mining keeps its inferred-phrasing rule and the context carries it', () => {
    expect(fs.readFileSync(vocMining, 'utf8').split('\n')).toContain(INFERRED_RULE);
    expect(result.stdout).toContain(INFERRED_RULE);
  });
});
