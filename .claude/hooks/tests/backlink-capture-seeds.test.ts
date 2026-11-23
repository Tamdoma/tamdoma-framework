import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { seedTechPack } from './fixtures/backlink-audit-spine/scripts/capture-audit';
import type { ReplayConsumer } from '../../workflow/scripts/lib/satellite-replay-consumer';

const scratch: string = fs.mkdtempSync(path.join(os.tmpdir(), 'backlink-capture-seeds-'));
afterAll((): void => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

// The consumer no longer carries .claude/hooks/tests/fixtures, so the capture
// seed runs the driver-side script: a scratch consumer holding no .claude
// tree at all must still get its technical pack materialized under .spec.
test('seedTechPack materializes the slice pack inside a consumer without its fixture tree', (): void => {
  const consumerRoot: string = path.join(scratch, 'consumer');
  fs.mkdirSync(consumerRoot, { recursive: true });
  const trap: string = path.join(consumerRoot, 'trap.ts');
  fs.writeFileSync(trap, 'export {};\n');
  const consumer = {
    root: consumerRoot,
    revision: 'test',
    env: { ...process.env } as Record<string, string>,
    trap_log_path: path.join(consumerRoot, 'trap.log'),
    trap_preload_flag: '--preload=' + trap,
    tracked_bytes: [],
  } as ReplayConsumer;
  const seed = seedTechPack(consumer);
  expect(seed.pack_root).toBe('.spec/shared/deliverables/seo/technical-seo-audit/fixture-heating.test');
  expect(seed.findings_sha256).toMatch(/^[0-9a-f]{64}$/);
  const findings = path.join(consumerRoot, seed.pack_root, 'findings.json');
  expect(fs.existsSync(findings)).toBe(true);
  const parsed = JSON.parse(fs.readFileSync(findings, 'utf8')) as { findings?: unknown; page_inventory?: unknown };
  expect(Array.isArray(parsed.findings)).toBe(true);
  expect(parsed.page_inventory !== undefined).toBe(true);
});
