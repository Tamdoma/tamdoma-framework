# Report: blueprint-phase-split (B, final)

Changed files and reasons: 41 files on commit f1de65ab. Schema/parser/validator gained `repairs_with`; three parent skills gained route keys; `write-content/subroutines/finalize/sync-manifest.md` added (plan D5); 12 blueprint files converted to `route:` with four batch-backed triples each where applicable; 16 test files updated plus new `blueprint-phase-split.test.ts`; three docs updated. Per-unit detail in report-1..4.md.

Tests run: `bun run hooks:selftest` — 1459 pass / 0 fail (clean rerun; first run hit timeouts under parallel load). `bun run hooks:parity` — 35 pass / 0 fail. `bun run contracts:verify` — contracts: ok (pre-existing backlink-portfolio warnings only). `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` — exit 0.

Known limitations: plan L1–L3 stand (non-batch parallelizable phases unsplit; six batch skills unreachable from blueprints; one new subroutine file). Worker-2 flagged: site-annotation fix-loop dispatch has no valid phase post-split; stale `subroutines:` prose in website blueprint fix-loop sections; `verification-gates.json` `phases: ["development"]` matches nothing (pre-existing). Worker-4 flagged: `input-resolution.md` documents the removed `--subroutines` flag (out of scope).

Unverified criteria: none. Mandate-test note for criterion 4: no batch-route exemption existed — `batch/batch-writer` was already dead config and the test passed on base; the leaf removed the declaration and updated the phase-name lists.

# Repair round 1 (check.fix, slot B)

Review verdict: fix (3 Fix findings, 6 Nits). Repairs applied on top of f1de65ab:

- F1 meta-create-blueprint/SKILL.md: Dispatch bullet and four checklist rows rewritten to the route model.
- F2 stale `subroutines:` handoff prose: local-business-website.md, national-brand-website.md, ecommerce-website.md, advertising-landing-page.md (pull/resolve dispatches now `route: pull`/`route: resolve` on the handoff; mockups-refine JSON example drops the `subroutines` key). extension-composition.md and docs/extensions.md contribution-merge rewritten: contributed `subroutines` validate statically but are not carried into the handoff; dispatch is route-governed. handoff-drafting.md and input-resolution.md `--subroutines` flag docs removed.
- F3 site-annotations fix loop: `repairs_with: dev-assemble-batch` added to `site-client-review`; `site_annotations: targeted/apply-site-annotations` added to dev-assemble-batch `batch.repairs`; fix-loop prose repointed to the repair lane.
- Mechanism (design conflict recorded): optional `handoff.route` field added — a route name override resolving before the phase `route:` (`handoff.route` -> phase `route:` -> `default`). Implemented in subroutine-registry.resolveRouteEntries (new routeOverride param), handoff-route.resolveHandoffRouteEntries, inject-context.ts resolveRouteName, handoff-resolver overlay pass-through + OVERLAY_KEYS + UserOverlay.route, HandoffObject.route. Validator rejects non-string/empty (`handoff-route-invalid`) and undeclared names (`phase-route-unknown`). Design.md line 15 foreclosed a checked copy of targets on the handoff and listed authorable fields without `route`; `handoff.route` is a name reference, not a checked copy, and was required to keep documented mid-gate dispatches (connectors/pull, connectors/resolve) expressible — recorded here as the conflict resolution.
- Nits: _template.md page-assembly example split into the triple; blueprint.schema.yaml parallelizable description updated; 3 new tests in handoff-schema-subroutine-contracts.test.ts covering override, unknown-route rejection, non-string rejection. N4/N5 left as-is (pre-existing, out of scope); N6 no action needed.

Tests run after repair: `bun run hooks:selftest` — 1462 pass / 0 fail. `bun run hooks:parity` — 35 pass / 0 fail. `bun run contracts:verify` — contracts: ok.

Commits: f1de65ab (implementation) -> d6d55f7d (this round).

# Repair round 2 (check.fix, slot B) — rebase repair

Slot A re-check verdict was ready; the merge rebase onto upstream be9a37567 conflicted and bounced the leaf back to check.fix. This round resolved the rebase, not review findings.

Merge resolutions:
- dev-build-astro/SKILL.md: kept upstream parallel_notes list format; folded upstream's `data-extraction` route into the leaf's `data-extraction-prep` route (now environment-check + shared-data-prepass + compute-content-batch-assignments). Dropped the dead `data-extraction` route and its scoped-plan block (no dev-build-astro phase carries scope: data-extraction post-split; exec is dev-extract-batch). File trimmed to 493 lines (500 cap).
- Blueprints: kept leaf side (composition-maps-prep names, repairs_with on audit gates); removed leaked `route: data-extraction` on dev-extract-batch phases in all four blueprints (batch skills have no routes map — failed test (c)).
- Upstream test-fold (07ec49da8, 9247e844a): deleted 4 resurrected test files; re-applied leaf edits into the new owners — validate-handoff-schema.test.ts (pinScopeRoute removal + 3 handoff.route tests), hook-state.test.ts (write-batch/content-writing names, url-indexing indices 36-39 -> 43-46), validate-phase-sequence.test.ts (dev-build-astro/dev-assemble-batch skill names, skippedPhases covering all 3 intermediate slots), validate-parallel-execution.test.ts (route: batch fixture restored, workItems removed from the zero-entries call).
- handoff-schema-subroutine-contracts.test.ts deleted upstream; its 3 new handoff.route tests re-applied into validate-handoff-schema.test.ts.

History: the stopped pick was committed mid-conflict with markers (84e8b779a); the resolution landed as a second commit (7ed2b6136). Both squashed into one clean impl commit via commit-tree; fix commit replayed on top.

Tests run after repair: `bun run hooks:selftest` — 1515 pass / 0 fail. `bun run hooks:parity` — 36 pass / 0 fail. `bun run contracts:verify` — contracts: ok. `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` — all PASS. Zero `subroutines:` phase keys in blueprints; zero conflict markers.

Commits: 65cd7147b (implementation, rebased) -> d579120f2 (check.fix round 1, rebased).
