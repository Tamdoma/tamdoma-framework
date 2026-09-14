import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterEach, describe, expect, test } from 'bun:test';

const tempDirs: string[] = [];

afterEach(() => {
  for (const tempDir of tempDirs.splice(0)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

function makeTempRepo(runnerSource: string): string {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-slug-escape-'));
  tempDirs.push(repoRoot);
  fs.mkdirSync(path.join(repoRoot, 'integrations', 'docs'), { recursive: true });
  fs.writeFileSync(path.join(repoRoot, 'integrations', 'docs', 'README.md'), '# docs\n');
  fs.writeFileSync(path.join(repoRoot, 'integrations', 'docs', 'app-api-contract.md'), '# app api\n');
  fs.writeFileSync(path.join(repoRoot, 'integrations', 'docs', 'integration-contract.md'), '# contract\n');
  fs.writeFileSync(path.join(repoRoot, 'integrations', 'docs', 'add-integration.md'), '# add\n');
  fs.writeFileSync(path.join(repoRoot, 'integrations', '_runner.ts'), runnerSource);

  const integrationRoot = path.join(repoRoot, 'integrations', 'a.b');
  fs.mkdirSync(integrationRoot, { recursive: true });
  fs.writeFileSync(path.join(integrationRoot, 'config.yaml'), 'integration: a.b\nstatus: active\n');
  fs.writeFileSync(path.join(integrationRoot, 'README.md'), '# A.B\n');
  fs.writeFileSync(path.join(integrationRoot, 'secret-env.md'), '# Secrets\n');
  return repoRoot;
}

function runVerify(repoRoot: string) {
  return spawnSync('bun', [path.resolve(import.meta.dir, '..', 'verify.ts')], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
}

describe('slug escape', () => {
  test('index import allowed', () => {
    const repoRoot = makeTempRepo('import { x } from "integrations/a.b/index";\n');
    const result = runVerify(repoRoot);
    expect(result.status).toBe(0);
  });

  test('lookalike not matched', () => {
    const repoRoot = makeTempRepo('import { x } from "integrations/axb/internal";\n');
    const result = runVerify(repoRoot);
    expect(result.status).toBe(0);
  });

  test('internal rejected', () => {
    const repoRoot = makeTempRepo('import { x } from "integrations/a.b/internal";\n');
    const result = runVerify(repoRoot);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('integrations/a.b/internal');
  });
});
