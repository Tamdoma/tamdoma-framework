import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { describe, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');

interface PackageManifest {
  scripts: Record<string, string>;
}

function hasMember(value: string, name: string): boolean {
  return value.split(/\s*&&\s*|\s+/).includes(name);
}

describe('hooks-verify-chain', () => {

  test('bun run --sequential --no-exit-on-error names every failing script and exits non-zero', () => {
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'hooks-verify-chain-'));
    try {
      const manifest: PackageManifest = {
        scripts: {
          'fail-alpha': 'bun -e "process.exit(1)"',
          'fail-beta': 'bun -e "process.exit(1)"'
        }
      };
      fs.writeFileSync(path.join(scratch, 'package.json'), `${JSON.stringify(manifest)}\n`, 'utf8');
      const result = spawnSync('bun', ['run', '--sequential', '--no-exit-on-error', 'fail-alpha', 'fail-beta'], {
        cwd: scratch,
        env: { ...process.env },
        encoding: 'utf8'
      });
      const output = `${result.stdout}${result.stderr}`;
      expect(result.status === 0, `two failing scripts must exit non-zero:\n${output}`).toBe(false);
      expect(output.includes('fail-alpha'), `output must name fail-alpha:\n${output}`).toBe(true);
      expect(output.includes('fail-beta'), `output must name fail-beta:\n${output}`).toBe(true);
    } finally {
      fs.rmSync(scratch, { recursive: true, force: true });
    }
  });

  test('hooks:verify:core uses the sequential runner over every required member', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(sourceRoot, 'package.json'), 'utf8')) as PackageManifest;
    const value = manifest.scripts['hooks:verify:core'];
    expect(value.startsWith('bun run --sequential --no-exit-on-error '), 'hooks:verify:core must run members sequentially without early exit').toBe(true);
    expect(value.includes('&&'), 'hooks:verify:core must not chain members with &&').toBe(false);
    for (const member of [
      'hooks:typecheck',
      'hooks:typecheck:state-fixtures',
      'hooks:selftest',
      'hooks:parity',
      'hooks:verify-libraries',
      'hooks:verify-mojibake',
      'test:image-prop-wiring'
    ]) {
      expect(hasMember(value, member), `hooks:verify:core must include ${member}`).toBe(true);
    }
  });

  test('test-satellite-network-paths reports every scenario failure and exits non-zero', () => {
    const seed = fs.mkdtempSync(path.join(os.tmpdir(), 'satellite-paths-seed-'));
    try {
      fs.mkdirSync(path.join(seed, 'bogus-gather-site-root'), { recursive: true });
      fs.mkdirSync(path.join(seed, 'bogus-drip-site-root'), { recursive: true });
      const result = spawnSync(process.execPath, [
        path.join(sourceRoot, '.claude/hooks/tests/test-satellite-network-paths.ts'),
        '--root',
        seed
      ], { cwd: sourceRoot, env: { ...process.env }, encoding: 'utf8' });
      const output = `${result.stdout}${result.stderr}`;
      expect(result.status === 0, `two seeded broken scenario dirs must exit non-zero:\n${output}`).toBe(false);
      expect(output.includes('FAIL gather-derived-root'), `output must name gather-derived-root:\n${output}`).toBe(true);
      expect(output.includes('FAIL drip-derived-root'), `output must name drip-derived-root:\n${output}`).toBe(true);
    } finally {
      fs.rmSync(seed, { recursive: true, force: true });
    }
  });

});
