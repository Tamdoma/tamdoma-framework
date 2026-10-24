# Review B

Date: 2026-10-21
Phase: check.review (initial, blind)
Base: aa152acfca91d39e8a6784ca3b981d8bb5b141c5
Reviewed head: 40a11c7c4d20c7edfb92dd8003d367b2a22d6142
Verdict: fix

## F1 — Fix: planned proof commands do not reproduce the reported proofs

Source: a seat replaying the C1/C2 commands in plan.md's Done-criterion proofs. C1 filters on `spaced repo passes a clean child`, while the actual test contains `spaced repo with spaced ignored entries passes a clean child`. C2 filters on `spaced ignored file`, while the actual test is `a new ignored file named with a space fails and names its path`. Neither filter selects its intended cases. Both commands also scan the entire hooks directory instead of the two guard files used by the report. That scan loads unrelated top-level test code without the configured isolated runner and fails.

Consequence today: neither planned command can verify its assigned outcome when replayed. Each produced `0 pass`, `4412 filtered out`, `5 fail`, `6 errors`, including `registry has no handoff skill to drive this test` in typed-entry.test.ts and a fixture ENOENT in validate-handoff-schema.test.ts. The focused report runs do exercise the correct cases, so this is a proof-command defect, not evidence of a product defect.

Evidence, all paths relative to this leaf:

- `check review-planned-c1: 1 implementation/check-review-planned-c1-1792605170045-162230.log`
- `check review-planned-c1-retry: 1 implementation/check-review-planned-c1-retry-1792605205263-166090.log`
- `check review-planned-c2: 1 implementation/check-review-planned-c2-1792605181035-164280.log`
- `check review-planned-c2-retry: 1 implementation/check-review-planned-c2-retry-1792605205263-166091.log`

Gap: check.review requires the planned commands or a correction satisfying plan.synthesis's equivalence guard. report.md substitutes filters and file scope without recording the old/new commands, reason and equivalence evidence. C3 also substitutes the two-file scope for the directory scope. Correct the executable plan commands and record these corrections with exact paths, the same intended cases and their red/green evidence. This is a proof-command correction reserved for A by check.repair, not a request for product changes or additional cases.

Both failing commands received one identical retry. `akrogon verify --known-red` exited 0 by reusing receipt `cc4528d6-1ecc-4033-b728-432f2668a677`, tree `dd9ecb118b133da7d0fcbc0d64ee8820458dc7d6`. It did not compare these proof commands on head/base, so it does not clear F1. Their failures belong to the proof invocation and remain covered by the correction rule.

## Product and verification review

The five-file diff implements D1–D6: both readers use the shared NUL parser, rename/copy source fields are consumed, ignored mode/exclusions/walking remain intact, git failures throw with command/cwd/status/error context, and the root guard reports snapshot failures before or after its child. The off-route readers remain unchanged. No product defect found.

Read back with `akrogon log`:

- C1 red: `check c1-spaced-clean: 1 implementation/check-c1-spaced-clean-1792604877014-104101.log`; current green: `check c1-spaced-clean: 0 implementation/check-c1-spaced-clean-1792605021934-141818.log`, both guard cases.
- C2 red: `check c2-spaced-plant: 1 implementation/check-c2-spaced-plant-1792604885785-107994.log`; current green: `check c2-spaced-plant: 0 implementation/check-c2-spaced-plant-1792605023462-142067.log`, both guard cases.
- C3 deliberate break: `check c3-break-nonconsuming: 1 implementation/check-c3-break-nonconsuming-1792604916315-128153.log`; current green: `check c3-rename-bang: 0 implementation/check-c3-rename-bang-1792605025252-142275.log`, both guard cases.
- C4 red: `check c4-git-failure: 1 implementation/check-c4-git-failure-1792604899296-119051.log`; current green: `check c4-git-failure: 0 implementation/check-c4-git-failure-1792605025389-142404.log`, status and rev-parse failures before child execution.
- `check guard-files: 0 implementation/check-guard-files-1792605029770-142820.log`: 53 pass, 0 fail. No test/helper change follows this proof in the reviewed commits.
- `verify cheap: 0 implementation/check-cheap-1792605077331-144101.log` read back; configured verification receipt reused successfully above. No planned test or runner was disabled by the diff.

No documented behavior changed in the hooks AREA/README pages describing verification wrappers. No AREA.md is changed. No debate artifacts are expected for debate=no. No grants, external calls or operator actions are needed. No Nits held.

## Test-Change trailers

Commit 598c52f5d4b5c53ca5df55c5f5ed4230317e4a43:

```text
Test-Change: .claude/hooks/tests/run-with-checkout-guard.test.ts added spaced-repo clean/planted/rename cases; no existing expectation changed
Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts added spaced-repo clean/planted/rename and git-failure cases; deleted the false non-git-empty expectation per design Q4a
```

Both files match src/test-files.ts. Additions cover brief C1–C4. The sole removed expectation is explicitly rejected by locked design Q4a/D6 and replaced by the non-git failure-before-child case. Product commit 40a11c7c4 changes no test file and needs no trailer.

## 2026-10-21 check.repair

Read both initial reviews. A has no Fixes. B's F1 is the only Fix and requires a proof-command correction, explicitly reserved for A by check.repair. No B-owned repairs, operator actions or missing proof machinery remain. No code, tests or proof inputs changed, so earlier product proof remains applicable and no tests were rerun in this handoff pass. No commits created.

Head remains `40a11c7c4d20c7edfb92dd8003d367b2a22d6142`; worktree is clean. Evidence read back: `check repair-context: 0 implementation/check-repair-context-1792605272841-180538.log`.

### Handed to A

- F1: correct C1/C2 filters and C1–C3 file scopes in plan.md, then record exact old/new commands, the reason and same-case red/green equivalence evidence in implementation/report.md under plan.synthesis's proof-command correction rule. Exception: needed proof-command correction. Existing Bun tests and runner suffice, with no product or expectation changes requested.

## 2026-10-21 check.review after check.fix

Base remains `aa152acfca91d39e8a6784ca3b981d8bb5b141c5`; prior reviewed and current head both `40a11c7c4d20c7edfb92dd8003d367b2a22d6142`. Repair consists only of leaf artifacts: plan.md now prints the correct C1/C2 filters and explicit two-file scope for C1–C3; report.md records old/new commands, reasons and equivalence evidence. No branch refresh, code diff, new commits or Test-Change trailers. Worktree clean, confirmed by `check recheck-f1: 0 implementation/check-recheck-f1-1792605361917-286796.log`, read back with akrogon log.

F1 resolved. The corrected invocations select the same two guard cases per criterion as the already-recorded focused runs. Read back the C1/C2 red/green and C3 deliberate-break/green logs cited above: each green has 2 pass/0 fail in the two named files, and each corresponding red has those same two case names failing. This satisfies the proof-command equivalence guard. Product, tests and their inputs are unchanged, so the existing runs remain current. The corrected proof commands need no new red run on the rejected head under the re-check rule.

`akrogon verify` exited 0 and reused receipt `cc4528d6-1ecc-4033-b728-432f2668a677` for tree `dd9ecb118b133da7d0fcbc0d64ee8820458dc7d6`. Earlier configured green checks and C4/regression evidence remain applicable. No documented product behavior changed, no new findings, no Nits held, and no operator actions remain.

Verdict: ready.
