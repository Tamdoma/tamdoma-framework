# Implementation report: gate-approval-skill

Base: `96998448691a551a577187c5fa1bb36202e498c9` (AKROGON_BASE)
Committed head: `169b8e394e` on `gate-approval-skill`
Refresh: fetch + rebase at implement start — branch already current on
`origin/main`; prior and new base identical, prior head `bbc2d01be6` -> `169b8e394e`.

## Changed files and reasons

- `bbc2d01be6` (planning commit) — new test file
  `.claude/hooks/tests/checkpoint-approval-skill.test.ts` (criterion 1-2 proofs);
  cases added to `resolve-gate.test.ts` (criterion 3) and
  `validate-yaml-frontmatter.test.ts` (criterion 5).
- `22c8fe914c` (W1U1 worker `36879316`, cherry-picked) —
  `.claude/schemas/blueprint.schema.yaml` `1.0.3`->`1.0.4` + `approval_skill`
  item field (`always_check_type`, string, name pattern); `validate-yaml-frontmatter.ts`
  `SchemaItemFieldRules.always_check_type` + pre-legacy refusal; `satellite-network-v2.md`
  `_schema_version: "1.0.4"` + `approval_skill: admin-satellite-approve`;
  doc lines in `phase-lifecycle.md`, `interaction-checkpoints.md`, `invoke-contract.md`.
- `52dbb789d` (A, Test-Change correction) — `validate-yaml-frontmatter.test.ts`
  fixture pins `1.0.3`->`1.0.4`: the schema bump reclassified them as legacy and
  skipped the extension_points/project_binding refusals they assert (precedent
  ff57722f3b). Cited source: the schema version bump itself.
- `169b8e394e` (W1U2 worker `3743df65`, cherry-picked) —
  `phase-actor.ts` `ParsedPhase.approval_skill` + `normalizePhase`;
  `hook-state-core.ts` `CheckpointGateState.approval_skill`;
  `hook-state-checkpoint.ts` copies at `setCheckpointGate` (new `approvalSkill`
  param), `armManualCheckpointGateForPhase`, `transientSkipTarget`;
  `posttool-core.ts` copy at the completion-time record; `userprompt-controls.ts`
  `checkpoint-approval-skill-blocked` refusals in `handleCheckpoint` (approve,
  before `deliverableRefusal`) and `handleCheckpointOverride` (skip, on the
  persisted-or-transient target, before `deliverableRefusal`).

## Commands run and results

Worker-reported (on worker worktrees): U1 `check blueprint-pin: 0`;
U2 `check approval-skill-tests: 0`, `check checkpoint-skip-tests: 0`,
`check resolve-gate-tests: 0`, `check hooks-typecheck: 0`
(logs under this folder, `check-*-1793516*.log`).

A-run on the integrated head `169b8e394e`:

- `bun test ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts` ->
  `check frontmatter-tests: 0 .../check-frontmatter-tests-1793516735686-1270673.log`
  (20/20 pass, all four approval_skill cases green; ~1s).
- `bun test --timeout=60000 ./.claude/hooks/tests/checkpoint-approval-skill.test.ts` ->
  `check approval-skill-tests: 0 .../check-approval-skill-tests-1793516758535-1296703.log`
  (5/5 pass; criterion 1: Approve/A/approved. refused naming
  admin-satellite-approve, gate armed, state.md byte-identical; criterion 2:
  armed + unrun transient skip refused the same way; ~1s).
- `bun test --timeout=120000 ./.claude/hooks/tests/checkpoint-skip.test.ts` ->
  `check checkpoint-skip-tests: 0 .../check-checkpoint-skip-tests-1793516763479-1299824.log`
  (15/15 pass; criterion 4 preserved; ~2s).
- `bun test --timeout=120000 ./.claude/hooks/tests/resolve-gate.test.ts` ->
  `check resolve-gate-tests: 0 .../check-resolve-gate-tests-1793516765625-1301995.log`
  (22/22 pass; criterion 3: owning skill resolves the approval_skill gate,
  records caps, advances to per-site-domain-purchase; ~2s).
- `akrogon verify` on committed head `169b8e394e`: **green**
  (`verify leaf 169b8e394e4433b9349c215f95f2ebf532314554: green`; runs all
  `checks` including `test:schema-version-bumps` on a fresh checkout; minutes).

## Done-criteria

1. Generic approve refused on armed approval_skill gate — proven by
   `checkpoint-approval-skill.test.ts` (3 prompt aliases x armed gate), command above.
2. Skip refused, persisted + transient — proven by the same file (2 cases).
3. `admin-satellite-approve` resolves — proven by `resolve-gate.test.ts` new case.
4. Fieldless gate still approves — proven by `checkpoint-skip.test.ts` existing cases.
5. Non-string `approval_skill` refused — proven by `validate-yaml-frontmatter.test.ts`
   cases at unpinned/legacy/current `_schema_version` (the legacy case exists
   because `always_check_type` refuses before the `isLegacy` early return).

## Deviations from plan

- Plan D6/D7 interplay: bumping the schema made the validation test's `1.0.3`
  fixture pins legacy, breaking 4 pre-existing refusal cases. Corrected under the
  locked-test expectation rule (`Test-Change` on `52dbb789d`): repinned fixtures
  to `1.0.4`, matching precedent `ff57722f3b`. No expectation changed.
- Worker U2 could not run criterion 1 green standalone (its worktree lacked the
  sibling blueprint field); it verified green with the line added temporarily,
  reverted it, and A verified the integrated head green.

## Known limitations

- L1 (from plan): `always_check_type` applies only to fields that opt in; other
  phase fields' type checks still skip for legacy-pinned blueprints.
- L2 (from plan): the refusal names the owning skill but does not inject its
  arguments; the operator runs `/admin-satellite-approve` per skill docs.
- posttool-armed `approval_skill` copy is exercised by code inspection and the
  typechecked record shape, not by a dedicated end-to-end case (plan's noted
  residual risk).

## Unverified criteria

None. All five done-criteria have green proof on the committed head.

## check.fix pass (rejected merge repair)

Rejected merge evidence (B, attempt 84905df8): tested head `186e765958` on
rebase target `4256d3ca`; `bun run framework:verify` exit 1
(`check verify: 1 .../check-verify-1793520033990-3131469.log`).

F1 (direct cause in this leaf's diff): `phase-decomposition-rules.test.ts`
carried eight `_schema_version: "1.0.3"` fixture pins made legacy by the
1.0.4 bump; validator early-returned before the refusal checks. Reproduced
red on the rejected head — `check phase-decomposition-tests: 1
.../check-phase-decomposition-tests-1793520195671-3367736.log` (5 fail:
cases 10,11,12,13,16). Repaired by repinning all eight fixtures to 1.0.4,
commit `90d239b1a` with `Test-Change` trailer citing the schema bump and the
`ff57722f3b` precedent — same mechanism as the earlier frontmatter repin.
Green rerun: `check phase-decomposition-tests: 0
.../check-phase-decomposition-tests-1793520201818-3377233.log` (15/15).

F2 (no cause in this leaf's diff): `test:satellite-update-discard` red on the
real clock — fixture `FIXTURE_NOW = '2026-10-01'` aged past the 30-day
`audit_evidence_ttl_days`; approval throws SATELLITE_APPROVAL_STALE_AUDIT
before the asserted branch. Reproduced red on head, retried once (same 4
fails): `check satellite-discard-approval-tests: 1 .../-1793520213405-3384667.log`,
`...-1793520220398-3398847.log`. Proven base red: identical 4 failures on
`4256d3ca` via base worktree — `check satellite-discard-approval-tests-base: 1
.../check-satellite-discard-approval-tests-base-1793520280410-3473932.log`.
Filed as lifecycle filing: https://github.com/Tamdoma/tamdoma-framework/issues/521.
Not repaired here — outside this leaf's contract and ownership.

Proof on the committed head `90d239b1a`: `akrogon verify --known-red` green —
every red `checks` command covered by an identical base red (F1's file sits
under `hooks:selftest`; the repair itself turned it green, so the full suite
ran clean on head). F2 sits outside `checks` (merge-scope command) and is
covered by the base reproduction + filed issue above.

Fetch/rebase state: `origin/main` = `4256d3ca` (merge target); `AKROGON_BASE`
= `4256d3ca732e2a2ffdf89e0d013c4a5c304f4be3`; branch ahead 5, clean.
Base worktree used for the F2 base run was removed after use.

## check.fix pass 2 (rejected merge dc92dccb)

Rejected merge evidence (B, attempt dc92dccb): rebased range
`49217fd2..a089ff6a` (all five commits range-diff `=` unchanged); merge
verify run c02bc26c exit 1, unchanged-head retry ceb9f456 exit 1, and
`verify --attempt dc92dccb --known-red` exit 1 — F2's four names all red on
compared base `49217fd2` (run 2aa65ca1), F3 uncovered
(`check verify: 1 .../check-verify-1793523380175-854105.log`).

F3 (`test:cf-workers-deploy`, `deploy-core.test.ts` capture settle-bound,
2336 > 1800 on the loaded retry, 552ms on base) has no cause in this leaf's
diff (approval_skill touches no deploy/capture path). Retried the narrowest
command on the rejected head — `check capture-settle-bound: 0
.../check-capture-settle-bound-1793523507733-1037605.log` — 565ms, green.
Judgment: `inconsistent` — suite-load timing flake, not a product defect;
red source E14 `check verify: 1 .../check-verify-1793523054203-668310.log`.
Per the filed-base-red rule an inconsistent retry is not filed.

F2 stays covered: the merge attempt's own base run at `49217fd2` reproduced
the same four expired-TTL failures; #521 remains the filed record.

Fetch/rebase: `origin/main` = `49217fd2`; `AKROGON_BASE` =
`49217fd227e9d045edc986e0b3de13a146c63a54`; branch already on that base
ahead 5, clean — the merge slot's applied rebase stood.

Proof on committed head `a089ff6a`: `akrogon verify` green (fresh tree
receipt required after the rebase; `bun run framework:cheap` all green,
including `hooks:selftest` running the repinned phase-decomposition cases).
