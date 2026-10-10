# Brief 8: Re-record shape-inline trace for integrated component instructions (M2)

## 1. Goal

Repair merge finding M2: `check-shape-inline-trace` fails with `revision-mismatch` because the committed receipt records component skill tree `d621dff9c40adf6c6b6a60650c811ffd5c5a7646` (main) while HEAD `b6479b868` carries this leaf's 7 changed component instruction paths (tree `7809c72c4dd388715083d3c6e7daaa170a90a285`). Obtain genuine evidence via the established live capture flow. Plan D-decisions unchanged; this repair satisfies the merge gate, not a plan criterion.

## 2. Numbered acceptance criteria

1. `bun .claude/workflow/scripts/check-shape-inline-trace.ts --receipt .claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json` exits 0 with `{"pass":true,"failure":null}`.
2. `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts` passes 9/9 (committed replay green, all 8 synthetic controls green).
3. All 12 committed fixture files are byte-identical to the raw capture output dir (no hand-patch).
4. Receipt records new `source_revision` (capture HEAD), new `source_skill_tree` matching HEAD tree, fresh `captured_at`, full `capture_command` argv, and 5 expected samples with 5 shape manifests and 1 inventory write.
5. `bun run hooks:parity` and `bun run contracts:verify` pass (changed-test command).

## 3. Read-first list

- `.claude/workflow/scripts/run-shape-inline-trace.ts` (capture flow, lines 1-60 header plus main)
- `.claude/workflow/scripts/check-shape-inline-trace.ts` (checker, especially `skillSourceTree` and `checkShapeInlineTrace`)
- `.claude/hooks/tests/check-shape-inline-trace.test.ts` (test expectations)
- `.claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json` (current receipt shape)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (lazy-senior rules)
- Existing pattern to copy: prior shape-batch-retire re-record (12 files byte-identical to `.temp/shape-inline-trace/<head7>-<timestamp>/`, new source_revision, no checker change).

Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Files owned by this unit (no other worker touches them):
- `.claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json`
- `.claude/hooks/tests/fixtures/shape-inline-trace/evidence.json`
- `.claude/hooks/tests/fixtures/shape-inline-trace/child-transcript.jsonl`
- `.claude/hooks/tests/fixtures/shape-inline-trace/artifacts/_sample-list.yaml`
- `.claude/hooks/tests/fixtures/shape-inline-trace/artifacts/_section-inventory.yaml`
- `.claude/hooks/tests/fixtures/shape-inline-trace/artifacts/content/manifest.yaml`
- `.claude/hooks/tests/fixtures/shape-inline-trace/artifacts/handoff.json`
- `.claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/about.yaml`
- `.claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/homepage.yaml`
- `.claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/location-a.yaml`
- `.claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/product-a.yaml`
- `.claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/service-a.yaml`
- `.claude/hooks/checksums.json` (regenerated via repo generator after fixture copy)

Prerequisites landed: none (lane HEAD `b6479b868` is clean and committed; start from it). Shared resources: dedicated consumer root `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-site-review` (script-managed, no parallel capture in this wave). Consumed output: none.

Interfaces:
- Capture: `bun .claude/workflow/scripts/run-shape-inline-trace.ts` → run dir `.temp/shape-inline-trace/<head7>-<timestamp>/` with the 12 files above plus console `run-id`.
- Checker CLI: `bun .claude/workflow/scripts/check-shape-inline-trace.ts --receipt <path>` → stdout JSON, exit 0 on pass.
- Checksums: `bun .claude/hooks/scripts/generate-checksums.ts` (repo generator; run from worktree root after fixture copy).

## 5. Do-not, reasons and exceptions

- Do not hand-edit the receipt, transcript, or artifacts to change the tree hash or any field. Reason: M2 explicitly forbids relabeling; provenance must come from a real run. Exception: none; if capture fails, return a mismatch with evidence, do not patch.
- Do not weaken the checker (`check-shape-inline-trace.ts`) or test assertions to pass. Reason: the gate protects live skill behavior; weakening hides real drift. Exception: none.
- Do not touch files outside the owned list (especially skill prompts under `.claude/skills/design-create-components/`). Reason: this repair records evidence, not behavior. Exception: a revised brief from A authorizing that change.
- Do not commit partial captures or leave `.temp/shape-inline-trace/` output in the commit. Reason: only the 12 fixture files plus checksums belong in the repo. Exception: none.
- Do not change scope or interfaces (e.g., different fixture, different model). Reason: the capture flow pins model/effort/handoff; deviating invalidates the recording. Exception: return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: no hand-patching (provenance must be real), no checker weakening (gate stays strict), no out-of-scope edits (record only), no temp in commits (fixtures only), no scope change without a revised brief.

## 6. Ordered steps

1. In worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u8` at HEAD `b6479b868`, run `bun install --frozen-lockfile` (worktree has no node_modules yet). Verifies: install exit 0. (Criterion 5 prerequisite.)
2. Confirm fail-before: run `bun .claude/workflow/scripts/check-shape-inline-trace.ts --receipt .claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json`; expect exit 1 with `revision-mismatch`. Record output. (Criteria 1-2 baseline.)
3. Run live capture: `bun .claude/workflow/scripts/run-shape-inline-trace.ts`. Expect console `run-id`, `receipt`, `samples: homepage, about, service-a, location-a, product-a`. Capture takes minutes (live `claude -p`); wait on its exit, do not poll logs on a timer. Record run dir path. (Criterion 4.)
4. Verify raw capture replays: run checker CLI against `<runDir>/trace-receipt.json`; expect exit 0 pass. If non-zero, inspect failure name and return mismatch (do not proceed to copy). (Criterion 1 on raw output.)
5. Copy all 12 files byte-identical from run dir to `fixtures/shape-inline-trace/` (receipt, evidence, transcript, 8 artifacts + handoff + manifest as listed in section 4). Verify with `diff -r` or sha256 comparison; record comparison exit 0. (Criterion 3.)
6. Regenerate checksums: `bun .claude/hooks/scripts/generate-checksums.ts` from worktree root. Verify `git status` shows only the 13 owned files changed. (Criterion 5 prerequisite.)
7. Verify committed replay: run checker CLI against committed fixture receipt (expect exit 0) and `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts` (expect 9 pass / 0 fail). Record outputs. (Criteria 1-2.)
8. Run changed-test command from section 7 (expect exit 0). Record output. (Criterion 5.)
9. Commit only the 13 owned files with message `test: re-record shape-inline trace on integrated component instructions` plus `Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace M2 repair — live re-record on leaf HEAD b6479b868; prior receipt tree d621dff no longer matches integrated tree 7809c72; 12 files byte-identical to capture output` trailer in final block. Return commit ID with report.

Advisory size: about 14 files (12 fixtures + checksums + brief) and under 12 turns (4 turns per file minimum would be 56, but copy/verify batch as one; work clearly beyond it returns a mismatch with evidence, not a hard cutoff).

## 7. Commands

Run in worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u8` with `AKROGON_BASE=bed02c4ef48c1bcdc20bb47d4d78b91d0b63e118` exported:

```bash
export AKROGON_BASE=bed02c4ef48c1bcdc20bb47d4d78b91d0b63e118
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

This is the only test command for this brief. A runs criterion proof, `hooks:selftest`, and `framework:verify` separately. If the checkout has no changed-test runner, name the actual targeted check derived from its tools rather than substituting the full suite or inventing a command. (Runner exists; use above.)

## 8. Done-when, evidence and report

Done when criteria 1-5 all pass on the worker commit, with pasted command results for fail-before checker, capture run-id, raw replay, byte comparison, committed replay (checker + 9-test suite), and changed-test command. Report links M2 to its test (`check-shape-inline-trace.test.ts` committed-replay case) and evidence (run dir path, receipt source_revision/tree). Limitations and unverified criteria remain explicit (e.g., if capture required retries, state why).

Worker commit changing existing files under `tests/fixtures/` carries the `Test-Change:` trailer from step 9 (delegated commits survive cherry-pick, so the trailer lands on the lane).

End with these four fill-in lines, accepting equivalent wording by content:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
