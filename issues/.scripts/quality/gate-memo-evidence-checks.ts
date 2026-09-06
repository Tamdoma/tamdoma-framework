import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { evidenceDirOf, runEvidenceDigestStep } from './evidence-digest.ts';
import {
  assertMemo,
  createMemoFixture,
  gateCheckInputs,
  gateCheckInputsApply,
  gateMemoStorePath,
  memoFixtureGit,
  withGateMemo
} from './gate-memo.ts';
import { createCommand, createCommandBudget } from './quality-command.ts';

// Every certificate that can stand in for the whole gate (round-2 F11): the gate's own, the
// maintainer chain's outer and diff certificates, and the intermediate maintainer quality stage.
const GATE_STANDING_CHECKS = ['gate', 'maintainer', 'maintainer:quality', 'maintainer-diff'] as const;
const DIGEST_LABEL = 'issues/open/leaf-x/evidence/trace.digest.md';
const ARTIFACT_BYTES = 'trace bytes\n';

function writeArtifact(repoRoot: string, bytes: string): string {
  const artifact = path.join(evidenceDirOf(repoRoot), 'flows', 'trace.bin');
  fs.mkdirSync(path.dirname(artifact), { recursive: true });
  fs.writeFileSync(artifact, bytes);
  return artifact;
}

function commitLeafEvidence(root: string): void {
  memoFixtureGit(root, ['checkout', '-q', '-b', 'worktree-leaf-x']);
  writeArtifact(root, ARTIFACT_BYTES);
  const sha256 = crypto.createHash('sha256').update(ARTIFACT_BYTES).digest('hex');
  const digestFile = path.join(root, 'issues', 'open', 'leaf-x', 'evidence', 'trace.digest.md');
  fs.mkdirSync(path.dirname(digestFile), { recursive: true });
  fs.writeFileSync(digestFile, `path: flows/trace.bin\nbytes: ${ARTIFACT_BYTES.length}\nsha256: ${sha256}\n`);
  fs.writeFileSync(path.join(root, '.gitignore'), '.evidence/\n');
  memoFixtureGit(root, ['add', '.gitignore', 'issues/open']);
  memoFixtureGit(root, ['commit', '-m', 'evidence digest']);
}

// One certified run per standing check, counting how many ran live rather than adopted.
async function certifyAll(repoRoot: string): Promise<number> {
  let runs = 0;
  for (const check of GATE_STANDING_CHECKS) {
    await withGateMemo({
      repoRoot,
      check,
      scopes: ['scope'],
      anchored: false,
      run: () => {
        runs += 1;
        return Promise.resolve();
      }
    });
  }
  return runs;
}

// The real evidence step under the outer maintainer certificate, returning the red it raised.
async function liveEvidenceRed(repoRoot: string): Promise<string> {
  const lines: string[] = [];
  try {
    await withGateMemo({
      repoRoot,
      check: 'maintainer',
      scopes: ['scope'],
      anchored: false,
      run: () =>
        runEvidenceDigestStep({
          repoRoot,
          runCommand: createCommand(createCommandBudget(1)),
          report: (_step, line) => {
            lines.push(line);
          }
        })
    });
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return `${error.message} / ${lines.join('|')}`;
  }
  throw new Error(`quality gate memo self-test: the evidence step passed without its artifact: ${lines.join('|')}`);
}

// A certificate recorded on the leaf with the (ignored) bulk artifact present is adopted from a
// second checkout of the same leaf only while that checkout holds matching evidence: once the
// artifact leaves, every standing certificate runs live and the live evidence step reds naming
// the digest (round-2 F11, F12).
async function runSecondCheckoutSelfTest(root: string): Promise<void> {
  memoFixtureGit(root, ['add', path.relative(root, gateMemoStorePath(root))]);
  memoFixtureGit(root, ['commit', '-m', 'gate certificates']);
  memoFixtureGit(root, ['checkout', '-q', 'work']);
  const worktree = `${root}-evidence-wt`;
  memoFixtureGit(root, ['worktree', 'add', worktree, 'worktree-leaf-x']);
  try {
    const artifact = writeArtifact(worktree, ARTIFACT_BYTES);
    assertMemo(
      (await certifyAll(worktree)) === 0,
      'a second checkout of the same leaf holding matching bulk evidence adopts every standing certificate'
    );
    fs.rmSync(artifact);
    const red = await liveEvidenceRed(worktree);
    assertMemo(
      red.includes(`evidence-digest-red ${DIGEST_LABEL} field=file`) && red.includes('measured=missing'),
      `the live evidence step reds naming the digest whose artifact is missing: ${red}`
    );
    assertMemo(
      (await certifyAll(worktree)) === GATE_STANDING_CHECKS.length,
      'the same checkout without the bulk artifact runs every standing certificate live'
    );
  } finally {
    memoFixtureGit(root, ['worktree', 'remove', '--force', worktree]);
  }
  memoFixtureGit(root, ['checkout', '-q', 'worktree-leaf-x']);
}

export async function runGateMemoEvidenceSelfTest(): Promise<void> {
  assertMemo(
    GATE_STANDING_CHECKS.every(gateCheckInputsApply) &&
      gateCheckInputsApply('maintainer:test') &&
      !gateCheckInputsApply('overlap') &&
      !gateCheckInputsApply(undefined),
    'the gate inputs key exactly the certificates that stand in for the whole gate'
  );
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-gate-memo-evidence-'));
  const previous = process.env.QUALITY_GATE_MEMO;
  delete process.env.QUALITY_GATE_MEMO;
  try {
    createMemoFixture(root);
    commitLeafEvidence(root);
    await certifyAll(root);
    assertMemo((await certifyAll(root)) === 0, 'every standing certificate is adopted while the artifact stands');
    await runSecondCheckoutSelfTest(root);
    const artifact = writeArtifact(root, 'other bytes\n');
    assertMemo(
      (await certifyAll(root)) === GATE_STANDING_CHECKS.length,
      'a changed artifact runs every certificate live'
    );
    fs.rmSync(artifact);
    assertMemo(
      (await certifyAll(root)) === GATE_STANDING_CHECKS.length,
      'a missing artifact runs every certificate live'
    );
    const scanned = gateCheckInputs(root, () => 'trufflehog 0.0.0-fixture');
    assertMemo(
      scanned !== gateCheckInputs(root, () => 'mise status=1') &&
        scanned.includes(DIGEST_LABEL) &&
        scanned.includes('"missing"'),
      `the gate inputs name the digest, the artifact state and the scanner state: ${scanned}`
    );
    fs.writeFileSync(path.join(root, 'issues', 'config.yaml'), 'issues_root: issues\nbranch_prefix: worktree-\n');
    assertMemo(
      gateCheckInputs(root, () => 'unreached') === 'no-gate-config',
      'a checkout declaring no gate block records that state without probing'
    );
  } finally {
    if (previous !== undefined) process.env.QUALITY_GATE_MEMO = previous;
    fs.rmSync(root, { recursive: true, force: true });
  }
}
