import { writeBatchParent } from '../../../workflow/scripts/lib/batch-parent';
import { expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const repo: string = resolve(import.meta.dir, '../../../..');
const recording: string = join(repo, '.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable');
interface Finding {
  unit_id: string;
  kind: string;
  path: string;
  items: string[];
  producer: string;
  judgment: string;
  cause: string;
  routes: string[];
  spec_path?: string;
}
interface Findings {
  blueprint: string;
  output_dir: string;
  gate_handoff_id: string;
  route: string;
  verdict: string;
  findings: Finding[];
}
const recorded: Findings = JSON.parse(readFileSync(join(recording, 'output/_variant-review/findings.json'), 'utf8')) as Findings;
const operator: Finding = {
  unit_id: 'site-review:missing-heading', kind: 'rendered_review', path: '/404.html',
  items: ['missing-heading: status-page on /404.html'],
  producer: 'operator', judgment: 'status-page', cause: 'missing-heading', routes: ['/404.html'],
};

for (const mixed of [false, true]) {
  test(`operator dispositions survive ${mixed ? 'mixed fail' : 'operator-only pass'} without batch staging`, (): void => {
    const root: string = mkdtempSync(join(tmpdir(), 'site-review-disposition-'));
    try {
      execFileSync('git', ['init', '-q'], { cwd: root });
      symlinkSync(join(repo, '.claude'), join(root, '.claude'));
      symlinkSync(join(repo, 'node_modules'), join(root, 'node_modules'));
      cpSync(join(recording, 'inputs'), join(root, '.temp/proof-34b/site-review'), { recursive: true });
      mkdirSync(join(root, 'run'));
      writeFileSync(join(root, 'objective.txt'), 'Repair rendered-review findings.\n');
      writeFileSync(join(root, 'run/gate.log.md'), '---\nskill: test-verify\nresult: DONE\ncoverage: complete\n---\n\n# Review\n\nCoverage: complete\n');
      writeFileSync(join(root, 'gate.json'), JSON.stringify({ id: recorded.gate_handoff_id, outputs: { log_path: 'run/gate.log.md', run_dir: 'run' } }));
      const batch: Finding = {
        unit_id: 'index', kind: 'rendered_review', path: 'src/pages/index.astro',
        items: ['hero-colors: colors on /'],
        producer: 'dev-assemble-batch', judgment: 'colors', cause: 'hero-colors', routes: ['/'],
      };
      const findings: Finding[] = mixed ? [batch, operator] : [operator];
      writeFileSync(join(root, 'run/findings.json'), JSON.stringify({ ...recorded, verdict: mixed ? 'fail' : 'pass', findings }));
      const env: NodeJS.ProcessEnv = { ...process.env, CLAUDE_PROJECT_DIR: root };
      const emit = spawnSync('bun', [join(repo, '.claude/skills/_shared/scripts/gate-repairs.ts'), 'emit', 'run/findings.json', 'run/repairs.json'], { cwd: root, env, encoding: 'utf8' });
      expect(emit.status, emit.stderr).toBe(0);
      const envelope: { repairs: Finding[]; operator_dispositions: Finding[] } = JSON.parse(readFileSync(join(root, 'run/repairs.json'), 'utf8')) as { repairs: Finding[]; operator_dispositions: Finding[] };
      expect(envelope.repairs).toEqual(mixed ? [batch] : []);
      expect(envelope.operator_dispositions).toEqual([operator]);
      const repair = spawnSync('bun', [join(repo, '.claude/skills/_shared/scripts/batch-lane.ts'), 'repair', 'run/repairs.json', 'handoffs', 'disposition', '1', 'objective.txt', '.spec/testing/logs/repair', writeBatchParent(root, recorded.blueprint, 'development-render-verify'), 'dev-assemble-batch', 'gate.json'], { cwd: root, env, encoding: 'utf8' });
      expect(repair.status, repair.stderr).toBe(0);
      expect(repair.stdout).toContain('OPERATOR_DISPOSITION:site-review:missing-heading:status-page');
      const handoffs: string[] = readdirSync(join(root, 'handoffs')).filter((file: string): boolean => file.endsWith('.json'));
      expect(handoffs.length).toBe(mixed ? 1 : 0);
      for (const file of handoffs) {
        const handoff: { work: { items: Finding[] } } = JSON.parse(readFileSync(join(root, 'handoffs', file), 'utf8')) as { work: { items: Finding[] } };
        expect(handoff.work.items.map((item: Finding): string => item.producer)).toEqual(['dev-assemble-batch']);
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
