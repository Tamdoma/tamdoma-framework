# Implementation report: draft-handoff-identity

Serial-solo run (every plan wave holds one unit). Mode: A only, no workers, no worker worktrees.

## Base and head

- Planning-era base: `4ebf0a257` (AKROGON_BASE at plan.synthesis).
- Refresh: `git fetch origin` + `git rebase origin/main`; prior base `4ebf0a257` -> new base `a61f027e07314309da5a2f4254ea571cad140dcc`; prior head `2a9f62a6f` -> new head `805832c2b`. Clean rebase, no conflicts.
- Committed head: `805832c2b`. Branch commits: `b8e9bad40` tests, `e127d72dd` fix + doc, `805832c2b` Test-Change citation.

## Changed files

- `.claude/hooks/tests/handoff-resolver.test.ts` — new `draft-handoff-identity` describe: T1 (project_name fills `[project]`), T2a/T2b (unresolved `[project]` reports `unresolved_project_placeholder` for optional and required manifest paths), T4 (`--workspace` writes `inputs.workspace`, drafted handoff passes `validateHandoffSchema`, `collectObligations` resolves the forms-provision path), T5 (differing `inputs.workspace` refused naming both values; no `--workspace` never synthesizes and preserves). No existing expectation changed.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — D1 effective-project chain in `draft()` (`bound ?? input.project ?? existing inputs.project_name` threaded as `input.project`); D2 `interpolatePattern` fills `[project]`/`[project_slug]` only from `input.project`, literal otherwise; D4 `applyUnresolvedProjectReporting` demotes any input still holding `[project]`/`[project_slug]` to `ambiguous_fields` and strips its resolved entry, inputs key and `[project]` verification actions; D5 `createDraftHandoff` writes `inputs.workspace` from `--workspace` and throws `WORKSPACE_BINDING_CONFLICT` on a differing merged value.
- `.claude/workflow/orchestrator/handoff-drafting.md` — one line recording the project-source chain, the unresolved-placeholder report and the workspace write/refusal.

## Commands run (all through `akrogon run-check` / `akrogon verify`; logs under `implementation/`)

- Red on base (plan.synthesis): `check plan-t1-t2-t4-t5-red: 1` — T1 received `.../analytics-config/page-assembly-prep/...` instead of `klobuk`; T2a reported `RESOLVED` instead of non-resolved; T4 `inputs.workspace` undefined; T5 no `WORKSPACE_BINDING_CONFLICT`.
- Condition-check temp edits (discarded before commit): `check plan-t2b-cleanup-violation: 1` (demotion without resolved/verification cleanup fails `Demoted input must leave resolved_fields`); `check plan-t5-preserve-violation2: 1` (unconditional workspace write clobbers `seo` to `undefined`).
- Green on planning head: `check plan-fix-verify: 0` (118 pass); sibling suites `check plan-sibling-regressions: 0` (261 pass), `check plan-remaining-regressions: 0` (120 pass).
- Green on committed head `805832c2b`: `check impl-criteria-proof: 0` — `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts`, 118 pass / 0 fail, seconds.
- `akrogon verify` on `805832c2b`: `verify leaf 805832c2ba056a36a967b8854d672547064b6e75: green` (the repo's configured `checks` on a fresh checkout; wall time minutes, log `implementation/check-cheap-*.log`).

## Done-criteria proof

1. C1 — T1 green on `805832c2b`: `inputs.analytics_config_path` = `/.spec/workspaces/website/deliverables/architecture/analytics-config/klobuk/analytics-config.yaml` (was scope-derived on base; red evidence above).
2. C2 — T2a/T2b green: status is not `RESOLVED`, `ambiguous_fields` carries `reason: 'unresolved_project_placeholder'` with literal `[project]` in `value`/`candidates`, no resolved field, no `[project]` verification action, no scope/blueprint segment in the input.
3. C3 — entire `project-binding` describe green on `805832c2b` (bound fill, explicit `input.projectBinding`, `--project` conflict, all `PROJECT_BOUND_KEYS` conflict sources, unbound explicit `--project` unchanged); plus T1/T4.
4. C4 — T4 green: `inputs.workspace === 'website'`, `validateHandoffSchema` reports `valid` with no `subroutine-output-placeholder-unresolved`, `collectObligations` yields `/.spec/workspaces/website/context/development/klobuk/unit-specs/form-keys.yaml` with zero `unknown` (was unresolved `[workspace]` on base; red evidence above).
5. C5 — T5 green: differing existing `inputs.workspace: 'seo'` + `--workspace website` throws naming both; no `--workspace` preserves `'seo'`; no workspace source leaves the key absent.

## 2026-10-29 check.fix: merge rejection M1 repaired

B's merge attempt rejected `framework:verify` on rebased top `99c537db5c` with two failures.

- M1 (leaf-caused): `phase-capture captureStage` provenance check — a supplied `--workspace` landed in `inputs` with no `resolved_fields` entry. Reproduced `check fix-m1-red: 1`, fixed by emitting a `cli_arg` provenance field for a supplied workspace (new `ResolverSource 'cli_arg'`) plus a T4 provenance assertion (red before fix: `check fix-m1-assert-red: 1`). Green: `check fix-m1-green: 0` (123 pass across `phase-capture` + `handoff-resolver` suites). Commits: `92cb769fec` test, `0c79053050` fix with `Test-Change` trailer.
- M2 (no leaf cause): deploy-core `capture waits for the current document load` — narrow retry green: `check fix-m2-retry: 0`. Marked inconsistent; rejected-run log `check-verify-1793229353061-2763844.log` kept beside the retry log.

`akrogon verify` on committed head `0c7905305`: green (includes hooks typecheck and full check suite). The fix commit was then amended to add the frozen-guard `Test-Change` trailer for the resolver source (content unchanged, head `db42b3e25`); verify reused receipt `c1bebb9c-760b-48a9-baa4-26ed9cf7b39d` for identical tree `8362379f4bfabd94e8b03b6cebb1de94c75cc553`.

## 2026-10-29 check.fix round 2: M3 repaired

B's second merge attempt rejected `framework:verify` on top `b8bcda902` (base `23b07e52c`).

- M3 (leaf-caused): `receiving-contract-draft` required-key census — `deployment-prep` manifests declare `workspace` as variant-required, so the `cli_arg` `resolved_fields` entry listed a declared key outside admission's required set. Reproduced `check fix-m3-red: 1`. Fix: emit `cli_arg` provenance only when the receiving manifest does not declare `workspace` at all (amended into `febc0867c`); a test-helper change was tried and reverted since manifest-declared keys belong to the manifest pass. Green: `check fix-m3-green2: 0` (366 pass across `receiving-contract-draft`, `phase-capture`, `handoff-resolver`).
- M2 (recurred, still no leaf cause): deploy-core capture test — narrow retry green again: `check fix-m2-retry2: 0`. Inconsistent (3 green narrow runs vs 2 red merge-suite runs); logs kept.

`akrogon verify` on committed head `febc0867c37dae64d41d474d19413a9f4982ab97`: green. No product source changed in round 2 beyond the gated emit in `handoff-resolver.ts`.

## 2026-10-29 check.fix round 3: M2 root-caused and repaired

B's third merge attempt rejected `framework:verify` on top `2eda27df0` (base `1b33953b6`) with M2 red a third time; the known-red gate's reused base run had the case green. M2 was not a leaf-code defect but it was a real defect gating this leaf's merge: `captureSite`'s `settle()` proved quiet with a single renderer round-trip (`page.evaluate(setTimeout 0)`), while `requestWillBeSent` rides a different CDP emitter and can arrive after that response under merge-level parallelism. The visit then ended and the next width's `goto` aborted the untracked `/loaded.txt` request — `requestfailed`, no record, `record?.sha256` undefined. The sibling failure in this pass's local `framework:verify` run (`capture fails its settle bound ... load-blocking request` with an empty pending list) is the same delayed-event family on the `load` event.

Reproduction: suite scope (`check fix-m2-suite: 0`, `check fix-m2-loaded: 0` under parallel hooks:selftest) stayed green; the real reproducer was the full `bun run framework:verify` run directly in the worktree — red on `capture fails its settle bound ...` before the fix, fully green after (recorded logs `/tmp` are per-run; the deploy-suite run-check evidence is `check fix-m2-deploy-suite: 0`, 575 pass).

Repair (commit `18d3e54b0`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`): `settle()` requires the quiet condition (`loaded && pending.size === 0`) to survive a bounded 100 ms real-time window across consecutive page tasks, catching a request event in flight at the first quiet observation. `Test-Change` trailer cites the merge rejections.

`akrogon verify` on committed head `18d3e54b0e924618b857ef76e975366f42392327`: green (receipt log `check-cheap-1793235580158-3174171.log`). `bun run framework:verify` on the same head exited 0 locally.

## Known limitations

None. All five criteria verified on the committed head; no unverified criteria, no operator blockers, no missing env values.

## 2026-10-29 B recheck verification record

Rejected merge run `52c72d93-5ce8-46b5-b72c-b52ce3c13a9b` ran `bun run framework:verify`, exit 1, on base `97157ecc4c3e17a52fdd63bed96601767fa6e06b` and head `99c537db5c2690153b24bd9c3645652431d5c112`. Its log is `implementation/check-verify-1793229353061-2763844.log`. M1 failed with `required input workspace has no draft/operator provenance`, expected true, received false. M2 failed with an undefined response SHA-256 in the current-document-load case.

A's rejected-head reproduction is retained in `implementation/check-fix-m1-red-1793229565506-3142997.log` (phase-capture: 3 pass, 1 fail). The added assertion is red in `implementation/check-fix-m1-assert-red-1793229619391-3161248.log`. A's successful combined run `implementation/check-fix-m1-green-1793229607839-3157822.log` predates that added assertion, so B does not use it as final proof for the changed test.

B reran these commands, after the configured locked setup, on base `97157ecc4c3e17a52fdd63bed96601767fa6e06b` and final head `db42b3e2565c3718fd7b213f643954f3f26c68ee`:

```text
bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts
bun test --isolate ./.claude/hooks/tests/phase-capture.test.ts
```

Both exit 0: 119 resolver tests (544 assertions) and 4 phase-capture tests pass, including the final provenance assertion, earlier overlay refusal and all five planned criteria. Evidence, read back with `akrogon log`:

```text
check recheck-b-current-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/draft-handoff-identity/implementation/check-recheck-b-current-proof-1793229728368-3199739.log
```

M2's narrow retry log `implementation/check-fix-m2-retry-1793229611965-3159464.log` is green (1 pass, 2 assertions), so the earlier browser failure is inconsistent, not a proven base red.

The configured leaf checks are green under receipt `c1bebb9c-760b-48a9-baa4-26ed9cf7b39d`, log `implementation/check-cheap-1793229643738-3163732.log`. B read the log and confirmed final HEAD has identical tree `8362379f4bfabd94e8b03b6cebb1de94c75cc553`. This is the configured `cheap` check, not a new full merge-suite result. A later merge attempt owns full integration verification.

## 2026-10-29 B recheck: round 2 verification record

Rejected command: `bun run framework:verify`, exit 1, run `ad854c0c-7902-4f3d-9dbb-57d65364b0d9`, base `23b07e52c4b941c41d7d2b60daaef98ebdbf305d`, head `b8bcda902aca91b5148f00421a0d56d5f132ea8d`. Log: `implementation/check-verify-1793231775268-313577.log`. M3's four deployment-prep cases expected `["deploy_action"]` but received `["deploy_action", "workspace"]`; M2 again received an undefined browser response SHA-256.

A reproduced M3 on the rejected head in `implementation/check-fix-m3-red-1793231956129-649686.log` (239 pass, 4 fail), then recorded 366 passing tests in `implementation/check-fix-m3-green2-1793232048703-720119.log` after the final gate change. The test-helper experiment was reverted and no existing test expectations differ from the rejected head.

B independently reran the following commands, after the configured locked setup, on the same base and repaired head `febc0867c37dae64d41d474d19413a9f4982ab97`:

```text
bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts
bun test --isolate ./.claude/hooks/tests/receiving-contract-draft.test.ts ./.claude/hooks/tests/phase-capture.test.ts
```

Both exit 0: 119 + 247 = 366 passing tests, including all four rejected census cases, the unchanged phase-capture provenance check and all five planned leaf criteria. Evidence read back through `akrogon log`:

```text
check review3-b-current-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/draft-handoff-identity/implementation/check-review3-b-current-proof-1793232199590-844413.log
```

Configured leaf checks are green on the repaired head under receipt `4ee5111f-a1e4-4a6c-b87e-70d80bdab43b`, log `implementation/check-cheap-1793232094222-735664.log`, tree `6cc5b4d83575007194ee87249cc560d56f95e5af`. B read the log. This receipt covers `cheap`, not a rerun of the full merge suite. M2's new narrow retry, `implementation/check-fix-m2-retry2-1793231977942-659126.log`, is green (1 pass, 2 assertions); full integration verification remains for merge.

## 2026-10-29 B recheck: round 3 verification record

Rejected merge command: `bun run framework:verify`, base `1b33953b6c43d71a01834760fe318a9506d3d5ff`, head `2eda27df0752e1cbe1d0a9aee72d0cedfb413093`. Original run `3cd27fad-9255-44fc-9214-5c835c785832` and unchanged-head retry `c4989dbd-feff-482a-98f8-b230ff9aa890` both exited 1 with only M2 failing. Logs: `implementation/check-verify-1793233500543-1384471.log` and `implementation/check-verify-1793233761076-1559658.log`. The underlying eleven-file deployment command completed with 574 pass / 1 fail: expected SHA-256 `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received undefined in the current-document-load case. The known-red comparison reused a passing run on the exact base, so no base-red acceptance is claimed.

Repaired head: `18d3e54b0e924618b857ef76e975366f42392327`, same base. A's retained post-repair deployment proof is `implementation/check-fix-m2-deploy-suite-1793235050253-2628013.log`: 575 tests across the same eleven deployment files pass, including M2, chained fetches and both hung-request cases. B read this log. This is the retained narrower-suite evidence, not proof from A's unkept local `framework:verify` runs. Those local full-suite claims are excluded from B's verification judgment.

B independently ran this focused regression command after locked setup on the repaired head:

```text
bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern "capture (waits for|fails its settle|records and finishes|enforces its settle)"
```

Result: exit 0, 6 pass, 23 assertions. Evidence read back through `akrogon log`:

```text
check review4-b-settlement-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/draft-handoff-identity/implementation/check-review4-b-settlement-proof-1793235795102-3333590.log
```

Configured leaf checks pass on the exact repaired head under receipt `9fffa08a-95f7-405a-a4eb-5dc2b3b6d9f2`, tree `0b93f593d5a80cadf1ab5a909806475f1b046e3c`, log `implementation/check-cheap-1793235580158-3174171.log`, read by B. These checks are `cheap`; full parallel integration verification remains for the next merge attempt.
