# Review B

2026-10-25, initial blind check.review.

Base: `472a63edb8fa12b4fff63edf2f9a4356eea031f5`.
Reviewed head: `4dbf4a2d465163cd47ba2206af40ae0bac1f8576`.
Verdict: **fix**.

## F1: Root output_dir emits host-rooted double-slash paths

The supported manifest value `output_dir: /` reaches `create` → `loadDeclaredBatches` → `resolveOutdir` → `resolveOutputDir`, which now returns `repoRoot()` without a trailing slash. `relPath` at batch-lane.ts:68–70 recognizes only `repoRoot() + '/'`, so the exact root falls through and becomes `'/' + repoRoot()`. The trailing-slash removal at line 244 cannot remove its leading `//`. The repair derivation at line 457 has the same problem.

Consequence today: a create handoff contains `deliverable_dir: //var/tmp/.../<scratch-root>/` and corresponding item/output paths with that prefix instead of repo-relative `/pages/u1.md`. This violates brief criterion 1 (a repo-absolute output_dir ending in `/` emits no `//`) and plan D1's explicit whole-key `/` handling. This is a named criterion scenario, not a speculative request for additional path formats. The resolver-only root assertion passes while the real CLI fails.

Fix the exact-root conversion at the shared conversion boundary and cover `/` through the real CLI. Do not restore a trailing slash in the canonical resolver merely to satisfy relPath's current assumption.

Evidence, read back with `akrogon log`:

- `check review-b-root-output: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/trailing-slash-outdir/output-dir-identity/implementation/check-review-b-root-output-1792918795647-91872.log`
- `check review-b-root-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/trailing-slash-outdir/output-dir-identity/implementation/check-review-b-root-trace-1792918805739-93794.log`

The root proof reused the existing create fixture with only its slashLane output_dir changed to `/`. Its first no-double-slash assertion failed with `Received: "//var/tmp/akr-1000/6855/52417377/run-eKHJkd/output-dir-identity-t4R0xt/"`. The temporary test and scratch repo were cleaned up. A prior attempt, `check-review-b-root-output-1792918789954-91126.log`, failed to relocate the fixture import and is not product evidence.

Replay the proof using `akrogon run-check --name review-b-root-output -- python3 -c '<script below>'` with normal shell quoting. Setup already ran under the install lock with the configured frozen-lockfile command. This temporary transformed test deliberately stops at the first no-double-slash assertion on the rejected head. For a permanent root test, update its later expected deliverable directory to `/` as well.

```python
from pathlib import Path
import tempfile, subprocess, os
root = Path.cwd()
source = (root / '.claude/hooks/tests/output-dir-identity.test.ts').read_text()
source = source.replace("from './harness/scratch-repo'", "from '" + str(root / '.claude/hooks/tests/harness/scratch-repo') + "'")
source = source.replace("path.resolve(__dirname, '../../..')", repr(str(root)))
source = source.replace("writeLane(dir, '/' + dir + '/', UNITS)", "writeLane(dir, '/', UNITS)")
with tempfile.TemporaryDirectory(prefix='review-b-root-', dir=os.environ.get('TMPDIR')) as temp:
    test = Path(temp) / 'root-output.test.ts'
    test.write_text(source)
    result = subprocess.run(['bun', 'test', str(test), '-t', 'trailing-slash output_dir'])
    raise SystemExit(result.returncode)
```

## Verification and scope

Read brief, design, plan, report, ponytail, reference index, skills AREA, write-batch SKILL and the repo-paths implementation. The hooks repoRoot export points at the same shared module as batch-lane's import. No AREA file changed. No documented behavior changed beyond restoring the declared batch path contract.

Reviewed all four changed files and both commits. No skipped, filtered or disabled planned test or runner configuration was introduced. The report's combined unfiltered two-file proof runs all seven planned filtered proof selections and is equivalent in coverage. The final criterion run follows the criterion-2 fixture correction and proves the current test contents.

Read back these retained logs with absolute paths through `akrogon log`:

- `check c1-c2-c4-c6-cli: 1 implementation/check-c1-c2-c4-c6-cli-1792918557808-52124.log`: red create/rewrite double slashes and unresolved reader outcomes, unchanged-resolution case green.
- `check c3-c5-c6-reader: 1 implementation/check-c3-c5-c6-reader-1792918560748-52846.log`: request identity mismatch, legacy handoff unresolved and absent resolver export.
- `check criteria-all: 0 implementation/check-criteria-all-1792918650026-62593.log`: 27 pass, zero fail, including all six criteria for the tested non-root directories.
- `check batch-adjacent: 0 implementation/check-batch-adjacent-1792918665257-63222.log`: 135 pass, zero fail.
- `akrogon verify`: existing green receipt on reviewed head, `implementation/check-cheap-1792918699862-67360.log`. No code changed during review, so the required suite was not repeated.
- `check review-b-inspect: 0 implementation/check-review-b-inspect-1792918727186-84172.log`: clean worktree, reviewed diff and commit messages.

No paid operation, external fixture or grant was needed. No reusable Nit held. No code edited or committed during review.

## Test-Change trailers

Checked against the installed akrogon's `src/test-files.ts` path rule. Both changed test paths match `tests` and `.test.ts`.

1. `658fba19f654e35f0bd740cb2f603855148e60bf`: `Test-Change: .claude/hooks/tests/output-dir-identity.test.ts new leaf proofs — CLI create/rewrite/evaluator coverage for brief criteria 1,2,4,6`. Supported by those criteria. New file, no prior assertions removed.
2. Same commit: `Test-Change: .claude/hooks/tests/unit-outcomes.test.ts brief criteria 3,5,6 — request-id normalization, // legacy handoff read, resolveOutputDir contract`. Supported by those criteria. Existing regression assertions remain intact.
3. `4dbf4a2d465163cd47ba2206af40ae0bac1f8576`: `Test-Change: .claude/hooks/tests/output-dir-identity.test.ts criterion-2 fixture — evaluator child loads the real manifest file so the request fingerprint binds what evaluateAttempt recorded`. Valid fixture correction: the old reduced manifest changed the request's unit fields and fingerprint, so it could not query the completion just recorded. The completion and unfinished-unit expectations remain intact. The subsequent 27-test green run covers the correction.

## 2026-10-25 check.repair

Read both initial reviews. F1 was the only Fix. Repaired F1 in two commits:

- `5d1cb1d7c`: one new CLI reproduction for `output_dir: /`, committed after its red run. Its Test-Change trailer cites F1 and brief criterion 1. Existing expectations remain unchanged.
- `80d7684a0c6019144686b9aa9222b0aeacc8bd31`: `relPath` now maps the exact repo root to `/`. The existing outdirRel derivations then produce the empty join prefix and the handoff emits `/pages/u1.md` and deliverable_dir `/`. The shared conversion covers both loadDeclaredBatches (create/rewrite/fit) and repair.

The original implementation assumed relPath returned `/` for the canonical root, but the converter required a slash after the root. Searching the converter and both outdirAbs conversion sites confirmed the one shared fix covers this failure. This is the first repair round, not a repeat repair finding.

Evidence (all cited logs read back through `akrogon log`; paths below are relative to this leaf):

- `check repair-b-root-red: 1 implementation/check-repair-b-root-red-1792918879567-190646.log`: `bun test ./.claude/hooks/tests/output-dir-identity.test.ts -t 'root output_dir'`, after the configured locked setup, failed before the fix. Expected `/`, received `//var/tmp/.../output-dir-identity-ioHjMt/`.
- `check repair-b-root-green: 0 implementation/check-repair-b-root-green-1792918887146-202918.log`: same test selection passes after the fix, including both emitted item paths.
- `check repair-b-criteria: 0 implementation/check-repair-b-criteria-1792918897028-213546.log`: `bun test ./.claude/hooks/tests/output-dir-identity.test.ts ./.claude/hooks/tests/unit-outcomes.test.ts`, 28 pass, zero fail on committed repaired head. This unfiltered run includes every planned proof selection and the original tests written by A. It accepts the repair independently of B's new reproduction.
- `check repair-b-adjacent: 0 implementation/check-repair-b-adjacent-1792918921060-218337.log`: all six previously exercised adjacent test files, 135 pass, zero fail.
- `check repair-b-diff: 0 implementation/check-repair-b-diff-1792918931746-261675.log`: clean worktree, diff whitespace check green, one new test and one product line changed.
- `akrogon verify`: `verify leaf 80d7684a0c6019144686b9aa9222b0aeacc8bd31: green`; receipt `implementation/check-cheap-1792918944725-237411.log`. No merge_checks run in this phase.

All six criterion proofs were rerun after the latest test and product changes. No plan/design/brief changes, proof-command corrections, test expectation corrections, operator actions or handoffs to A were needed. Fixtures clean up through the existing scratch harness. No reusable Nit held by B. F1 is resolved and the repair is ready for merge.
