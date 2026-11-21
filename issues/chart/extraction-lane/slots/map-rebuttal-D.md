# Rebuttal D: extraction-lane merged map

Slot D, 2026-11-20, main ba779b2228. Disagreements only. Paths are under `.claude/` unless they start with `issues/`. Transcript counts are `grep -cF` over the 64 `.jsonl` files under `hooks/tests/fixtures/*/recordings/`, run today.

## Disagreements

### X1. Split table: `internal-gate-function-rerecord` must also be blocked by `shown-rule-one-definition`

- Fact: O2 lists dev-build-astro `kit/contracts.md` section G as a prose site. After O1, `skills/_shared/scripts/context-build.ts` renders the whole kit file as `## Contracts` in every dev-build-astro render. Both recorder stages are dev-build-astro sessions (`workflow/scripts/run-internal-gate-function-proof.ts`: `SKILL = 'dev-build-astro'`, phases `development-component-build` and `development-page-assembly-prep`).
- Evidence: `Required Section Fields` occurs in 0 of 64 transcripts today. `kit-contracts` adds it to both stages and `shown-rule-one-definition` then changes it.
- Consequence if built as written: a re-record that runs after `kit-contracts` and before `shown-rule-one-definition` captures the old section G. It is stale on arrival and a second paid run is owed.
- This also corrects my own map (F7 note "L8 is not blocked by L2").

### X2. O2 and O11: O2's prose edits change model-facing inputs of recorded sessions, and the map names only F1

- Fact: O2 edits the sentence "Required means shown" in `skills/design-create-compositions/kit/contracts.md` and Step 3c of `skills/dev-build-astro/subroutines/phases/content-extraction.md`. Both texts sit in recorded prompts.
- Evidence, transcripts containing `Required means shown`: `apply-change-routes/compositions` (captured 2026-11-20), `composition-spine` (`design-compose-batch`, `finalize`, `landing` x3, `page-planner`, `stage-2`), `image-slot-assignment/repair`.
- Evidence, transcripts containing `## Subroutine: phases/content-extraction`: `composition-spine/stage-6`, `writer-proof/extract`, `context-delivery/batch-slot` and two `context-delivery/combined` children.
- Consequence if built as written: under 5a the shown-rule leaf changes model-facing inputs of `apply-change-routes`, `composition-spine`, `image-slot-assignment` and `writer-proof`. No re-record leaf lists it as a blocker, and three of those families have no re-record leaf in this session. Either the N1 correction adds them, or the chart records the rule by which a one-sentence kit edit does not owe a re-record.
- The other leaves are clean: `## Subroutine: finalize/coverage` occurs in 0 transcripts, so O7 and O8 change no recorded input. `prep/compute-content-batch-assignments` occurs only in `context-delivery` (combined, heaviest-route, new-site), so O10 touches only that family.

### X3. O11: A's list of sessions staled by F1 is incomplete

- Fact: three more recording sets hold dev-build-astro or batch-child sessions, and none has `## Contracts` today.
- Evidence (`meta.json` fields):
  - `writer-proof/extract`: skill `dev-extract-batch`.
  - `gate-route-binding/build-verify`: `argv` names `dev-build-astro`.
  - `context-delivery/combined`, `heaviest-route`, `new-site`: `dev-build-astro`. `batch-slot` and two `combined` children embed `phases/content-extraction`, so they render the parent kit.
- Consequence if built as written: A's proposed N1 correction covers stage-10, schema-spine worker and composition-spine stage-6. The held draft `issues/chart/assembly-finalize/slots/leaf-drafts/gate-route-binding-rerecord` stays unblocked by `kit-contracts` and can run before it. `writer-proof` and `context-delivery` get no owner. If those two are exempt, N1 should say why (for example, they prove delivery mechanics, not prompt content).

### X4. O8: "per-cohort invocation" cannot be built from declared inputs with today's script

- Fact: `skills/dev-build-astro/scripts/check-extracted-entries.js` has no unit filter. `main()` runs `for (const unit of manifestUnits)` over every unit of `--manifest`.
  - With `--composition <dir>`, a unit without `<unit_id>.json` halts `INVALID_INPUT ... no composition for unit`.
  - With `--composition <file>`, every manifest unit is judged against that one composition.
  - With `--data <file>`, that file is used as the data file for every unit (`singleFile`).
- Consequence if built as written: when the manifest holds units from more than one composition file, a per-cohort run needs a per-cohort manifest. That file is not a subroutine input or a handoff field, so the worker must write it. That is the item 3 defect again (the worker invents command inputs), and it contradicts the same paragraph's rule "every flag value from a declared subroutine input or named handoff field".
- What the leaf must decide: prep publishes one manifest per cohort, or the checker selects units itself. The R16 parse test must run the stated command on a mixed fixture (one custom page plus one template family), or it proves nothing about this case.

### X5. O10: keep the fallback (A proposes) versus require `manifest_path`

- Fact: the fallback can fire only on a handoff that already misses a required input.
- Evidence:
  - `skills/test-verify/subroutines/verify/content-extraction-coverage.md` resolves through "the verified phase handoff": "read `inputs.manifest_path` when declared, else derive".
  - The verified phase is extraction finalize. `skills/dev-build-astro/subroutines/finalize/coverage.md` declares `manifest_path` under `inputs.required` (read today). `workflow/scripts/advance-phase.ts` `checkManifestRule` requires `--manifest` to equal the admitted `inputs.manifest_path`.
  - The corrected derivation needs `[workspace]` and `[project]`. The gate subroutine's declared inputs are `phase_handoff_path`, `previous_phase_handoff_path` and redirect and dist keys. None names workspace or project. On an offer run `[project]` is the offer slug (see Q1).
- Consequence if built as written: the fallback is dead on every valid handoff. On an invalid one the worker fills two placeholders by inference and proceeds, where 6a asks for a loud failure. `render-coverage.md` carries the same sentence for the assembly manifest.
- My pick stays: delete both fallback clauses. Cost: one clause in each file.

## B Q1 settled: two offers do not share a context path

- `workspaces/landing-pages/blueprints/advertising-landing-page.md` frontmatter declares `project_binding: offer_slug`.
- `hooks/infrastructure/handoff-resolver.ts` resolves `project_name` and `project_slug` with source `project_binding`. Test: `hooks/tests/handoff-resolver.test.ts` "bound project keys resolve from project_binding ahead of agreeing sources". `hooks/infrastructure/phase-actor.ts` reads the same key.
- `skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` `runChain` sets `project = slug ?? 'site'` and builds `context/development/<project>`. Each leg is asserted to write only under `context/development/<leg.slug>/`.
- Answer: on a bound walk `[project]` is the offer slug, so each offer has its own `.spec/workspaces/[workspace]/context/development/<offer_slug>/` and its own manifest and outcomes store. The offer fixture in O10 should use two legs with different slugs and assert both manifests survive. The existing fixture already has that leg structure.
- Not covered: I did not check that the slug is unique across workspaces. The path also carries `[workspace]`, so it does not matter for this question.

## Evidence on listed differences where I side with A

- `REPAIR_OWNERS` `composition` row, drop: `skills/design-create-compositions/subroutines/targeted/apply-change.md` declares `composition_maps_path` and `affected_files` and no `repair` input. The direct-handoff check in `context-build.ts` runs only inside `if (isRecordLike(repairInput))`. A redispatch to that route needs no row.
- Re-record bound, two invocations: the recorder has no retry (`runStage` calls `runSkillSession` once per stage, two stages). `runStageValid` reuses a passed stage only at the same HEAD revision. A second invocation after one failed stage launches one session. One invocation leaves no room for a failed stage.

## Summary

1. X1: add `shown-rule-one-definition` to the re-record leaf's blockers, or the re-record is stale on arrival.
2. X2 and X3: by 5a's own criterion more recordings go stale than the map lists. The N1 correction must name them or state the exemption rule.
3. X4: the exact command in `coverage.md` is not exact for a manifest with more than one composition file. The script has no unit filter.
4. X5: the verify fallback is dead on valid handoffs. Delete it.
5. Q1: settled from code. `[project]` is the offer slug on a bound walk.
