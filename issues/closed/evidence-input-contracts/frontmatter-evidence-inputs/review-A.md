# Review A: frontmatter-evidence-inputs

Base: 1b033431059ad5a9fb4ff483c9bf68164ba5acec
Reviewed head: 066351cd3 (178 files, +6939/−114)

## Verification evidence (run by A)

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 274 pass, 0 fail
- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` — 55 pass, 0 fail
- `bun run skills:scan` — exit 0 (compliant=79, shape_findings=0)
- `bun run hooks:selftest` — 1338 pass, 0 fail
- `bun run hooks:parity` — 13 pass, 0 fail; `bun run contracts:verify` — ok (pre-existing `outputs_written` warnings on untouched test-audit-backlink-portfolio files)
- `git diff --stat -- .claude/workflow/skill-dependencies.yaml` — `last_updated` only (criterion 6)
- Review tables cover all 495 subroutine files (verified by diffing table paths against `find` output — zero missing)
- No `AREA.md` files in the diff; area check vacuous

## Criteria check

1. `proper-noun-consistency.md` declares all three keys; `writing`-route handoff without `proper_noun_evidence_path` fails `Missing required input`; single-entry manifest lists all three — met.
2. Table-driven single-entry test (168 rows) + `writing`-route union test — met.
3. Variant hold/tolerant tests present on live `dev-cf-workers-deploy` prep route (plan suggested a `test-route-fixture`; live skill is functionally equivalent and stronger) — met.
4. Report lists every reviewed file with declared keys + rationale — met (495/495).
5. `subroutine_input_shape` blocking rule + fixture tests + shipped-set descriptions — met.
6. `skill-dependencies.yaml` generated-only diff — met.
7. `skills:scan`, `hooks:selftest` exit 0 — met.

## Findings

N1 (Nit): ~10 unrouted `admin-satellite-network-decommission` connector/finalize subroutines (`retire-domain`, `update-ledger`, `deploy-link-removed`, `post-snapshot`, etc.) are recorded `none` with rationale "Reads no path inputs", but their Required-Inputs tables list `path` rows (`purchase_log_path`, `ledger_path`, `snapshot_path`, `link_plan_path`). The `none` outcome is defensible — these entries are unrouted, their paths derive from `network_root` declared on the routed phase entries, and the plan's open limitation accepts undeclared-read invisibility — but the rationale is factually wrong and understates what was reviewed. Report accuracy only; no validation behavior changes.

## Notes for the record

- The replacement-semantics repair (subroutine `inputs:` blocks carry the complete contract for their entry) is correct: `loadSubroutineInputs(...) || skillManifest` replaces per entry, and the repaired blocks preserve `deploy_action`/`deploy_mode` selectors, variant slices, `path_class`, `values`, and script-read inputs. Verified on `dev-cf-workers-deploy` (emit-deploy-config/bring-up/go-live) and `dev-cf-pages-deploy` (per-site `path_class` restored).
- `site_url`→`project_name` assertion change in `handoff-resolver.test.ts` is cosmetic; `site_url` remains required in the block.
- `business_data_path` correctly stays `optional` in `whole-skill-default` (doc reads it only when present); test handoffs were updated to list it in `verified_inputs`, matching the supplied-path-must-be-verified rule.

## Verdict

nits — one report-accuracy nit (N1); no functional defects; all done-criteria and blocking checks pass.

## Re-check after check.fix (fix-1, head 67b0a4ffa)

Inspected only the repair diff (066351cd3 → 67b0a4ffa): `execution_plan_path` removed from `remediation-coverage.md` `inputs.required` and from the `LEAF_DECLARED_INPUTS` row.

- B's F1 confirmed and correctly repaired: the doc reads `execution_plan_path` from `phase_handoff.inputs` (the apply-phase handoff, per `technical-seo-fix.md:95,106,141`), not the test-verify handoff; requiring it on the `remediation` route blocked every dispatch. Removal is the right fix.
- No defect introduced by the repair; the block still carries `phase_handoff_path` required + `previous_phase_handoff_path` optional.
- Rerun: `validate-handoff-schema` 274/0, `scan-skill-shape` 55/0, `skills:scan` exit 0.

Earlier N1 stands. Verdict unchanged: **nits**.

## Merge-phase integration failure (rebase onto origin/main @ 1fa86f5f9)

Rebase conflict in `scan-skill-shape.test.ts` (both sides added T44–T46) resolved by keeping all tests, ours renumbered T48–T50. Then `hooks:selftest` went red:

```
(fail) input-manifest-vocabulary > present non-integer optional inputs retain legacy non-blocking semantics
error: Optional path/string inputs should not enter required validation:
  Input path "ia_path" references non-existent file: .spec/_test-input-manifest-vocabulary/missing-ia.md
```

Diagnosis: our leaf declared `ia_path` flat `required` in `test-audit-technical-seo/subroutines/phases/whole-skill-planning.md`, but the skill manifest gates it behind `variants[scope=planning].required`. On the `default` route (all four phase entries carry blocks) the flat declaration makes `ia_path` required for every scope, breaking `scope: 'setup'` handoffs. Sibling leaf `forward-path-exemption` (b170f9088) narrowed the existence exemption to exact `deliverable_dir` equality, exposing the defect — pre-rebase it passed only via the over-broad exemption.

Repair applied in worktree (uncommitted, for B to verify/commit): `whole-skill-planning.md` now declares `scope` required + `ia_path` under `variants[scope=planning].required`. `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 280 pass, 0 fail. A scripted sweep found no other variant-gated key flattened to flat required among routed modified subroutines.

## Re-check after check.fix round 2 (head ba6ca13b9)

Inspected the repair diff (235e95c63 → ba6ca13b9): `whole-skill-planning.md` gates `ia_path` behind `variants[scope=planning].required` with `scope` required (2941bb3e3), and B updated the `LEAF_DECLARED_INPUTS` row to match (ba6ca13b9).

- F1-equivalent merge defect confirmed repaired: `scope: 'setup'` handoffs no longer require `ia_path`; `scope: 'planning'` still does. The table row now asserts the variant placement, so a regression to flat-required fails the test.
- No defect introduced by the repair.
- Rerun: `validate-handoff-schema` 280/0, `scan-skill-shape` 59/0, `skills:scan` exit 0, `hooks:selftest` 1382/0.

Earlier N1 stands. Verdict: **nits**.

## Merge record

- Rebased onto origin/main three times (main moved during merge); conflicts: `scan-skill-shape.test.ts` T44–T46 numbering (kept all, ours renumbered T48–T50).
- Post-rebase checks green each round: `hooks:parity` 13/0, `contracts:verify` ok, `hooks:selftest` 1386/0.
- Pushed `7ffad08ea` to `origin/main` fast-forward; ancestry confirmed via `git merge-base --is-ancestor`.
- `akrogon phase merged` → `moved merged`, `issue complete evidence-input-contracts`.
- Broadcast sent to DISCORD_WEBHOOK_URL_1 and DISCORD_WEBHOOK_URL_2 — both delivered.
