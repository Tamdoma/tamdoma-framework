# Review B: design-prep-rerun-state

Pass: check.review, slot B, 2026-10-29.

Base: `654f303d19606ab266839d02b757a54035b5e709`.
Reviewed head: `bdea35f0c69d44a120d3f9b98019ae055b9a6261`.
Verdict: **ready**. No Fixes, Nits, or operator actions.

## Scope and assessment

Reviewed the brief, locked design, plan, implementation report, all four changed files, and the live pretool/build-record/renderer consumers. Initial review was independent of A's review. No code changed during this pass.

- **V1 — Display-copy identity:** both emit branches call the shared emitter. Completed DONE/PARTIAL logs advance the suffix through the existing `logIsDone` rule. An existing handoff whose own log is unfinished retains its bytes. The new tests exercise both branches, replacement, retention, and real pretool admission. The hook and producer use matching completion fields.
- **V2 — Upgrade membership:** candidates are prior members plus admitted units, filtered against full `config.sites`, then existing build records below `RENDERER_VERSION`. Missing records and unconfigured or completed members drop. Invalid JSON/shape fails naming the file, extra fields are accepted, and plan-only exits before reconciliation. Tests cover preservation across zero admissions, later admissions, resolution, invalid files, and the existing plan-only contract.
- **V3 — Sequence and scope:** the sequence exercises the real prep script and admission hook, followed by recorded repair completion, pending membership, later admission, and target-build removal. Chrome migration still iterates only this run's admitted units. No renderer, package-contract, build writer, runner configuration, or test-script change widens the leaf.

The design explicitly leaves the production affected-subset scenario unproven by fixture mode. Source inspection confirms reconciliation uses `config.sites`, not affected `siteIds`. The recorded standing dissent is a locked design choice, not a new defect.

## Verification evidence

Read the retained logs back with `akrogon log`. Existing green evidence covers the final tests and helpers, and no test file changed between the tests commit and reviewed head. No planned test was skipped, filtered, or disabled, and no proof-command correction was recorded or needed.

| Evidence | Result |
|---|---|
| `check design-prep-red: 1 implementation/check-design-prep-red-1793290565163-956136.log` | 26 pass / 6 fail. Includes the completed-log collision and lost pending member. Early sequence fixture errors are not counted as product evidence. |
| `check design-prep-tempedit: 1 implementation/check-design-prep-tempedit-1793290743823-966885.log` | Deliberately breaking retention fails the byte-identity assertion. |
| `check design-prep-final: 0 implementation/check-design-prep-final-1793290817549-972698.log` | 32 pass / 0 fail through the planned file command. |
| `check homepage-suite: 0 implementation/check-homepage-suite-1793290769933-969179.log` | 100 pass / 0 fail through `bun run test:homepage-design`. |
| `check typecheck: 0 implementation/check-typecheck-1793290779068-971848.log` | Planned strict typecheck passed. |
| `check lint: 0 implementation/check-lint-1793290781604-971984.log` | Planned lint command passed with diagnostics. |
| `akrogon verify` during this review | Exit 0, reused receipt `9930a061-209c-4453-ae5d-b5d14fb230fe`, tree `7a996b5223027ecbc05ea47571f8c7df23a2b9ba`. |

Read the configured cheap-check log `implementation/check-cheap-1793290936552-976777.log` back. It includes actual test runs and completed typecheck, lint, contract, and scan commands. No known-red exception or retry is needed.

Diff evidence: `check review-b-diff: 0 implementation/check-review-b-diff-1793290983441-989090.log`. Consumer trace: `check review-b-consumers: 0 implementation/check-review-b-consumers-1793291015259-990149.log`.

## Test-Change trailers

`ba656869ca4fb9dffb7762fef29834a052a8d8ae` carries the only trailer in base..HEAD:

```text
Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts — new cases in the attempt-identity and renderer-upgrade groups plus one two-cycle sequence test; hoisted pretool seating helpers to module scope and parameterized admitPretool by skill for write-satellite-content admission
```

Accepted against brief criteria 1–3 and design Q3. The installed `src/test-files.ts` path rule matches this existing test file. Existing assertions remain intact. Helper relocation preserves their behavior, adds display-copy admission support, and the new cases provide the requested proofs. No old regression expectation is removed or weakened. The product commit changes no matched test file.

## Documentation and lessons

Opened the changed skill's phase-lane instructions and runbook rework row, plus their reference-index/area entry points. Both changed sentences describe pending membership retention and agree with the implementation. No AREA.md or index changed. No lesson removal or lesson claim is part of the diff. No reusable Nit remains to record.

## Merge attempt, 2026-10-29

Attempt: `39b4bf0a-92e3-47a9-9bf6-dba1acb4365d`. Applied top and tested head: `bdea35f0c69d44a120d3f9b98019ae055b9a6261`. Rebase target: `654f303d19606ab266839d02b757a54035b5e709`. Worktree clean, no conflicts or repair commits.

The command handed over red run `74191bf1-a5b7-4b8d-9754-2b10d061124a`. Its configured command was exactly `bun run framework:verify`, launched by `akrogon verify --attempt 39b4bf0a-92e3-47a9-9bf6-dba1acb4365d`. Log read with `akrogon log`: `implementation/check-verify-1793291429310-994507.log`, exit 1.

The sole failing test was `capture waits for the current document load after a previous document loads during goto`, at `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10259`. The `/loaded.txt` response record was absent: expected SHA-256 `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received `undefined`. The deploy suite completed with 574 pass / 1 fail.

Cause judgment: unrelated to the leaf. This is a real local HTTP/browser capture test of `captureSite`; neither it nor its implementation, dependencies, browser helpers, or runner configuration changes in this leaf. The reviewed diff changes only homepage prep, its tests, and two instruction sentences. No plausible causal connection was found. No unrelated repair was made.

Unchanged-head retry `766ef010-a9ce-4caa-b636-7ae156ef29a8` completed green through the same `akrogon verify --attempt 39b4bf0a-92e3-47a9-9bf6-dba1acb4365d` command. Evidence: `verify verify: 0 implementation/check-verify-1793291754730-1224542.log`, read back with `akrogon log`. The formerly failing capture test passed, the deploy suite completed 575 pass / 0 fail, and the complete merge verification returned exit 0 on head `bdea35f0c69d44a120d3f9b98019ae055b9a6261`. The original red is **inconsistent**, not a known-red exception. Both run logs are retained above. No base-red filing or code change is warranted.

Final gate: `akrogon phase design-prep-rerun-state merged --slot B --check --attempt 39b4bf0a-92e3-47a9-9bf6-dba1acb4365d` returned `ok`. Evidence: `check merge-b-gates: 0 implementation/check-merge-b-gates-1793291807853-1410846.log`, read back with `akrogon log`. Completion-owner context gathered from `design-prep-reruns/ISSUE.md` and its sole leaf brief. Ready for the command-owned push.
