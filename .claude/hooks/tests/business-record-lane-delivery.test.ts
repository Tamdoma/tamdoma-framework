import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { expect, test } from 'bun:test';
import { classifyDelivery } from '../infrastructure/context-delivery';

test('the business record skill delivers its real injected context to the fork', (): void => {
  const root: string = path.resolve(__dirname, '../../..');
  const temporaryRoot: string = fs.mkdtempSync(path.join(os.tmpdir(), 'business-record-delivery-'));
  try {
    const handoffPath: string = path.join(temporaryRoot, 'handoff.json');
    fs.writeFileSync(handoffPath, JSON.stringify({
      $schema: 'handoff-v1',
      id: 'business-record-delivery',
      mode: 'direct',
      skill: 'admin-add-business-records',
      objective: 'Create the missing team record from operator facts',
      inputs: { records: [{ path: '/.spec/shared/business/team/overview.md', facts: [{ fact: 'Two founders', source: 'operator' }] }] },
      outputs: { log_path: '/.spec/administration/logs/admin-add-business-records/2026-11-12-delivery.md', business_paths: ['/.spec/shared/business/team/overview.md'] },
      user_confirmation: { proceed: true }
    }));
    const source: string = fs.readFileSync(path.join(root, '.claude/skills/admin-add-business-records/SKILL.md'), 'utf8');
    const prompt: string = source.replace(/^!`(.+)`$/gm, (_line: string, command: string): string => {
      const result: SpawnSyncReturns<string> = spawnSync('sh', ['-c', command], {
        cwd: root,
        env: { ...process.env, ARGUMENTS: handoffPath },
        encoding: 'utf8',
        timeout: 10000
      });
      expect(result.status, result.stderr).toBe(0);
      return result.stdout;
    });
    expect(classifyDelivery(prompt)).toEqual({ status: 'ok' });
    expect(prompt).toContain('Two founders');
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});
