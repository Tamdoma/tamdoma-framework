# Slot B review

Date 2026-11-25. Verdict **ready**.

- Base `6b79477e560d3ef254b143337c86b00dd302e840` (origin/main).
- Reviewed head `99f10a6cd3107cc6c4d2136d305e7fd90b1d7565`.

## Acceptance

| Criterion | Evidence |
| --- | --- |
| 1 | The real CLI test compares stdout to the committed site-1 manifest and `declaredFiles`. It checks manifest-first order, unique paths and regular files. The fixture declares its shared font licence twice. |
| 2 | The CLI test removes and corrupts the manifest in separate scenarios and checks non-zero exit and the manifest path in both. |
| 3 | `design-prep.ts` emits a bare repo-relative `site_root` and a manifest with repo-rooted `output_dir`. The proof uses both forms, passes stdout lines through the real log parser and evaluator, and reads back the stored `complete` disposition. Every printed path appears in the artifact revision alongside the evaluator's slash-prefixed manifest key. |
| 4 | Read both routed `## Log` sections. Each runs `bun .claude/skills/design-satellite-homepage/scripts/log-outputs.ts <site_root>` after the final gate and copies its lines. Both commands resolve from the repo root. The skill entry point, area index and existing gate documentation remain accurate. |

The final gate and evaluator are absent from the diff. No AREA files changed.

## Test-Change trailers

- `d1b827dfcd` — `Test-Change: .claude/skills/design-satellite-homepage/test/package-log.test.ts design design-log-outputs: replaced by criterion 3's proof, which proves the same result through the script lines the leaf's prose switch introduces`. Accepted. The old regression test expanded the two hand-list templates and checked file fingerprinting. Criteria 1 and 3 now verify file-valued lines and fingerprinting through the actual producer. Criterion 4 checks the two routed templates by review. Criterion 1 defines the fingerprint input as the manifest and its declared files, so the fixture's undeclared `HAND-WRITTEN.md` falls outside that list.
- `2763156f9c` — `Test-Change: .claude/skills/design-satellite-homepage/test/log-outputs.test.ts real output: artifact_revision keys recorded '/<bare line>' for the unit path beside the bare output lines in check-green-log-outputs-1795580954094-3641295.log; one wrong expectation corrected, no other expectation changed`. Accepted. Read the cited failure and traced `unitPathOf`, `resolveDeclaredPath` and `artifactRevisionFor`. The extra key comes from the evaluator's union of the manifest unit path and the printed paths. Both manifest keys resolve to the same file. This confirms the implementation report's correction to the plan's key spelling.

## Verification

- `check green-log-outputs-final: 0 implementation/check-green-log-outputs-final-1795581087849-3788202.log` — the planned `bun test --isolate ./.claude/skills/design-satellite-homepage/test/log-outputs.test.ts` ran all three tests on the reviewed head, after the expectation correction. The diff has no runner or fixture changes.
- The planning logs show the absent script failing all three tests, incorrect output paths failing the CLI list and evaluator proofs, and a silent success failing the diagnostic test. Read `implementation/check-red-natural-log-outputs-1795580589166-3301513.log`, `implementation/check-red-mutation-log-outputs-unjoined-1795580605545-3303057.log` and `implementation/check-red-mutation-log-outputs-silent-1795580620181-3303645.log`.
- `check targeted-design-instructions: 0 implementation/check-targeted-design-instructions-1795581077407-3779844.log` — 158 passing tests in the skill directory.
- `check cheap: 0 implementation/check-cheap-1795581112117-3788449.log` — verify receipt `0d974700-0572-4a9a-9d73-9a474ec17e16` matches the reviewed commit and tree. The reviewed worktree is clean and `git diff --check` passed.

The current logs cover the mechanical criteria. Criterion 4 is confirmed by reading the worker instructions. No fresh model or outside calls were needed.

## 2026-11-25 check.repair

- Merge exit `red`, run `6e28520e-1fdd-4d0b-a841-0357d6980db7`, rejected head `99f10a6cd3107cc6c4d2136d305e7fd90b1d7565`. The verify receipt records patch base `6b79477e560d3ef254b143337c86b00dd302e840`. The exit supplied no refusal or base verdict.
- F1 — The leaf caused the `hooks:selftest` scratch-root inventory failure. The original merge log `implementation/check-verify-1795581976397-3823837.log` and named rerun `implementation/check-verify-1795581981028-3823837.log` both report the leaf's `symlinkSync` and `rmSync` calls writing under the checkout. This is the checkout write raised in review A's N1. The existing inventory test reproduces the defect and accepts the repair.
- Repair commit `5145ea0a4c700512603ff551ac3aa0d51c02b31f` replaces the checkout-local symlink with the existing temporary fixture root. The CLI runs with that root as its working directory. The evaluator uses the existing in-process repo-root override and resets it in cleanup. The same three tests, fixture bytes, path forms and assertions still run. The stale path comment raised in review A's N2 was removed with the old setup.

| Proof | Kept evidence |
| --- | --- |
| Same scratch-root inventory test on the rejected and repaired heads. Command `bun test --isolate ./.claude/hooks/tests/scratch-root-inventory.test.ts -t '^scratch-root inventory no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout$'` | `check scratch-inventory-before: 1 implementation/check-scratch-inventory-before-1795582038481-18857.log`; `check scratch-inventory-after: 0 implementation/check-scratch-inventory-after-1795582081416-20274.log`. |
| Deliberate break with the repaired fixture. Temporarily print package-relative declared entries without their directory prefix. Restore the script after the run. | `check scratch-log-outputs-deliberate-break: 1 implementation/check-scratch-log-outputs-deliberate-break-1795582063754-19518.log` — three tests ran. The list test rejected the paths and the evaluator returned `unresolved`. |
| Planned proof on the repaired commit. Command `bun test --isolate ./.claude/skills/design-satellite-homepage/test/log-outputs.test.ts`. | `check scratch-log-outputs-final: 0 implementation/check-scratch-log-outputs-final-1795582080568-20273.log` — three pass, 31 assertions. |

The product script, gate, evaluator and worker instructions have no repair diff. The planned prose review still applies.

`akrogon verify` passed on the repaired commit. Leaf receipt `ca50fa3b-bbec-4e5c-a83e-a1d035da3069` records `check cheap: 0 implementation/check-cheap-1795582111726-20754.log`. Return to merge with the repair.
