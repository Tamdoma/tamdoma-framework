import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterAll, expect, test } from 'bun:test';
import { buildContext, buildSlotRender, type BuildResult } from '../../skills/_shared/scripts/context-build';
import { PAGE_COUNT, PAGE_SIZE, fingerprintLine, pageBody } from '../../skills/_shared/scripts/context-pages';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const script: string = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
const fixtureRoot: string = fs.mkdtempSync(path.join(os.tmpdir(), 'context-page-cli-'));
const spec: string = path.join(fixtureRoot, 'spec.md');
fs.writeFileSync(spec, '# spec\n');

for (const skill of ['dev-build-astro', 'write-batch']) {
  test('ten CLI pages join the real ' + skill + ' delivery build', () => {
    const handoffPath: string = path.join(fixtureRoot, skill + '.json');
    fs.writeFileSync(handoffPath, JSON.stringify({
      $schema: 'handoff-v1', id: 'cli-pages', skill, mode: 'direct',
      objective: 'Build the requested page', inputs: {}, outputs: { log_path: '/.spec/cli/log.md' },
      ...(skill === 'write-batch' ? { work: { items: [{ unit_id: 'u1', unit_type: 'buying-guide', spec_path: spec, source_paths: [] }] } } : { route: 'default' }),
    }, null, 2));
    const build: BuildResult = skill === 'write-batch'
      ? buildSlotRender('meta-batch-slot-1', handoffPath)
      : buildContext({ skillName: skill, handoffPath });
    if (build.status === 'fail') throw new Error(build.reason);
    const args: string[] = skill === 'write-batch'
      ? ['--render', 'meta-batch-slot-1', handoffPath]
      : [skill, handoffPath];
    const hash: string = createHash('sha256').update(build.text, 'utf8').digest('hex');
    const bodies: string[] = [];
    for (let n: number = 1; n <= PAGE_COUNT; n++) {
      const result = Bun.spawnSync(['bun', script, ...args, '--page', String(n)], {
        cwd: repoRoot, stdout: 'pipe', stderr: 'pipe',
      });
      expect(result.exitCode, result.stderr.toString()).toBe(0);
      const page: string = result.stdout.toString();
      expect(page.length).toBeLessThanOrEqual(PAGE_SIZE);
      expect(page.slice(page.lastIndexOf('\n') + 1)).toBe(fingerprintLine(n, build.text.length, hash));
      const body: string = pageBody(page);
      bodies.push(body);
      if (bodies.join('').length < build.text.length && body.length > 0) expect(body.endsWith('\n')).toBe(true);
    }
    expect(bodies.filter((body: string) => body.length > 0).length).toBeGreaterThan(1);
    expect(bodies.join('')).toBe(build.text);
  });
}

afterAll(() => {
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
});
