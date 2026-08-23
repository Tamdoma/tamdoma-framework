#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

// A self-test may not invoke the gate of the repository it is running in, at any granularity. A
// stamped throwaway consumer's own gate is the consumer-parity fixture's whole purpose, so the
// caller-owned `gateExemptFiles` mechanism expresses that one exception.
const QUALITY_INVOCATION_PATTERN = /run\s+(?:quality|test:self)/;
export const QUALITY_GATE_INVOCATION_PATTERN = /quality\.ts[\s\S]*?(?:'gate'|"gate")/;

const SPAWN_PATTERN = /spawnSync|execSync|execFileSync|Bun\.spawn/;

const NEARBY_LINES = 3;

// Pure over the file list the caller resolved, so the audit reaches no scope resolution of its own
// and the gate runner stays the only module that knows what its analyzed scopes are.
export function selfTestRecursionViolations(request: {
  repoRoot: string;
  files: readonly string[];
  gateExemptFiles: readonly string[];
}): readonly string[] {
  return request.files.flatMap((file) => {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    const gateExempt = request.gateExemptFiles.some(
      (gateExemptFile) => path.resolve(gateExemptFile) === path.resolve(file)
    );
    return lines.flatMap((line, index) =>
      SPAWN_PATTERN.test(line) &&
      (() => {
        const nearby = lines.slice(Math.max(0, index - NEARBY_LINES), index + NEARBY_LINES + 1).join('\n');
        return QUALITY_INVOCATION_PATTERN.test(nearby) || (!gateExempt && QUALITY_GATE_INVOCATION_PATTERN.test(nearby));
      })()
        ? [`${path.relative(request.repoRoot, file).replace(/\\/g, '/')}:${index + 1}`]
        : []
    );
  });
}

export function assertNoSelfTestRecursion(request: {
  repoRoot: string;
  files: readonly string[];
  gateExemptFiles: readonly string[];
}): void {
  const violations = selfTestRecursionViolations(request);
  if (violations.length !== 0)
    throw new Error(`quality self-test: a self-test may not invoke the gate; observed ${violations.join(', ')}`);
}

export function runRecursionAuditFixtureSelfTest(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-recursion-fixture-'));
  try {
    const gateFile = path.join(root, 'gate.ts');
    const wrappedGateFile = path.join(root, 'wrapped-gate.ts');
    const qualityFile = path.join(root, 'quality.ts');
    const typecheckFile = path.join(root, 'typecheck.ts');
    fs.writeFileSync(gateFile, "spawnSync('bun', ['quality.ts', 'gate']);\n");
    fs.writeFileSync(wrappedGateFile, "Bun.spawn([\n  process.execPath,\n  'quality.ts',\n  'gate'\n]);\n");
    fs.writeFileSync(qualityFile, "spawnSync('bun run quality');\n");
    fs.writeFileSync(typecheckFile, "spawnSync('bun', ['quality.ts', 'typecheck']);\n");
    const files = [gateFile, wrappedGateFile, qualityFile, typecheckFile];
    const violations = selfTestRecursionViolations({ repoRoot: root, files, gateExemptFiles: [] });
    if (
      !violations.includes('gate.ts:1') ||
      !violations.includes('wrapped-gate.ts:1') ||
      !violations.includes('quality.ts:1') ||
      violations.includes('typecheck.ts:1')
    ) {
      throw new Error(`quality self-test: recursion fixture mismatch: ${violations.join(', ')}`);
    }
    const exemptViolations = selfTestRecursionViolations({
      repoRoot: root,
      files,
      gateExemptFiles: [gateFile]
    });
    if (exemptViolations.includes('gate.ts:1')) {
      throw new Error(`quality self-test: recursion fixture exemption failed: ${exemptViolations.join(', ')}`);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
