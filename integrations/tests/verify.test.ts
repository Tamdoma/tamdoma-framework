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

function writeDoc(repoRoot: string, relativePath: string, content: string): void {
  const target = path.join(repoRoot, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

function makeTempRepo(): string {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-verify-collect-'));
  tempDirs.push(repoRoot);
  writeDoc(repoRoot, 'integrations/docs/README.md', '# docs\n');
  writeDoc(repoRoot, 'integrations/docs/app-api-contract.md', '# app api\n');
  writeDoc(repoRoot, 'integrations/docs/integration-contract.md', '# contract\n');
  writeDoc(repoRoot, 'integrations/docs/add-integration.md', '# add\n');
  writeDoc(repoRoot, 'integrations/_runner.ts', 'import { cmd } from "integrations/bad-boundary/deep";\n');

  fs.mkdirSync(path.join(repoRoot, 'integrations', 'bad-command'), { recursive: true });
  writeDoc(repoRoot, 'integrations/bad-command/config.yaml', 'integration: bad-command\nstatus: active\ncommands: [doctor, pull]\n');
  writeDoc(repoRoot, 'integrations/bad-command/README.md', '# bad-command\n');
  writeDoc(repoRoot, 'integrations/bad-command/index.ts', 'export default { integration: "bad-command", commands: { doctor: async () => ({}), pull: async () => ({}) }, writeCommands: [] };\n');
  writeDoc(repoRoot, 'integrations/bad-command/commands/doctor.ts', 'export {}\n');
  // commands/pull.ts intentionally absent: ensureExists must fail for this case.

  fs.mkdirSync(path.join(repoRoot, 'integrations', 'bad-boundary'), { recursive: true });
  writeDoc(repoRoot, 'integrations/bad-boundary/config.yaml', 'integration: bad-boundary\nstatus: active\n');
  writeDoc(repoRoot, 'integrations/bad-boundary/README.md', '# bad-boundary\n');
  writeDoc(repoRoot, 'integrations/bad-boundary/secret-env.md', '# secrets\n');
  return repoRoot;
}

function runVerify(repoRoot: string) {
  return spawnSync('bun', [path.resolve(import.meta.dir, '..', 'verify.ts')], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
}

describe('integrations verify collect-all', () => {
  test('two independently failing cases are both named and the run exits non-zero', () => {
    const repoRoot = makeTempRepo();
    const result = runVerify(repoRoot);
    const output = result.stdout + result.stderr;
    expect(result.status).not.toBe(0);
    expect(output).toContain('integrations/bad-command/commands/pull.ts');
    expect(output).toContain('bad-boundary');
    expect(output).toContain('integrations/bad-boundary/deep');
  });
});
