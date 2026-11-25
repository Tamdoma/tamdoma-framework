// Skipped-review seal helper (verify-reviews-repairs plan D10). The harness
// insertion points (run-satellite-update-replay, run-satellite-cadence-capture,
// record-fixture-weave, record-satellite-write-stage) skip the live copy
// review for cost; the copy-review record still needs its entries or every
// later verify/render halts COPY_REVIEW_DUE. sealSkippedReview mints those
// entries through the real CLIs, never by writing the record directly: the
// seal's full proof chain (before/after check, DONE+complete log, per-page
// evidence) runs unmodified, so a skip seal proves exactly what a review
// seal proves minus the model's edits.
//
// Every spawn is a real CLI through the running bun, script paths resolved
// from this helper's own location (it always sits in the real framework
// checkout), cwd the caller's consumer root. The helper never creates the
// record: prep is the sole creator, and where no record exists the seal
// prints COPY_REVIEW_NO_RECORD and exits 0, which is success here (pre-change
// networks keep their route, lock 8a).

import * as fs from 'fs';
import * as path from 'path';

const HELPER_ROOT: string = path.resolve(import.meta.dir, '../../../..');
const CHECK_REVIEW_EDIT: string = path.join(
  HELPER_ROOT,
  '.claude/skills/write-review-copy/scripts/check-review-edit.ts',
);
const SEAL_COPY_REVIEW: string = path.join(
  HELPER_ROOT,
  '.claude/skills/write-review-copy/scripts/seal-copy-review.ts',
);

interface CliRun {
  code: number;
  stdout: string;
  stderr: string;
}

function runCli(argv: string[], cwd: string, step: string): CliRun {
  const result = Bun.spawnSync([process.execPath, ...argv], {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe',
    env: process.env,
  });
  const run: CliRun = {
    code: result.exitCode ?? -1,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
  };
  if (run.code !== 0) {
    const output = (run.stdout + run.stderr)
      .split('\n')
      .filter((line) => line.trim() !== '')
      .join(' | ');
    throw new Error(
      'SKIPPED_REVIEW_SEAL_FAILED ' +
        step +
        (output === '' ? ' exited ' + run.code : ' ' + output),
    );
  }
  return run;
}

export function sealSkippedReview(opts: { networkRoot: string; label: string; cwd: string }): void {
  const networkRoot: string = path.resolve(opts.cwd, opts.networkRoot);
  const sealDir: string = path.join(networkRoot, '00-network', 'review-seal');
  fs.mkdirSync(sealDir, { recursive: true });
  const handoffFile: string = path.join(sealDir, opts.label + '.handoff.json');
  const beforeFile: string = path.join(sealDir, opts.label + '.before.json');
  const logFile: string = path.join(sealDir, opts.label + '.log.md');

  // Whole-lane scope: the handoff carries no inputs.unit_ids and the before
  // record no scope, so the seal's both-absent rule reads the lane as one
  // scope written twice.
  fs.writeFileSync(
    handoffFile,
    JSON.stringify({ id: 'skipped-review-' + opts.label, inputs: {} }, null, 2) + '\n',
  );

  // The review log in the log-facts format the seal parses: DONE with
  // complete coverage, nothing else read.
  fs.writeFileSync(
    logFile,
    '---\nskill: write-review-copy\nresult: DONE\ncoverage: complete\n---\n\nSkipped copy review: the harness dispatches no live review session for this pass.\n',
  );

  // No copy-review record means the seal's own no-record route: it prints
  // COPY_REVIEW_NO_RECORD and exits 0 writing nothing, so the before record
  // and check prove nothing — and on an empty lane the record scan cannot
  // even run. Skip straight to the seal CLI (lock 8a); the full chain below
  // is unchanged whenever a record exists.
  if (!fs.existsSync(path.join(networkRoot, '00-network', 'copy-review.json'))) {
    const seal = runCli(
      [SEAL_COPY_REVIEW, networkRoot, beforeFile, logFile, handoffFile],
      opts.cwd,
      'seal',
    );
    process.stdout.write(seal.stdout);
    return;
  }

  // Record then immediately check: nothing edits in between, so the check
  // is trivially clean; a finding means the tree moved under the seal and
  // the run must fail.
  runCli([CHECK_REVIEW_EDIT, 'record', 'satellite', networkRoot, beforeFile], opts.cwd, 'record');
  runCli([CHECK_REVIEW_EDIT, 'check', 'satellite', networkRoot, beforeFile], opts.cwd, 'check');

  const seal = runCli(
    [SEAL_COPY_REVIEW, networkRoot, beforeFile, logFile, handoffFile],
    opts.cwd,
    'seal',
  );
  // COPY_REVIEW_SEALED <n> / COPY_REVIEW_NO_RECORD must stay visible in the
  // harness's own stdout: the scratch consumer is gone after the run, so the
  // seal's line is the recorder proof's only observable (D10 refinement).
  process.stdout.write(seal.stdout);
}
