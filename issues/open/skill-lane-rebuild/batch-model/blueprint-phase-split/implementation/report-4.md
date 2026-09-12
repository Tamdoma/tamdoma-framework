# Report 4: blueprint-phase-split tests, fixtures, docs

All criteria verified.

## Changed files and reasons

### New test

- `.claude/hooks/tests/blueprint-phase-split.test.ts` (new) — enumerates the six blueprints and asserts: (a) each batch-backed phase is the prep/exec/finalize triple with exec parallelizable: true and the batch skill; (b) zero subroutines: keys in any blueprint phase; (c) every phase route: resolves in the skill's routes: map (global/_template skipped — placeholder route names); (d) every repairs_with names an existing skill carrying a batch: block; (e) no phase skill is batch-writer and no route entry starts with batch/.

### Test updates for the new blueprint shape

- `parallel-execution-mandate.test.ts` — WEBSITE_UNIT_EXECUTION_PHASE_NAMES now lists content-writing-prep/content-writing-finalize and composition-maps-prep/composition-maps-finalize (exec phases run batch skills, not unit skills); catalog counts 91→92 / 75→76 after write-content gained finalize/sync-manifest.
- `phase-decomposition-rules.test.ts` — SPLIT-01 assertions updated to the triples: exec skills dev-extract-batch, dev-assemble-batch, write-batch; prep/finalize keep the parent skills.
- `parallel-with-phase-flow.test.ts` — stale indices remapped (development-data-extraction 12→25, development-page-assembly 14→30); exec-phase requests use the batch skills; test 7 uses development-data-extraction-prep (a real dev-build-astro phase) since the fixture root only copies that skill.
- `phase-advancement.test.ts` — content-writing-execution→content-writing (skill write-batch), url-indexing index 36→43 (45 with extension), completed index 37→44 (46 with extension).
- `phase-actor.test.ts` — phase counts 37→44 and 28→32; mockups.route is now variant-planner.
- `spawn-gate-rule.test.ts` — scope-lookup fixture uses write-batch/content-writing.
- `phase-sequence-done-log.test.ts` + `test-phase-sequence-done-log.ts` — next-slot requests target development-data-extraction-finalize (the DONE-log escape only covers the immediate next slot); the 2-slot skip uses dev-assemble-batch/development-page-assembly.
- `handoff-resolver.test.ts` — page-assembly drafts use dev-assemble-batch (phase identity contradiction otherwise); the non-page-assembly test pins phase: development-component-build.
- `user-phase-gate.test.ts` — deployment-prep index 23→27.
- `batch-prep-enforcement.test.ts` — mockups now carries route: variant-planner, so the inference test uses mockups-refine (route mockup-refine → phases/whole-skill-mockup-refine); the synthetic route: batch resolves to zero entries post-D9 and is asserted allowed with parallel-unknown.
- `analytics-config-contracts.test.ts` — subroutines: assertions replaced by route: preflight plus resolveRouteEntries resolution; forbidden mutating targets checked against the resolved entries.
- `orchestrator-wrapper.test.ts` — satellite phase asserts route: satellite and that the skill's satellite route maps finalize/satellite-tokens (file-text check; the temp project root redirects the registry).
- `blueprint-output-declarations.test.ts` — pinScopeRoute shim removed; backlink-portfolio-audit.md gained route: keys (setup/pull/analysis/review) matching its scopes to finish the conversion.

### Non-test changes required by the new shape

- `validate-producer-consumer-bindings.ts` — consumerSkillInputs resolves a batch skill's input manifest through its batch.parent frontmatter (batch skills declare no own inputs:).
- `test-audit-technical-seo/SKILL.md` — produces.consumers repointed: schema-recommendations → dev-assemble-batch, meta-mapping → dev-extract-batch. dev-build-astro can no longer be the consumer: its prep/finalize phases do not declare those inputs, and the exec phases are dispatched to the batch skills.
- `dev-build-astro/SKILL.md` — parallel_notes compressed to two lines (504→499; scan-skill-shape hard cap is 500).
- `write-content/SKILL.md` — Subroutines catalog gained the finalize/sync-manifest row (surjection finding).

### Docs

- `orchestrator/extension-composition.md` — merge steps now start from the phase's resolved route entries; worked example uses route: review on test-audit-backlink-portfolio with a report/render-client-report contribution.
- `docs/extensions.md` — phase field inventory lists route/repairs_with instead of subroutines; contribution merge appends after resolved route entries.
- `meta-create-blueprint/SKILL.md` + `libraries/blueprint-quickref.md` — phase contract documents route:/repairs_with; subroutines: phase key is prohibited; dispatch semantics restated in route terms.

## Tests run

- `bun run hooks:selftest` → 1459 pass, 0 fail across 112 files.
- `bun run contracts:verify` → contracts: ok (pre-existing outputs_written warnings in test-audit-backlink-portfolio subroutines, unrelated).

## Known limitations

- `orchestrator/input-resolution.md` still documents the removed --subroutines resolver flag and handoff.subroutines emission; that doc's resolver-flag section predates this leaf and was left as-is (out of scope).
- `global/_template` route resolution is skipped in the new test because its route: values are placeholders.

## Unverified criteria

None.
