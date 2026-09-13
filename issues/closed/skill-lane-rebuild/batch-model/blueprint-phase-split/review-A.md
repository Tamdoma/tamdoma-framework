# Review A: blueprint-phase-split

Base: 8e08c59d1c047aedc339a54f18e282d54d8af3cf
Reviewed head: f1de65abf (1 commit, 41 files)
Debate: no — no positions/rebuttal artifacts expected or present.

## Verification evidence

- `bun run hooks:parity` — 35 pass / 0 fail (AKROGON_BASE set)
- `bun run contracts:verify` — `contracts: ok` (pre-existing backlink-portfolio warnings only)
- `bun run hooks:selftest` — 1459 pass / 0 fail, includes new blueprint-phase-split.test.ts (5 tests pass)
- `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` — exit 0
- `grep "subroutines:"` across `.claude/workspaces/*/blueprints/*.md` — zero phase-level keys; remaining hits are prose only
- No AREA.md files in the diff; area-file check not applicable

## Criteria check

1. Triples verified in all four blueprints: `content-writing` (write-batch), `composition-maps` (design-compose-batch), `development-data-extraction` (dev-extract-batch), `development-page-assembly` (dev-assemble-batch); each is prep(parent+route)/exec(batch, parallelizable, original scope)/finalize(parent+route). Advertising has the two dev triples only; `development-page-assembly` gained `parallelizable: true` in national-brand, ecommerce, advertising per plan.
2. Zero phase-level `subroutines:` keys confirmed.
3. Every `route:` value resolves in its skill's `routes:` map — verified manually for all blueprints including non-enumerated ones (technical-seo-audit, technical-seo-fix, journey-strategy-audit, client-pitch, fixture-extension-proof, backlink-portfolio-audit, satellite-network).
4. `repairs_with` in schema, `ParsedPhase`/`normalizePhase`, and `resolveBlueprintPhase` skill-match widened correctly.
5. D6 gates carry `repairs_with`: 5 rows per website file, 3 in advertising (foundation-verify, render-verify, composition-maps-impeccable-audit).
6. All checks green.
7. New test enumerates the six brief-named blueprints and asserts criteria 1–3 mechanically.

## Findings

### Fixes

None.

### Nits

- **N1 — Satellite test does not assert `route: satellite`.** Plan step 24 required adding `route?: string` to `BlueprintPhase` and `route: 'satellite'` to the expected entry. Neither landed; `normalizePhase` strips unknown fields so the test passes without verifying the route. Test (c) in blueprint-phase-split.test.ts covers route resolution, so coverage exists — but the plan's stated edit was skipped.
- **N2 — Stale `subroutines:` dispatch prose in website + advertising blueprints.** Checkpoint-contract prose still describes handoffs carrying `subroutines: [connectors/pull]` / `[connectors/resolve]`; `handoff.subroutines` is rejected at validation (`handoff-subroutines-removed`). Pre-existing at base, flagged by worker-2; fixing it needs a mechanism decision outside this brief.
- **N3 — Local-business fix-loop prose names `development-page-assembly` for a `dev-build-astro` dispatch.** That phase is now `dev-assemble-batch`; the phase-skill check rejects the described dispatch. Pre-existing broken path (worker-2 flagged); the honest target is `development-page-assembly-finalize` with `route: site-annotations`, which exists in dev-build-astro's routes.
- **N4 — `backlink-portfolio-audit` gained `route:` keys not in the plan.** The blueprint had no `subroutines:` keys at base; the added routes equal the default route's per-phase slices. Harmless but unplanned scope.
- **N5 — `dev-build-astro` `parallel_notes` reformat** is cosmetic churn unrelated to the leaf.
- **N6 — `phase-decomposition-rules.md` SPLIT-01 wording unchanged** despite plan step 25 ("names the prep/execution/finalize triple explicitly"). Current wording ("clear prep, execution, batch, or finalize lifecycle steps") is generic enough to cover the triple, so the gap is documentation precision, not correctness.
- **N7 — `extension-composition.md` example uses `route: review` on a `render-report` phase.** Odd pairing (the `review` route resolves `phases/whole-skill-review`); the example is explicitly fixture-shaped and illustrative, so no functional impact.

## Verdict

**nits** — all acceptance criteria verified, all blocking checks green, no defect introduced by the diff.

---

# Re-check after check.fix round 1

Prior reviewed head: f1de65abf. Repair head: d6d55f7d4 (22 files, +116/−80).

## Repair verification

- `bun run hooks:selftest` — 1462 pass / 0 fail (includes 3 new `handoff.route` override tests)
- `bun run hooks:parity` — 35 pass / 0 fail
- `bun run contracts:verify` — `contracts: ok`

## B's findings confirmed and disposition

- **F1 (meta-create-blueprint self-contradiction) — fixed.** Dispatch bullet and all four checklist rows rewritten to the `route:` model; "No generated phase emits a `subroutines:` key" retained as the single rule.
- **F2 (stale `subroutines:` dispatch prose/examples) — fixed.** All three website blueprints and advertising now describe `route: pull` / `route: resolve` handoff dispatches; JSON examples dropped the `subroutines` key; `extensions.md`, `extension-composition.md`, `handoff-drafting.md`, `input-resolution.md`, `common-boilerplate.md`, `skill-shape-contract.md` all rewritten to the route model. `grep '"subroutines"'` over blueprints and orchestrator docs: zero hits.
- **F3 (site-annotations fix loop unrunnable) — fixed.** `dev-assemble-batch` gained `repairs.site_annotations: targeted/apply-site-annotations`; `site-client-review` gained `repairs_with: dev-assemble-batch`; fix-loop prose repointed to the repair dispatch. The new `handoff.route` field (contracts.ts, resolver overlay, `resolveRouteEntries` override param, `validateRouteContracts` validation, `inject-context` resolution) makes the documented `route: pull`/`route: resolve` dispatches real. Verified `dev-lens-connector` declares `pull` and `resolve` routes.

## New-defect scan of repair diff

- `handoff.route` validation: non-string/empty rejected (`handoff-route-invalid`), unknown route rejected (`phase-route-unknown`), override honored by every `resolveHandoffRouteEntries` caller (context-embed, library-injection, parallel-execution, shared-promotion, integration-write-non-canonical). No defect.
- `--subroutines` flag removal is real: resolver throws at line 931.
- `_template.md` page-assembly triple now matches the taught model (B's N2 also resolved).
- Minor imprecision: fix-loop prose says the kind resolves "from the parent's `batch.repairs` map" — it is `dev-assemble-batch`'s own `batch.repairs` map. Cosmetic wording, not a defect.
- Earlier N1–N7 stand as recorded; N2-equivalent (template example) now resolved by the repair.

## Re-check verdict

**ready** — all three Fix findings verifiably repaired, checks green, no defect introduced by the repair.

---

# Merge rebase conflict (merge phase, slot A)

Rebase target: `origin/main` = `be9a3756737e9a5701da0f9a909134aee3b478c8`.

Upstream moved since base `8e08c59d1`: commit `07ec49da8` folded 83 hook test files into per-module owners (deleting `phase-advancement.test.ts`, `phase-sequence-done-log.test.ts`, `test-phase-sequence-done-log.ts`, `blueprint-output-declarations.test.ts`, renaming `spawn-gate-rule.test.ts`→`spawn-gate.test.ts`, `batch-prep-enforcement`→`validate-parallel-execution.test.ts`); commits `ea695bbbb`, `be9a37567` rewrote `dev-build-astro/SKILL.md` (named prep lanes, brand assets) and the website blueprints.

Conflicting files (rebase stopped on first leaf commit `f1de65abf`, preserved for B):

- `DU` deleted-upstream / modified-by-leaf: `.claude/hooks/tests/blueprint-output-declarations.test.ts`, `phase-advancement.test.ts`, `phase-sequence-done-log.test.ts`, `test-phase-sequence-done-log.ts`
- `UU` content conflicts: `.claude/skills/dev-build-astro/SKILL.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/workspaces/website/blueprints/{ecommerce,local-business,national-brand}-website.md`

The leaf's test edits must be re-applied into the new per-module owner files (or dropped where the folded tests already cover them), and the blueprint/SKILL.md conflicts resolved keeping both upstream's named-prep-lane work and the leaf's route/triple/repairs_with changes. Second commit `d6d55f7d4` (check.fix round 1) still needs applying after `f1de65abf` resolves.

---

# Re-check after check.fix round 2 (rebase-conflict repair)

Rebase baseline: `be9a37567` (origin/main). Repair head: `d579120f2` over `65cd7147b` — both leaf commits replayed onto the new base.

## Repair verification

- `bun run hooks:selftest` — 1515 pass / 0 fail (96 files, post-fold layout)
- `bun run hooks:parity` — 36 pass / 0 fail
- `bun run contracts:verify` — `contracts: ok`
- `grep "<<<<<<< "` across `.claude/` — zero conflict markers

## Conflict resolution confirmed

- Deleted-upstream test files (`phase-advancement`, `phase-sequence-done-log`, `test-phase-sequence-done-log`, `blueprint-output-declarations`) are gone; their edits were re-applied into the folded owners (`validate-phase-sequence.test.ts`, `hook-state.test.ts`, `validate-handoff-schema.test.ts` — including the three `handoff.route` override tests).
- `dev-build-astro/SKILL.md`: upstream's `data-extraction` route entries (`phases/environment-check`, `prep/shared-data-prepass`, `prep/compute-content-batch-assignments`) were folded into the leaf's `data-extraction-prep` route; the stale scoped-plan prose block was removed. Both upstream and leaf intent preserved.
- All four website/landing blueprints: triples, `route:` conversions, `repairs_with` rows, and the repaired fix-loop/checkpoint prose all present; zero phase-level `subroutines:` keys.
- `handoff.route` mechanism, `site_annotations` repair kind, and `repairs_with: dev-assemble-batch` on `site-client-review` all intact post-rebase.

## New-defect scan

None found. The replayed diff is the same change set reviewed in round 1, rebased cleanly.

## Re-check verdict

**ready** — rebase conflicts resolved correctly, all checks green on the new base, no defect introduced by the repair.
