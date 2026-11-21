# Design: extraction-manifest-path

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
3. "Decisions (lead agent, delegated)" headings (#748 to #754, #757, #760, #764). 3a ordinary forks with the lead agent's pick as the starting recommendation, kept unless main, a lock or question 4 contradicts it. 3b treat them as locks. Steers extraction, composition, assembly and browser-gate charts.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 3a, bounded by 4a: a lead-agent pick that adds a check is kept only when nothing else catches that failure (D Q3 O2). Reason: removing over adding. Rejected 3b.
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Source decision: #753 lead agent (starting recommendation under signpost 3a)

#### Decisions (lead agent, delegated by Ivan Juras, 2026-11-19)

The operator asked for systemic fixes with the lead agent's decisions recorded. Applied locally:

1. Each lane owns its own manifest path.
   - The extraction lane writes its manifest to `/.spec/workspaces/[workspace]/context/development/[project]/manifest.yaml`, beside `_content-batch-assignments.yaml`. This is what the `offer_slug` branch already did. Page assembly keeps `<output_path>/manifest.yaml`.
   - Edited `dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (Step 4.5, the offer note and the `batch-lane.ts fit` note).
   - Edited `test-verify/subroutines/verify/content-extraction-coverage.md`, whose fallback derivation now points at the context path.
2. For this project, the extraction manifest the worker had saved aside was moved to the context path.

Not in scope: an orchestrator-level `manifest_path_pattern` for dev-build-astro's two lanes. The extraction finalize handoff had no `manifest_path` and had to be given one by hand.

Done when: page-assembly prep leaves the extraction manifest intact, and extraction-unit repair resolution after page assembly still finds extraction units. `bun run hooks:verify` passes locally (5499 pass, 0 fail).

### Taken: contracts.md (A, under full autopilot)

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words. Final-shape check: slots/final-check-B.md, slots/final-check-D.md; their corrections are applied in these picks.

5. 5a. Delete the `content-extraction-coverage.md` fallback; `render-coverage.md` keeps its own lane's derivation. The extraction manifest carries top-level `output_dir: /<output_path>` on plain and offer branches; prep declares the path; `parallel.md`, `skill-partitioning-migration.md`, `run-extract-worker-reads-proof.ts` and `test/offer-scoping/run-fixtures.ts` (which plants the manifest itself, final-check-D K5) follow. Reason: the fallback fires only on a handoff that already lacks a required input and needs placeholders the gate does not declare (D X5); 6a asks for a loud failure. Rejected 5b.
8. 8a. Families and owners:
   - internal-gate-function (fidelity, pre-page): re-record here, blocked by kit-contracts, shown-rule-one-definition, loader-props-forms and assembly-finalize status-page-schema-graph, forms-declared-by-script, form-component-wiring.
   - writer-proof extract: re-record here, blocked by kit-contracts, shown-rule-one-definition; before the paid launch the capture driver stages its declared inputs inside the consumer (final-check-B F3) and the synthetic compositions carry bindings the new Step 3c accepts (final-check-B F4).
   - composition-spine stage-6 then stage-10: the held assembly-finalize draft widens and adds kit-contracts, shown-rule-one-definition; a verified stage 6 is checkpointed locally before stage 10 (final-check-B F5); the verified set also keeps `extracted-entries-regressions.test.ts` and `conditional-consumer-ts-binding.test.ts` green (final-check-D R3).
   - schema-spine worker: the held draft adds kit-contracts, shown-rule-one-definition.
   - gate-route-binding, context-delivery, unit-outcome, design families: no re-record from this chart; their replays assert gate commands and order, delivery classification, outcome-store mechanics, or design text this chart leaves unchanged (final-check-B F6, final-check-D R1).
   - Grants (N1, operator-only, pending), per family in paid sessions, each stage at most 2 attempts counting every session that starts whatever its outcome (final-check-D R2): internal-gate-function `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record`, at most 4 sessions; writer-proof `capture-writer-proof.ts --extract`, at most 2; composition-spine `capture.ts --stage 6` then `--stage 10`, at most 4; schema-spine `capture.ts --stage worker`, at most 2. Launcher pin unchanged, clean worktree at a head holding the blockers, commit only a verified set.

Split: `batch-kit-contracts` (#746: kit-contracts); `extracted-entries-truth` (#749: shown-rule-one-definition, media-value-assets, loader-props-forms, variant-component-lookup, path-like-copy, joined-step-order, check16-used-imports); `extraction-finding-owners` (#750: finding-producer, producer-defect-stop, checker-command); `lane-manifest-paths` (#753: extraction-manifest-path); `layout-import-closure` (#758: check16-layout-follow); `extraction-recordings` (unsourced, held on N1: internal-gate-function-rerecord, writer-proof-rerecord). Blocked-by only where named above.

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks 1, 2, 3, 4, 6, 7 belong to other leaves or record declined work.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the moved path fails loud for an old handoff (6a). No model stage runs in this leaf; a changed model-facing text is re-captured by the re-record leaves under N1 (signpost 5a).

## Leaf architecture

Owned surfaces: the prose files named in What, the manifest path in the three recorder scripts named in What, `offer-scoping/run-fixtures.ts` planting, the `batch-lane.ts` repair join, batch-lane fixture cases.

State the change alters and its consumers: the extraction manifest location read by `batch-lane.ts` (`resolveOutdir` via `unit-outcomes.ts` `resolveOutputDir`, which falls back to the manifest dir when `output_dir` is empty), `advance-phase.ts` `checkManifestRule` (one admitted `inputs.manifest_path`), `hooks/validation/validate-spec-path.ts` (admits `manifest.yaml` in the context dir), and the repair path that joins schema facts from `outdirAbs + '/manifest.yaml'`. Offers are isolated by `project_binding: offer_slug` (`handoff-resolver.ts`). A resumed walk needs a freshly bound extraction handoff; no lane detection and no old-path fallback (B R8, signpost 6a). Open for the plan: whether a script or the prep prose writes the manifest, and how the repair handoff names the lane manifest it joins from.

Exclusions: an orchestrator-level `manifest_path_pattern` (#753 Not in scope); `render-coverage.md` (unchanged).

Dependencies: none. `prep/compute-content-batch-assignments` occurs only in context-delivery recordings, whose replay asserts delivery classification (pick 8), so no re-record is owed.
