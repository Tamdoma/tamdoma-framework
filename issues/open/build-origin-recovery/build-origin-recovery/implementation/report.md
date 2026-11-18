# Implementation report: build-origin-recovery

Serial-solo run (one unit per wave per plan.md). A implemented U2 directly;
U1 tests were committed at plan.synthesis.

## Base and head

- Base (AKROGON_BASE): `d5f0d61912e57cb0bae0419b0f3802f0bcc23345` (origin/main
  at implement start; branch rebased from `9ed11cb` → `d5f0d61`, clean rebase).
- Head: `36f9bb77abeb42644bb236db58e2c31c30a58fec`.
- Branch commits:
  - `4e251a60` test: build-origin-recovery dist_root refusal criteria
    (fail-first) — `Test-Change:` trailer, committed at plan.synthesis.
  - `36f9bb77` fix: build-origin-recovery missing-record refusal names the repair.

## Changed files

- `.claude/hooks/infrastructure/verification-gates.ts` (D1): the `record ===
  null` branch of `resolveGateDistRootUncached` now refuses `has no
  .build-published.json record. The build-origin integration writes it when a
  build finishes; install kit/README.md "Existing-site canonical repair"
  step 3 if missing, then rebuild`. Stale-record branch untouched (D2).
- `.claude/skills/dev-build-astro/kit/README.md` (D3): `Existing-site
  canonical repair` step 3 states the integration writes the build record
  gates read when a build finishes and names the `GATE_DIST_ROOT_FOREIGN_BUILD`
  refusal; step 4 field list gains `format`, `trailing_slash`, `csp` matching
  `pattern-build-origin.cjs`.

## Implementation notes (plan.md updated)

- The C3 deliberate break was recorded as `>=` (same-ms `built_at ==
  opened_at` refused), not the `>` inversion the plan prose first named — a
  same-ms tie is not a deterministic break. plan.md C3 line corrected.
- Message punctuation is periods, not the plan sketch's em-dash; assertions
  test tokens, not prose.

## Proofs (criteria 1-3, one command proves all)

`bun test --isolate ./.claude/hooks/tests/verification-gates.test.ts`
on `36f9bb77` — 41 pass, 0 fail.

- C1 → 'missing build record refuses naming the record, the install repair
  and a rebuild' (was red at head, `check plan-red-tests: 1`,
  `check-plan-red-tests-1794993552768-3411565.log`) plus 'the kit repair
  section the refusal names exists and lists the written fields' (red at head).
- C2 → 'a build record predating the dispatch window refuses without the
  install step' (deliberate break red at `check plan-break-stale: 1`,
  `check-plan-break-stale-1794993570316-3416097.log`).
- C3 → 'a record written by pattern-build-origin astro:build:done inside the
  window binds dist_root' (deliberate break red at `check plan-break-window:
  1`, `check-plan-break-window-1794995889064-452494.log`).

## Commands run

- `akrogon run-check --name impl-criteria -- bun test --isolate ./.claude/hooks/tests/verification-gates.test.ts`
  → `check impl-criteria: 0` `implementation/check-impl-criteria-1794995987431-577373.log` (seconds).
- `akrogon run-check --name impl-sibling -- bun test --isolate ./.claude/hooks/tests/gate-route-binding.test.ts ./.claude/hooks/tests/gate-route-binding-live-list.test.ts ./.claude/hooks/tests/gate-route-binding-replay.test.ts`
  → `check impl-sibling: 0` `implementation/check-impl-sibling-1794995991958-579799.log`
  (sibling files exercising the same function; seconds).
- `akrogon run-check --name impl-typecheck -- bun run hooks:typecheck`
  → `check impl-typecheck: 0` `implementation/check-impl-typecheck-1794996006198-582270.log` (seconds).
- `akrogon verify` on `36f9bb77` → `verify leaf 36f9bb77…: green`;
  run `55a6c25b-65aa-4e0c-9062-444debd038d4`, `cheap` exit 0,
  `implementation/check-cheap-1794996048317-603939.log` (minutes; the
  configured check that covers the hook selftests).

## Limitations / unverified

None. All three done-criteria proven green on the committed head; no paid,
live or credentialed operations used. The `>`/`>=` break note above is the
only deviation from plan prose and is recorded.
