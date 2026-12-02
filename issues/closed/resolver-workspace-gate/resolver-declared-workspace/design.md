# Design: resolver-declared-workspace

## Binding decisions, verbatim

Source: issues/chart/small-contract-fixes/forks/signposts.md (copy; original in issues/chart/emdash-suite-truth/forks/signposts.md) and forks/resolver-workspace.md, A's picks under Full autopilot 2026-12-01 (operator door message: "Full autopilot mode, even the signposts"), not operator words.

### Signposts (applicable questions and picks)

4. When a test and the product disagree, which is truth? Taken 4a: the current product contract (kit block-map, label catalogs, schema) unless evidence shows real client data regressed; tests read that source instead of hand-copied arrays; input fixtures follow the producer's shape. Rejected 4b (the old tests).
5. Fix shape? Taken 5a: fix at the owning boundary and remove the second copy: success is derived from the result, a missing required input halts with a typed error where it enters, a script finds what it needs from its own inputs, and the outcome check is fixed before any preflight step is added. Rejected 5b (patch the wrong copy (doc, schema, extra flag)).
6. Stale intake? Taken 6a: reproduce every report on main first; a report already fixed is closed with commit and run evidence; a red found on main that blocks the chart's outcome joins that chart. Rejected 6b.
7. Live limit? Taken 7a: no live outside changes; proofs use local runs, recorded output and read-only calls; read-only reads of local consumer checkouts allowed. Rejected 7b (live consumer runs).

Exclusions: signposts 1, 2, 3 (EmDash lane work) and 8 (chart order) do not apply to this leaf.

### Resolver workspace write (Taken, whole)

- 1a. The resolver writes `inputs.workspace` only when the skill's active variant (SKILL.md receiving manifest) or any entry of the resolved route declares a `workspace` input. `--workspace` interpolation stays; `WORKSPACE_BINDING_CONFLICT` stays whenever a value is already present (existing handoff, overlay or phase inputs) and the provenance line reports only a written key. Reason: signpost 5a, the producer adds only what the consumer declares, and declared inputs are the one owner; a subroutine templating `[workspace]` without declaring it is caught by the existing dispatch check `subroutine-output-placeholder-unresolved`, so no second rule is added.
- Rejected: 1b (keeps the class, three schema edits, every future closed schema must remember; signpost 5b); 1c (two sources or migration of every recorded handoff); manifest-first-entry-only gate (breaks T4, B withdrew); outputs-path gate (second rule selecting the same set, A withdrew).
- Binding avoidance mechanisms: the gate is evaluated on the active variant only, never "any variant" (C F2); the provenance push and the agreement check use the same gate (C); `.claude/workflow/orchestrator/handoff-drafting.md` workspace sentence states the new rule in the same leaf (B,C); T4 stays green as a done-criterion.
- Consultants: B 1a (after R1-R4), C 1a. No standing dissent.
- Correction 2026-12-01 (A's, from leaf review slots/leaves-review-B.md B1-B4 and leaves-review-C.md): the agreement check runs whenever `inputs.workspace` holds a value or the gate wrote it, not only on the gate, so a conflicting overlay value on a non-declaring skill is still refused; only the provenance line uses the gate. "Active variant" means `activeRequiredEntries` applied to the SKILL.md manifest and to each route entry's manifest, never `allManifestEntries`. The write runs after route, overlay and required-entry resolution. A draft with no route counts SKILL.md only. This binds the earlier "use the same gate" line for the agreement check.

### Findings these decisions rest on (forks/resolver-workspace.md `## Findings`)

- Reproduced on main 01b06a57e2: the go-live draft carries `inputs.workspace: "website"`; go_live passes the deploy schema without the key and fails with it.
- `[workspace]` interpolation of phase inputs uses `input.workspace` directly (`interpolatePattern`), not the inputs key.
- 3 of 3 subroutines templating `[workspace]` in `outputs_written` declare `workspace` (dev-build-astro `prep/offer-reservation`, `prep/forms-provision`, `finalize/forms-declaration`).
- `resolveReceivingManifest` reads only the route's first entry; page-assembly-prep's `prep/forms-provision` is entry 7 of 9.
- Closed `inputs` without `workspace`: deploy review_deploy, bring_up, go_live; dev-lens-connector; cast-draft-changelog.

Standing design: /home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: #949 is a proven bug, so criterion 1 is shown red on the base and green on the head through the resolver's own tests (`.claude/hooks/tests/handoff-resolver.test.ts`, the smallest test at the real boundary: the draft function plus the skill's own schema validator). Criteria 2 to 4 are consequential edge cases with one right answer written at charting. The deploy schema is product contract (signpost 4a): tests validate the drafted handoff with the skill's own `validateForHalt` and schema file, never a copied list of allowed keys. No machinery: the resolver tests already build drafts in-process. T4 and T5 (#451) keep their expected results; any existing test asserting the unconditional write is a false expectation now and is rewritten with its reason, never deleted silently. No live or outside call (signpost 7a).

## Leaf architecture

Predicate "receiver declares `workspace`": true when the active required entries of the SKILL.md receiving manifest, or of any entry of the resolved route's subroutine manifests, include `key: workspace`. "Active" uses the resolver's active-variant reader `activeRequiredEntries(manifest, draft)` applied to each manifest, never `allManifestEntries`, which unions every variant (B1, B2). Route entries come from `resolveRouteEntries`; when the draft has no route (`entries: []`), only SKILL.md counts. This is intended: with no route no subroutine `outputs_written` is checked (`validateSubroutineOutputParity` returns on empty entries), so no reader needs the key (B3, A).

Owned surfaces:
- `.claude/hooks/infrastructure/handoff-resolver.ts`: the write of `inputs.workspace` moves out of `createDraftHandoff` to the point after route resolution, overlay merge and required-entry resolution, so `deploy_action` from the blueprint, overlay or manifest pass is already in the draft when the predicate runs (B4, C). The `cli_arg` provenance line is pushed only when the key is written. The post-draft `assertWorkspaceBindingAgrees` runs whenever `inputs.workspace` holds a value (existing handoff, overlay or phase inputs) or the predicate wrote it, so a conflicting overlay value on a non-declaring skill is still refused (C). (A,B,C)
- `.claude/hooks/infrastructure/subroutine-registry.ts` only if a reader of every route entry's inputs is missing; prefer composing existing exports (`resolveRouteEntries`, `loadSubroutineInputs`, `getSkillByName`).
- `.claude/hooks/tests/handoff-resolver.test.ts`: criteria 1 to 4.
- `.claude/workflow/orchestrator/handoff-drafting.md`: the one sentence "A supplied `--workspace` writes `inputs.workspace`" becomes the declared-input rule.
- Conditionally, the frontmatter `inputs` of a skill or subroutine found reading `workspace` from the handoff without declaring it: the leaf adds a declared `workspace` input there and names the file in the plan; no other edit to that file (C, B P1). A's grep on 01b06a57e2 found none.

State changed and its consumers:
- Drafts for non-declaring receivers lose `inputs.workspace`. Consumers of that key: `substituteTemplateSegments` callers (`validate-handoff-schema.ts` `validateSubroutineOutputParity`, `deliverable-verification.ts`, `step-baseline.ts`, `shared-promotion.ts`) resolve `[workspace]` only for subroutines that template it, and all such subroutines declare it, so they still receive it. `.claude/workflow/scripts/run-context-acceptance.ts` assigns `inputs.workspace` itself and is unaffected.
- The existing provenance test `!context.manifestEntriesByKey.has('workspace')` uses the all-variant map; it changes to "the key was written" (B1).
- Open for the plan: the exact call site after resolution (between the manifest pass and the final binding check), and whether one helper serves both the write and the provenance line.
- Open for the plan: whether `resolveReceivingManifest`'s first-entry choice stays as-is for its other uses; this leaf reads every route entry only for the workspace predicate and does not change admission.

Exclusions: no schema edits (dev-cf-workers-deploy, dev-lens-connector, cast-draft-changelog); no envelope field; no change to `substituteTemplateSegments` or the dispatch validator; consumer copies in Tamdoma/buffalo-exterminators update through framework update, not this leaf.

Dependencies: none.
