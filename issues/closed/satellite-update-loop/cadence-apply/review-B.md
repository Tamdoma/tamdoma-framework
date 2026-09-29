# Review B: cadence-apply

Base: `d72d70c2fe50b9c3add18a46d9d0731a4b35a96f`. Reviewed head: `79dc7328d`. Blind review; no peer contact. No `AREA.md` in the diff. No `issues/` paths on the branch.

## Verdict: fix

One wrong doc claim (F1). Everything else conforms to the plan, design exclusions, and live contracts.

## Fix

- F1 README stale ledger claim. `.claude/workspaces/seo/satellite-network/README.md`, Drip Cadence Contract: "The drip cadence engine is read-only against the ledger. Its wrapper is the only path that applies `drip_state` or `drip_last_run_ts` updates, and only after explicit operator apply." Wrong after this leaf: the engine commits one update cycle plus the drip patch through `updateNetworkLedger` under `--apply` on 0.4.0. Done-criterion evidence: brief criterion 1 (feature deleted "with docs") and criterion 5 (engine "writes one cycle through `openUpdateCycle`"). Repair: rewrite the sentence to the 0.4.0 commit / 0.3.0 patch-only behavior. This is the known doc-gate pattern (adjacent stale claim in the same edited block); no new lesson.

## Nits

- N1 Typed-empty doc precision. `subroutines/prep/load-site-pages.md` ("Missing sitemap, manifest, or page file hard-fails") and `subroutines/validation/preflight.md` ("Reject missing ... weave manifest, or page file") overstate strictness for typed-empty sites, which require the sitemap only per D2. Suggest one carve-out line in either doc. No behavioral impact.

## Accepted plan review flags (no finding)

- D9 members-only baseline scope: sound; zero-idea live sites join no cycle, so the literal "each processed live site" reading adds burden without safety.
- D7 handed-off exclusion, patch exclusion, and re-eligibility: matches brief criteria 5 and 8; re-eligibility stays plan L3 for the operator.
- D6 `article` default for non-partner types: placement belongs to content-batch.
- D18 sandbox seeding `workspace: seo` instead of an empty dir: mirrors production ("parent runs from seo"); real `.spec` guard asserted.
- Brief-5 cast revert to no-change: correct; cast preflight validates against the operator schema which still requires the keys (D19/L1).

## Verification evidence (reviewer-run)

- `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` → `drip fixture smoke: ok`; tree clean after the run.
- `validate-schemas.ts` → pass (4); `verify-shape.ts` → pass (19).
- Absence greps over the skill tree: `page_inventory`/`PageInventory`/`page-inventory`/`STALE_PAGE`/stale-flag/space-form `page inventory` all 0 (fixtures excluded); owned refs (paths test, handoff row) clean.
- Docs opened against behavior: SKILL.md (56-word description, seven check phrases, blueprint-grepped strings kept), quickref (flags, page source, `UPDATE_*` failures match the engine), admin SKILL (Bash `--apply`, D23 receipt, verbatim entry, skip rule, Skill ban; only ban lines mention Skill), subroutines, README.
- Tests vs AC8: T1-T12 each present with real-subprocess assertions plus hash-unchanged refusal proofs; T10c imports (not mocks) the real `applyCadenceCommit` and asserts order-independently; T6/T11 import workspace libs with explicit paths; no prose-wording tests.
- Base-red evidence confirmed on disk with matching content: `/tmp/base-lint.log`, `/tmp/base-cf.log`, `/tmp/base-enum.log` (each reproduced at clean base via stash); leaf-attributable core segments green per `/tmp/core-tail.log`, `/tmp/core-rest.log`, `/tmp/core-rest2.log`, `/tmp/hooks-verify.log`.
- AC9: literal full-chain `framework:verify:core` stays blocked by the three base-red failures above; not a leaf defect and unfixable within scope. All blocking checks attributable to this leaf pass.

## Scope check

Changed non-fixture files are exactly the plan set (skill tree, two hooks tests, README paragraph, admin skill). Untouched per D19/design exclusions: operator-config schema, examples, v1 blueprint rows, `page-inventory.schema.json`, plan-script/content-batch/phase-advance sources, `admin-satellite-republish`. No new dependencies; `cycle-commit.ts` was explicitly planned (D12).
