# Resolver workspace write (#949)

## Question

1. When does `handoff-resolver.ts draft` write `inputs.workspace`? 1a only when the skill's active variant or any entry of the resolved route declares a `workspace` input (recommended) · 1b every closed skill schema accepts `workspace` · 1c `workspace` moves to the handoff envelope.

### Carries

- Signposts (forks/signposts.md `## Taken`): 4a, 5a, 6a, 7a.
- Closed leaf `issues/closed/pipeline-plumbing/draft-handoff-identity` (#451): a draft with `--workspace` must still resolve `[workspace]` in subroutine `outputs_written` paths; `WORKSPACE_BINDING_CONFLICT` on a differing existing value.

## Findings

- Reproduced on main 01b06a57e2 (signpost 6a): C ran `bun .claude/hooks/infrastructure/handoff-resolver.ts draft dev-cf-workers-deploy --mode blueprint --blueprint local-business-website --phase deployment-go-live --workspace website`, output carried `inputs.workspace: "website"` (slots/map-C.md). A validated with `validateForHalt(deploy-handoff.schema.json)`: go_live passes without the key, fails with it (`data/inputs must NOT have unevaluated properties`).
- Writer: `createDraftHandoff` sets `mergedInputs.workspace = input.workspace` for every skill when `--workspace` is passed (commit 1b14df98e0, #451). `[workspace]` interpolation of phase inputs uses `input.workspace` directly (`interpolatePattern`), not the inputs key (A,B,C).
- Readers: skills declaring `key: workspace` (dev-cf-workers-deploy prep variant, admin-create-resume-state, dev-build-emdash, and subroutines dev-build-astro `prep/offer-reservation`, `prep/forms-provision`, `finalize/forms-declaration`); the `outputs_written` substitution (`substituteTemplateSegments`) in the dispatch validator and deliverable verification. Scan of every subroutine and SKILL.md frontmatter (A, 2026-12-01): 3 of 3 subroutines templating `[workspace]` in `outputs_written` also declare `workspace` (B R2, confirmed by A).
- `resolveReceivingManifest` reads only the route's first entry; page-assembly-prep's `prep/forms-provision` is entry 7 of 9 (B R3).
- Closed `inputs` without `workspace`: deploy review_deploy, bring_up, go_live; dev-lens-connector and cast-draft-changelog (`additionalProperties: false` under `properties.inputs`) (A, B R5, C). Lens is dispatched in all three website blueprints.
- Resolver tests on main: `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` 143 pass (direct/check-sc-resolver-tests-1796116907792-2566027.log), including T4 (#451 page-assembly-prep).
- Merged notes: slots/map-merged.md. Rebuttals: slots/map-rebuttal-B.md, slots/map-rebuttal-C.md.

### Charting proofs

- P1 (free): deploy schema rejects `inputs.workspace` on go_live and accepts the same handoff without it. Command: `bun -e` with `validateForHalt` from `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` and `data/deploy-handoff.schema.json`, run 2026-12-01 on 01b06a57e2, identity: local checkout, no credentials. Result: without `{"ok":true}`, with `{"ok":false,"errors":"data/inputs must NOT have unevaluated properties, ..."}`. Cleanup: none (read-only). Limits: does not exercise the lens or changelog validators.
- P2 (free): resolver tests green on main, log direct/check-sc-resolver-tests-1796116907792-2566027.log. Limits: says nothing about the new gate.

## Taken

A's pick under Full autopilot, not operator words.

- 1a. The resolver writes `inputs.workspace` only when the skill's active variant (SKILL.md receiving manifest) or any entry of the resolved route declares a `workspace` input. `--workspace` interpolation stays; `WORKSPACE_BINDING_CONFLICT` stays whenever a value is already present (existing handoff, overlay or phase inputs) and the provenance line reports only a written key. Reason: signpost 5a, the producer adds only what the consumer declares, and declared inputs are the one owner; a subroutine templating `[workspace]` without declaring it is caught by the existing dispatch check `subroutine-output-placeholder-unresolved`, so no second rule is added.
- Rejected: 1b (keeps the class, three schema edits, every future closed schema must remember; signpost 5b); 1c (two sources or migration of every recorded handoff); manifest-first-entry-only gate (breaks T4, B withdrew); outputs-path gate (second rule selecting the same set, A withdrew).
- Binding avoidance mechanisms: the gate is evaluated on the active variant only, never "any variant" (C F2); the provenance push and the agreement check use the same gate (C); `.claude/workflow/orchestrator/handoff-drafting.md` workspace sentence states the new rule in the same leaf (B,C); T4 stays green as a done-criterion.
- Consultants: B 1a (after R1-R4), C 1a. No standing dissent.
- Correction 2026-12-01 (A's, from leaf review slots/leaves-review-B.md B1-B4 and leaves-review-C.md): the agreement check runs whenever `inputs.workspace` holds a value or the gate wrote it, not only on the gate, so a conflicting overlay value on a non-declaring skill is still refused; only the provenance line uses the gate. "Active variant" means `activeRequiredEntries` applied to the SKILL.md manifest and to each route entry's manifest, never `allManifestEntries`. The write runs after route, overlay and required-entry resolution. A draft with no route counts SKILL.md only. This binds the earlier "use the same gate" line for the agreement check.
