# Promotion layout

## Question
Q1. Writers move to one root layout, or promotion maps canonical source paths to the flat nine-file destination?
Q2. Run directory derived from the manifest path, or stored as `run_root` in the manifest?

### Carries
- [run-identity-binding](../../audit-dispatch-contracts/forks/run-identity-binding.md) Taken 1a: handoffs carry `site_slug` and `run_id`, paths `seo/[site_slug]/backlink-pulls/[run_id]/...`; any stored run_root must be derived from that identity, never chosen separately.
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)
- [phase-outcomes](../../phase-outcomes/CHART.md) owns unit-outcome semantics; its files must coexist

## Findings
- Promotion expects diff.json, link-grades.json, toxic-links-summary.json at run root `promote-deliverable.md:53-55`, `:73`; writers put them in `analysis/` and `raw/` `diff-vs-prior-run.md:25`, `ahrefs-spam-signals.md:18`, `toxicity-tiering.md:25` (A,B).
- Setup manifest omits `run_root` `whole-skill-setup.md:84`; promotion reads it `promote-deliverable.md:41`, `:72` (A,B).
- unit-outcomes store and lock sit beside the manifest `_shared/scripts/unit-outcomes.ts:120`, `:540`, tripping the unknown-artifact check `promote-deliverable.md:60-66`, `:80` (A,B).
- B prefers an explicit source-to-destination map and deriving the run directory from the manifest path; keep exactly nine promoted artifacts, bookkeeping classified separately, never ignore all `analysis/**` (B).
- Interruption must not leave a mixed pack `promote-deliverable.md:77`, `:85` (B).
- Fork notes 2026-10-12 at main 1b8d3a437: [A](../slots/promotion-layout-A.md), [B](../slots/promotion-layout-B.md), [merged](../slots/promotion-layout-merged.md), [rebuttal B](../slots/promotion-layout-rebuttal-B.md). A and B agree on all four answers; B moved to removing the runtime unknown-file check in rebuttal.

## Taken
Operator 2026-10-12: "1a | 2a | 3a | 4a" (after a plain restatement).
1. 1a: promotion keeps the flat nine-file destination and maps each artifact from its writer's declared path (`analysis/diff.json`, `analysis/link-grades.json`, `raw/toxic-links-summary.json`, the rest at the run root). Writers do not move. A before-merge check pairs every map source with a writer `outputs_written` (systemic 2a). `ahrefs-spam-signals.md:18` gets the full bound run prefix. `classification.csv` and `cluster.csv` map to the writer paths pull-handoff settles. The blueprint Analysis -> Review handoff names the same sources.
2. 2a: the runtime unknown-top-level-artifact refusal (`promote-deliverable.md:80`) is removed, not widened. A before-merge check requires every declared analytical output of the skill to be mapped or explicitly excluded. Destination checks stay: exactly nine artifacts, no exclusions. Framework bookkeeping (`unit-outcomes.json`, `.lock`, phase-outcomes) is untouched.
3. 3a: promotion becomes a script called by the review route and by its proofs; the smoke helper's separate transaction goes. Existing staging and rollback outcome kept: a failure after any target change restores the prior pack.
4. 4a: the run directory is the validated manifest path's parent, after the merged resolver confirms it matches recorded `site_slug` and `run_id`. No stored `run_root`. A mismatch refuses with the target unchanged.
Binding for proof: runs on a folder produced by the real writers, never fabricated; covers bookkeeping coexistence, missing-source refusal, unchanged source bytes, rollback, and a second audit consuming the first pack.
