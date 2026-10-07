import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const checker: string = fileURLToPath(new URL('../scripts/check-refine-freshness.ts', import.meta.url));
const variantsRel: string = '.spec/workspaces/website/deliverables/design/mockups/site';
const artifact: string = 'imported/custom/variant-01-site.html';
const html: string = '<!doctype html><html><head><link rel="stylesheet" href="style.css"></head><body>reviewed</body></html>';
const css: string = 'body { background: url(image.svg); }';
const image: string = '<svg xmlns="http://www.w3.org/2000/svg"></svg>';

function withFixture(run: (root: string, variants: string) => void): void {
  const root: string = mkdtempSync(join(tmpdir(), 'refine-path-test-'));
  const variants: string = join(root, variantsRel);
  try {
    mkdirSync(join(variants, 'imported/custom'), { recursive: true });
    mkdirSync(join(variants, '_variant-review'), { recursive: true });
    const files: Array<{ path: string; sha256: string }> = [
      [artifact, html], ['imported/custom/style.css', css], ['imported/custom/image.svg', image],
    ].map(([path, bytes]: string[]): { path: string; sha256: string } => {
      writeFileSync(join(variants, path), bytes);
      return { path, sha256: createHash('sha256').update(bytes).digest('hex') };
    });
    writeFileSync(join(variants, '_variant-review/summary.json'), JSON.stringify({ accepted: true, variants: [{ files }] }));
    run(root, variants);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function invoke(root: string, variant: string, variants?: string): SpawnSyncReturns<string> {
  const args: string[] = [checker, '--variant', variant, ...(variants === undefined ? [] : ['--variants-dir', variants])];
  return spawnSync(process.execPath, args, {
    encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: join(root, '.spec') },
  });
}

test('fresh canonical, repo-relative, absolute and variants-relative paths admit nested imported artifacts', (): void => {
  withFixture((root: string, variants: string): void => {
    const paths: string[] = ['/' + variantsRel + '/' + artifact, variantsRel + '/' + artifact, join(variants, artifact)];
    for (const variant of paths) {
      for (const directory of [undefined, '/'+ variantsRel]) {
        const result: SpawnSyncReturns<string> = invoke(root, variant, directory);
        expect({ status: result.status, stderr: result.stderr }).toEqual({ status: 0, stderr: '' });
      }
    }
    expect(invoke(root, artifact, variants).status).toBe(0);
  });
});

test('canonical path still refuses changed transitive assets', (): void => {
  withFixture((root: string, variants: string): void => {
    writeFileSync(join(variants, 'imported/custom/image.svg'), '<svg>changed</svg>');
    const result: SpawnSyncReturns<string> = invoke(root, '/' + variantsRel + '/' + artifact, '/' + variantsRel);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('REVIEW_EVIDENCE_STALE');
  });
});

test('filesystem path outside variants root produces the admission refusal', (): void => {
  withFixture((root: string, variants: string): void => {
    const result: SpawnSyncReturns<string> = invoke(root, join(root, 'outside.html'), variants);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('MISSING_INPUT');
  });
});
