import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterEach, describe, expect, test } from 'bun:test';
import { loadIntegrationConfig } from '../_internal/config';
import { loadRegistry } from '../_internal/registry';
import { runIntegrationCli } from '../_runner';

const tempDirs: string[] = [];

afterEach(() => {
  for (const tempDir of tempDirs.splice(0)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

function makeTempRepo(): string {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-hyperframes-'));
  tempDirs.push(repoRoot);
  fs.mkdirSync(path.join(repoRoot, 'integrations', 'docs'), { recursive: true });
  fs.writeFileSync(path.join(repoRoot, 'integrations', 'docs', 'README.md'), '# docs\n');
  fs.writeFileSync(path.join(repoRoot, 'integrations', 'docs', 'app-api-contract.md'), '# app api\n');
  fs.writeFileSync(path.join(repoRoot, 'integrations', 'docs', 'http-runner.md'), '# http\n');
  fs.writeFileSync(path.join(repoRoot, 'integrations', 'docs', 'cli-shellout.md'), '# cli\n');
  fs.writeFileSync(path.join(repoRoot, 'integrations', 'docs', 'add-integration.md'), '# add\n');
  fs.writeFileSync(path.join(repoRoot, 'integrations', '_runner.ts'), 'export const runnerFixture = true;\n');

  const integrationRoot = path.join(repoRoot, 'integrations', 'hyperframes');
  fs.mkdirSync(integrationRoot, { recursive: true });
  fs.writeFileSync(
    path.join(integrationRoot, 'config.yaml'),
    `integration: hyperframes
kind: cli-shellout
status: active

cli:
  package: hyperframes
  binary: hyperframes
  pinned_version: "0.7.17"
  setup_doc: SETUP.md
`
  );
  fs.writeFileSync(path.join(integrationRoot, 'README.md'), '# Hyperframes\n');
  fs.writeFileSync(path.join(integrationRoot, 'SETUP.md'), '# Setup\n');
  fs.writeFileSync(path.join(integrationRoot, 'secret-env.md'), '# Secrets\n');
  return repoRoot;
}

describe('hyperframes cli-shellout integration', () => {
  test('validates config and registers without an index module', async () => {
    const repoRoot = makeTempRepo();
    const config = loadIntegrationConfig(repoRoot, 'hyperframes');
    expect(config).toMatchObject({
      integration: 'hyperframes',
      kind: 'cli-shellout',
      cli: {
        package: 'hyperframes',
        binary: 'hyperframes',
        pinned_version: '0.7.17',
        setup_doc: 'SETUP.md'
      }
    });

    const registry = await loadRegistry(repoRoot);
    expect(registry.hyperframes).toMatchObject({
      integration: 'hyperframes',
      commands: {},
      writeCommands: []
    });

    const verifyResult = spawnSync('bun', [path.resolve(import.meta.dir, '..', 'verify.ts')], {
      cwd: repoRoot,
      encoding: 'utf8'
    });
    expect(verifyResult.stderr).toBe('');
    expect(verifyResult.status).toBe(0);
  });

  test('runner rejects cli-shellout integrations before command lookup', async () => {
    const repoRoot = makeTempRepo();
    await expect(runIntegrationCli(['hyperframes', 'doctor'], { cwd: repoRoot })).rejects.toThrow(
      'Integration "hyperframes" does not expose runner commands'
    );
  });
});
