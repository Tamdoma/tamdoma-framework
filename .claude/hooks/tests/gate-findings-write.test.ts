import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { gateRunDir } from '../../skills/_shared/scripts/gate-repairs';
import { classifySpecBashMutation } from '../validation/classify-spec-bash-mutation';

const repository: string = resolve(import.meta.dir, '../../..');
const adapter: string = join(repository, '.claude/skills/_shared/scripts/gate-repairs.ts');

test('guarded gate logs accept findings through the trusted adapter for fail/pass and leave halt untouched', () => {
  const temporary: string = mkdtempSync(join(tmpdir(), 'gate-findings-write-'));
  const handoff: { id: string; outputs: { log_path: string } } = {
    id: 'gate-findings-write',
    outputs: { log_path: '/.spec/workspaces/website/logs/testing/test-verify/2026-10-07-gate-findings.md' },
  };
  const handoffPath: string = join(temporary, 'handoff.json');
  const runDirectory: string = gateRunDir(handoff);
  const findingsPath: string = join(runDirectory, 'findings.json');
  writeFileSync(handoffPath, JSON.stringify(handoff));
  const command: string = `bun .claude/skills/_shared/scripts/gate-repairs.ts write-findings '${handoffPath}'`;
  expect(classifySpecBashMutation(command, 'website', repository).allowed).toBe(true);
  expect(classifySpecBashMutation(
    'cat > /.spec/workspaces/website/logs/testing/test-verify/gate-findings-write/findings.json <<\'EOF\'\n{}\nEOF',
    'website', repository,
  ).allowed).toBe(false);
  try {
    for (const verdict of ['fail', 'pass', 'halt'] as const) {
      const document: {
        route: string; phase: string; scope: string; artifact_revision: string;
        blueprint: string; output_dir: string; gate_handoff_id: string;
        verdict: 'fail' | 'pass' | 'halt';
        findings: { unit_id: string; kind: string; path: string; items: string[] }[];
      } = {
        route: 'content-writing-verify', phase: 'content-writing-verify', scope: 'fixture',
        artifact_revision: 'r1', blueprint: 'bp', output_dir: '/.temp/out',
        gate_handoff_id: handoff.id, verdict,
        findings: verdict === 'fail'
          ? [{ unit_id: 'page-1', kind: 'missing_sections', path: 'page-1.md', items: ['faq'] }]
          : [],
      };
      const previous: string | null = verdict === 'halt' ? readFileSync(findingsPath, 'utf8') : null;
      const written: ReturnType<typeof spawnSync> = spawnSync('bun', [adapter, 'write-findings', handoffPath], {
        cwd: repository, input: JSON.stringify(document), encoding: 'utf8',
      });
      expect(written.status, written.stderr?.toString()).toBe(0);
      if (verdict === 'halt') {
        expect(readFileSync(findingsPath, 'utf8')).toBe(previous);
      } else {
        expect(JSON.parse(readFileSync(findingsPath, 'utf8'))).toEqual(document);
      }
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
    rmSync(runDirectory, { recursive: true, force: true });
  }
});
