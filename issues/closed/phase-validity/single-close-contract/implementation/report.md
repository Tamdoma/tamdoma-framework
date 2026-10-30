# Implementation report: single-close-contract

## Outcome

A composed effective phase list holding a phase with `parallelizable: true` and `repairs_with` now resolves to `invalid-selection` with a `phase-conflict` failure naming the phase and both flags; the two shipped `development-render-verify` declarations keep `repairs_with` only; the unreachable `needsGate && needsManifest` close branch in `advance-phase.ts` is deleted. All four done-criteria proven green on head `e113bbf0b5`.

Base: `dbeb9a1de9` (origin/main after refresh; refresh moved the leaf's earlier base `4561e7959c`-era HEAD onto `dbeb9a1de9`, no conflicts). Committed head: `e113bbf0b519efccddf4ec2c39f29518a69f09dc`.

## Changed files and reasons

- `.claude/hooks/infrastructure/phase-actor.ts` (worker u1, commit `772d3dbd63` cherry-picked from `d61a9b32`): `InvalidSelectionFailure.reason` widened with `'phase-conflict'` plus optional `flags`; `composeEffectivePhases` scans the composed list after insertions and returns `invalid-selection` with one conflict entry per dual phase; `formatInvalidSelection` gains the `phase-conflict` arm printing `<phase> (phase-conflict: declares parallelizable and repairs_with)`; the `Invalid extension selection` prefix is unchanged.
- `.claude/workspaces/website/blueprints/national-brand-website.md` and `ecommerce-website.md` (worker u2, commit `a0e94240dc` from `ded811fe`): the single `parallelizable: true` line removed from each `development-render-verify` block.
- `.claude/schemas/blueprint.schema.yaml` (u2): mutual-exclusion sentence on `parallelizable` and `repairs_with` descriptions; `version` `1.0.2` → `1.0.3`.
- `.claude/workflow/scripts/advance-phase.ts` (worker u3, commit `e113bbf0b5` from `d148d434`): `needsGate && needsManifest` refusal deleted (unreachable after the compose refusal); `checkManifestRule` zero-units comment reworded — the branch serves any record carrying no unit obligations, proven by the non-dual `test-adv-par` `units` phase.
- Tests (planned, committed at `204517fc33` before product code): `phase-actor.test.ts` compose-refusal case; `phase-advance-decisions.test.ts` decide-refusal case, national-brand gate-close advance, and deletion of the two deliberate dual-close tests; `blueprint-checkpoint-cadence.test.ts` live-tree sweep plus flag assertions.

## Proof results

Each proof ran on committed head `e113bbf0b5` after the refresh (proof commands from plan.md, all sized seconds):

- C1 compose + decide refusal: `check c1-actor: 0 .../check-c1-actor-1793266060664-3305462.log` (39 pass), `check c13-advance: 0 .../check-c13-advance-1793266061487-3306379.log` (109 pass) — `invalid-selection` with `d1`, `parallelizable`, `repairs_with` in the message.
- C2 shipped-tree sweep: `check c2-cadence: 0 .../check-c2-cadence-1793266061736-3307599.log` (9 pass) — every blueprint resolves; both render-verify phases declare `repairs_with: dev-assemble-batch` and `parallelizable: false`.
- C3 national-brand gate close: same `check c13-advance` log — `decide` advances `development-render-verify` → `seo-validation` on the bound empty `repairs.json` without `--manifest`; base red was `phase development-render-verify is also parallelizable: pass --manifest <path>`.
- C4 regression guards: same `check c13-advance` log — manifest-coverage and gate-envelope refusals unchanged.

Worker-targeted reruns after each cherry-pick: `check u1-verify: 0 .../check-u1-verify-1793265940908-3169559.log`, `check u2-verify: 0 .../check-u2-verify-1793265943143-3169935.log`, `check u3-verify: 0 .../check-u3-verify-1793266050835-3292896.log`.

`akrogon verify` on `e113bbf0b5`: **green** (full output: verify leaf `e113bbf0b519efccddf4ec2c39f29518a69f09dc: green`).

Typecheck: `check u1-typecheck: 0`, `check u3-typecheck: 0` (`bun run hooks:typecheck`).

## Worker returns

- u1 (`/home/ivan/.akrogon/worktrees/framework/single-close-contract-u1`, removed): phase-actor edit only; tests 39/39 green; noted `ponytail.md` was not at a path it checked — no content impact.
- u2 (`...-u2`, removed): exactly one removed line per blueprint plus schema description/version; cadence test 9/9 green; schema-producer gate left to A (covered green inside `akrogon verify`'s cheap stage).
- u3 (`...-u3`, removed): branch deleted; file green before and after; noted test count is 109 not the brief's 108 — no consequence.

## Commands run

- `git fetch origin` + `git rebase origin/main` — clean, 4 commits ahead.
- `akrogon run-check` labels: `u1-tests`, `u1-typecheck`, `u1-verify`, `u2-tests`, `u2-diff`, `u2-verify`, `u3-tests`, `u3-typecheck`, `u3-verify`, `c1-actor`, `c13-advance`, `c2-cadence` — all exit 0 (logs under `implementation/`).
- `akrogon verify` — green, exit 0.

## Known limitations / unverified criteria

- None. Plan deviation worth noting for review: D3 keeps the `Invalid extension selection` prefix unchanged rather than renaming it — five existing assertions across four test files pin the literal, so the phase-conflict detail string alone carries the new wording. `plan.md` records this correction.

## check.fix round (2026-10-29)

B's `check.repair` handed F1 to A: criterion 4's wrong-`gate_handoff_id` envelope refusal had no regression case — replacing `envelope.gate_handoff_id === latest.handoff.id` with `if (true)` passed all existing tests. Under the missing-case exception A added one test on the named runner and helpers (`seedRecord` + `writeRepairs` + `runDecide`, file `phase-advance-decisions.test.ts`): seed a completed gate at `reportDir`, write a valid empty `repairs.json` there bound to `h-not-this-gate`, close with the real handoff, assert `refused` + `no repairs.json bound to gate handoff`.

Deliberate break proof: with the binding check replaced by `if (true)`, the file ran 109 pass / 1 fail — only the new case (`check f1-red: 1 .../check-f1-red-1793266455849-3441890.log`); after restore, 110 pass / 0 fail (`check f1-green: 0 .../check-f1-green-1793266459383-3442764.log`). Committed alone as `87bb0b4b9` with a `Test-Change:` trailer citing criterion C4 / review-B F1.

Refresh: prior base `dbeb9a1de9`, prior reviewed head `e113bbf0b519efccddf4ec2c39f29518a69f09dc`; rebased onto `06df22700d` (main advanced 4 commits, clean rebase — upstream touched `advance-phase.ts` by 1 line and `phase-advance-decisions.test.ts` +70, no conflicts). Handed-off base `06df22700d`, head `4395fc3b22f6e77db55e220368cf90aa5fec1a2d`.

Rerun on handed-off head (inputs changed by rebase + new test): `check r1-actor: 0 .../check-r1-actor-1793266473181-3443911.log` (39), `check r13-advance: 0 .../check-r13-advance-1793266473518-3443998.log` (112 — upstream added 2 tests), `check r2-cadence: 0 .../check-r2-cadence-1793266473677-3444081.log` (9). `akrogon verify` on `4395fc3b22`: green.

- Before repair: `e113bbf0b5` → after repair: `4395fc3b22`.

## check.fix round 2 (2026-10-29) — F2 after rejected merge

Merge attempt `08f3597b-3b58-48ba-88f3-87ff3044ddb0` was rejected: `bun run framework:verify` exit 1, `hooks:selftest` 9 failures. Cause: this leaf's `blueprint.schema.yaml` bump 1.0.2 → 1.0.3 left fixtures in `phase-decomposition-rules.test.ts` (8 pins) and `validate-yaml-frontmatter.test.ts` (7 pins) declaring `_schema_version: "1.0.2"`, which `validate-yaml-frontmatter.ts`'s `isLegacy` early return routes around the required-field/cross-field checks those cases exist to assert — expected refusals became allowed.

Rejected run: `5b39435c-9061-42fa-ae2e-b956be0a4c00`; rejected base `06df22700d`, rejected head `4395fc3b22`, receipt `check-verify-1793266817180-3472580.log`.

Repair (A, test-fixture correction exception): all 15 fixture pins moved 1.0.2 → 1.0.3; the `versions` array's pin follows automatically so it covers unpinned, pinned-legacy `1.0.1` and current `1.0.3`. No assertion weakened; shipped blueprints stay at their declared `1.0.0` pin (legacy by design). Commit `7508d5b10` with `Test-Change:` trailers citing review-B F2.

Reproducer command (narrowest failing command per the handoff):
- Red on `4395fc3b22` before repair: `check f2-red: 1 .../check-f2-red-1793266990750-3683354.log` — same 9 tests B logged.
- Green on `7508d5b10` after repair: `check f2-green: 0 .../check-f2-green-1793267025460-3731680.log` — 31 pass, 0 fail.
- Command both runs: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-decomposition-rules.test.ts ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts`.

Refresh: base unchanged at `06df22700d` (fetch showed no new main commits). Handed-off head `7508d5b10b5434c25de41067fe273ff68ab2a31a`.

Criterion proofs rerun on the head (test inputs changed): `check rr1-actor: 0` (39), `check rr13-advance: 0` (112), `check rr2-cadence: 0` (9). `akrogon verify` on `7508d5b10`: green. `merge_checks` not run — merge verifies the rebased top itself.
