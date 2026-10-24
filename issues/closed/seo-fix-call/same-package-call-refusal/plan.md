# Plan: same-package-call-refusal

Debate was off (`debate: "no"`); this plan synthesizes the brief and locked
design directly. Design decisions 1–5 carry unchanged; the design's one open
question is answered at D1.

## Decisions

- **D1 — Re-pointed contract rows keep their ids.** The design asked whether
  `contracts:verify` requires a re-pointed row to keep its id or take a new
  one. Live evidence: `phase-contracts-coverage.ts` `checkUnknownPhases`
  validates only that `produced_by`/`consumed_by`/`blocks_at_target` name
  declared phases; `contracts-verify.ts:1173` enforces uniqueness of
  `failure_code` only. Row ids are opaque. The `seo-fix-call → url-indexing`
  handoff rows therefore keep id and failure_code (PCC-LBW-915,
  PCC-ECOM-037, PCC-NBW-037) with `produced_by` re-pointed to
  `seo-audit-call`, and the `seo-fix-call → seo-fix-call` return-gate rows
  (PCC-LBW-914, PCC-ECOM-036, PCC-NBW-036) are deleted.
- **D2 — The call-reference check reads `parseAllSelectablePhases` and maps
  every non-`resolved` result to `parse_failed`.** `EffectivePhasesResult`
  has three statuses: `resolved`, `unavailable`, `invalid-selection`.
  `parseAllSelectablePhases` selects every extension the blueprint offers,
  so `invalid-selection` cannot arise from selection (every offered id is
  selected); a blueprint with a broken manifest or unreadable frontmatter
  yields `unavailable`. Both non-resolved statuses report as `parse_failed`,
  matching the design's "`unavailable` result is reported as `parse_failed`".
  No `phase-actor.ts` change.
- **D3 — `same_package` fires on `target.workspace_package ===
  blueprint.workspace_package`.** `resolveBlueprint` returns
  `workspace_package` (`blueprint-resolution.ts:18`) and `ListedBlueprint`
  carries it for the caller, so no package string is parsed out of
  `qualified_name`. The check runs only after the target resolves;
  `not_found` stays the earlier exit. `same_package`, `bad_pattern`,
  `parallel_mix`, `non_manual` and `nested_call` can co-fire on one phase;
  no reason suppresses another.
- **D4 — Extension-inserted call phases are checked through composition, not
  per-extension bookkeeping.** `parseAllSelectablePhases` composes every
  offered extension's phases into the result via `composeEffectivePhases`
  (anchor: `after_phase`, insertion order follows `extension_ids`), so an
  extension call phase is checked against the `workspace_package` of each
  blueprint offering it. One extension offered by blueprints in different
  packages is checked once per offering blueprint automatically.
- **D5 — The `url-indexing` checkpoint presentation is each builder's "User
  Checkpoints" list item plus (local-business/national-brand) the "SEO Tail
  to URL Indexing" validation block.** Those are the only operator-facing
  `url-indexing` prose surfaces in the three files; ecommerce has no SEO
  Tail block (its handoff prose ends at analytics; verified by grep) so its
  presentation is the User Checkpoints item and the 6f table row only.
- **D6 — No `reconcileChecked`, `enter-blueprint.ts` or hook-state change.**
  A consumer parked at `seo-fix-call` hits `reconcileChecked`'s loud
  unknown-phase refusal, which the design carries as the intended Off-route
  behavior for consumer-repo operators.

## Read-first

- `.claude/hooks/infrastructure/phase-actor.ts` (`parseAllSelectablePhases`,
  `composeEffectivePhases`, `parseBlueprintPhases`, `normalizePhase`)
- `.claude/hooks/infrastructure/blueprint-resolution.ts` (`resolveBlueprint`,
  `workspace_package`)
- `.claude/hooks/infrastructure/extension-registry.ts`
  (`readExtensionRegistry`, manifest validation)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`
  (`armManualCheckpointGateForPhase`: gates arm on entry only for
  `skill: manual` + `checkpoint: true`)
- `.claude/workflow/scripts/contracts-verify.ts` +
  `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
  (`unknown-phase`, `unclassified-phase`, `duplicate-failure-code`)
- `.claude/hooks/tests/blueprint-call-refs.test.ts` (synthetic-workspace
  fixture style, `collectBlueprintCallRefErrors`)
- `.claude/hooks/tests/manual-phase-close.test.ts` (C5/C6 scenario harness)
- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`
  (`EXPECTED_CHECKPOINTS`)
- `.claude/hooks/tests/harness/temp-project-root.ts`
- `.claude/schemas/extension.schema.yaml` (synthetic extension fixture shape)
- `.claude/workflow/orchestrator/blueprint-call.md` (Drive/Abort rules)
- `.claude/workspaces/website/blueprints/{local-business-website,
  ecommerce-website,national-brand-website}.md` (frontmatter phase lists,
  phase tables, SEO Tail prose, Phase Contracts rows, User Checkpoints)
- `.claude/extensions/journey-strategy-buildout/extension.yaml` (the shipped
  cross-package extension call that must keep passing)

## Interfaces

- `collectBlueprintCallRefErrors()` in `blueprint-call-refs.test.ts` gains
  reason `'same_package'` in its `BlueprintCallRefError` union, reads phases
  via `parseAllSelectablePhases(blueprint.qualified_name)`, and checks
  `target.workspace_package !== blueprint.workspace_package` after
  `resolveBlueprint` succeeds.
- No interface changes in `phase-actor.ts`, `blueprint-resolution.ts`,
  `extension-registry.ts` or hook-state.
- Synthetic fixture additions in `blueprint-call-refs.test.ts`: an
  `extensionYaml(phaseBlock)` / `extensionMd` writer beside the existing
  `fixtureBlueprint`/`calleeBlueprint` helpers, plus `extension_points` in
  `fixtureBlueprint` frontmatter where a case needs it.

## Waves

Every unit below shares paths with another unit, so the run is serial-solo:
A implements the plan itself with no workers.

- **Unit 1 — Test expectations and the check harness.** Owns
  `.claude/hooks/tests/blueprint-call-refs.test.ts`,
  `.claude/hooks/tests/manual-phase-close.test.ts`,
  `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`. Lands first
  (already committed by the planner, red).
- **Unit 2 — Product edits.** Owns the three
  `.claude/workspaces/website/blueprints/*.md` files plus
  `.claude/workflow/orchestrator/blueprint-call.md`: remove `seo-fix-call`
  from frontmatter phase lists and phase tables, re-point handoff contract
  rows, delete return-gate rows, rewrite SEO Tail prose (local +
  national), drop the `seo-fix-call` User Checkpoints item, add the
  decision-4 text to the `url-indexing` item, and add the same-package
  paragraph to the runbook. Lands after Unit 1's committed red tests.

Serial-solo applies: every wave boundary is a real dependency (tests before
the product they prove), leaving one product unit whose files share the
same shipped-tree assertion — A implements the plan itself with no workers.

### Ecommerce row numbering note

The ecommerce phase table numbers rows (`6c`/`6d`/`6e`/`6f`). Design:
"later rows are renumbered only where the table numbers them." Removing the
6e row renumbers `| 6f | url-indexing |` to `| 6e | url-indexing |`, and
the two other "6f" references (deliverable-table row `| 6f | dev-index-urls
|`, checkpoint item "After Phase 6f (URL Indexing)") renumber to keep the
letter consistent with the table.

## Criterion-to-proof map

| # | Criterion | Proof observation | Proof command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | No phase invokes `website/technical-seo-fix`; `url-indexing` follows `seo-audit-call`; decline path reaches `url-indexing`; contract rows classify every kept phase | `contracts:verify` output: no `unknown-phase` (a surviving row referencing deleted `seo-fix-call`), no `unclassified-phase` (`url-indexing`/`seo-audit-offer`/`seo-audit-call` lose classification if rows are deleted rather than re-pointed); cadence test pins `url-indexing` in `EXPECTED_CHECKPOINTS` for the three builders; C6-decline scenario drives the live decline path to `url-indexing`. Catches: a stale contract row or a phase dropped without re-pointed handoffs, which would silently leave `url-indexing` unreachable or unclassified. | `bun run contracts:verify` plus `bun test ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts ./.claude/hooks/tests/manual-phase-close.test.ts` | minutes | any change to the three blueprint files or contract-table shape |
| 2 | Check refuses same-package target (blueprint phase + extension-inserted phase), cross-package passes, shipped tree passes | `bun test` on `blueprint-call-refs.test.ts`: new cases assert a `same_package` error for a fixture blueprint calling `<synthetic-package>/callee`, a `same_package` error for a fixture extension phase calling a blueprint in the offering blueprint's package, zero errors for the existing cross-package call case, and the production-tree test green. Deliberate break: shipped builders before this change (seo-fix-call is same-package) fail the production-tree test — observed red at plan time. Catches: a blueprint author re-adding a same-package call, which resets the caller's dispatch tuple and loses walk progress (issue #332). | `bun test ./.claude/hooks/tests/blueprint-call-refs.test.ts` | seconds | any change to call-reference logic, blueprint frontmatter or extension manifests |
| 3 | Approve after audit return / skip after abort / decline at offer each advance to `url-indexing`, no gate armed until indexing completes | `bun test` on `manual-phase-close.test.ts`: C5 (ecommerce) approves the restored `seo-audit-call` gate and expects `phase: url-indexing` and `getCheckpointGate()` null; C6-abort (local-business) skips the caller gate to `url-indexing` with the skipped outcome recorded; C6-decline (national-brand) skips offer then call to `url-indexing`. `armManualCheckpointGateForPhase` arms nothing for the non-manual `url-indexing`. Catches: any leftover manual gate at a removed phase, or an advance that lands anywhere but `url-indexing`. | `bun test ./.claude/hooks/tests/manual-phase-close.test.ts` | seconds | any change to blueprint phases, checkpoint arming or gate resolution |
| 4 | `blueprint-call.md` states the rule; each builder's `url-indexing` checkpoint text names `website/technical-seo-fix` next and `dev-index-urls` Direct Mode resubmit | Per-builder C8 case reads each shipped blueprint file's `url-indexing` User Checkpoints item and requires the fixed references `website/technical-seo-fix` and `dev-index-urls` Direct Mode. Catches: a builder checkpoint that forgets the follow-on walk instruction. The `blueprint-call.md` same-package statement itself is prose; its review is agent evidence recorded in `implementation/report.md` (review F1, 2026-10-21), not a wording assertion — wording-regex tests are rejected by the check-issue rules. | `bun test ./.claude/hooks/tests/manual-phase-close.test.ts` | seconds | any change to the builders' checkpoint lists; a `blueprint-call.md` wording change re-triggers agent review, not a test |

No whole-run `merge_checks` requirement beyond the brief: `checks` (`cheap`)
already runs `contracts:verify`, and `hooks:selftest` (in `framework:verify`)
runs the three test files. A names only the leaf's own proofs above.

## Plan-time test results (shown red)

Recorded from `akrogon run-check` output; the `check <label>: <exit> <path>`
lines below cite the kept logs.

- `check call-refs: 1 .../check-call-refs-1792588169398-1706547.log` —
  `bun test ./.claude/hooks/tests/blueprint-call-refs.test.ts` fails the
  production-tree test with exactly the three shipped `seo-fix-call`
  same-package errors (the deliberate break). Both new synthetic cases pass
  because the check itself was added with the tests: a fixture blueprint
  calling `<package>/callee` and a fixture extension inserting
  `ext-local-call` are each flagged `same_package`, and the existing
  cross-package case stays clean. (criterion 2)
- `check manual-close: 1 .../check-manual-close-1792588183324-1724078.log` —
  `bun test ./.claude/hooks/tests/manual-phase-close.test.ts` fails C5,
  C6-abort and C6-decline (each lands on `seo-fix-call`, expected
  `url-indexing`), and C8 for all three builders (checkpoint items do
  not name `website/technical-seo-fix` or `dev-index-urls` Direct Mode).
  A runbook wording-regex case was planned here and removed under review
  F1 (2026-10-21): prose wording is not executable evidence. (criteria 3, 4)
- `check cadence: 1 .../check-cadence-1792588190357-1738376.log` —
  `bun test ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`
  fails cadence: `EXPECTED_CHECKPOINTS` no longer lists `seo-fix-call` for
  the three builders while the shipped files still have it. Green when the
  product edits land. (criterion 1)
- `check contracts-verify: 0 .../check-contracts-verify-1792588195339-1745199.log` —
  `bun run contracts:verify` is green on the pre-change tree, as expected:
  its red state is the stale `produced_by: seo-fix-call` row after removal,
  which implementation sees until the rows are re-pointed. The criterion's
  proof is the green run after the edits.

## Open limitation (preserved)

Consumer walks parked at `seo-fix-call` when this syncs into a consumer repo
refuse loudly at reconcile (saved phase no longer exists). That is the
intended Off-route behavior; the consumer operator re-points the walk. This
leaf adds no migration.
