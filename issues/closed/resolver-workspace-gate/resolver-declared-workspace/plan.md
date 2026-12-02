# Plan: resolver-declared-workspace

Slot A plan.synthesis, 2026-12-01. Base: 01b06a57e2e2637d84465fdfa3e1c21bffc66176.

## Read-first paths

- `.claude/hooks/infrastructure/handoff-resolver.ts` — `createDraftHandoff` (lines ~742-751: unconditional write + early agreement), `draft()` (lines ~1161-1215: route resolution, census, pass, provenance push ~1182-1188, final agreement ~1213-1215). The leaf's whole product surface.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveRouteEntries`, `loadSubroutineInputs`, `readSubroutineInputs`, `resolveReceivingManifest` (existing exports to compose; no edit needed).
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillByName(name)?.inputs` for the SKILL.md frontmatter manifest.
- `.claude/hooks/tests/handoff-resolver.test.ts` — T4/T5 (~lines 3081-3162) and the harness (`setBlueprintState`, `existsFromSet`, `draftPrep` pattern); new criterion tests extend this file.
- `.claude/workflow/orchestrator/handoff-drafting.md` line 59 — the one sentence to rewrite.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` + `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` `validateForHalt` — product contract for criterion 1 (signpost 4a).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — `workspace` declared only in the `prep` variant's `required` (never `go_live`/`bring_up`/`review_deploy`); `routes:` prep/bring-up/review-deploy/go-live.
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — declares `workspace` in its `prep` variant.
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md` — declares no `workspace` anywhere.
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` — declares `workspace` unconditionally; entry 7 of 9 in the `page-assembly-prep` route (the #451 case).
- `.claude/workspaces/website/blueprints/local-business-website.md` — `deployment-go-live` phase (skill dev-cf-workers-deploy, scope go_live, route go-live, no inputs) and `deployment-prep` (route prep, no inputs).
- `docs/reference-index.md` → `.claude/hooks/AREA.md` — runner semantics: `bun test` runs from repo root, `bunfig.toml` preload sandboxes `.spec/`; `hooks:typecheck` typechecks tests too.
- `learnings/LESSONS.md` — no lesson touches resolver drafting; nothing applied.

## Decisions

- **D1. Predicate shape.** One pure helper `receiverDeclaresWorkspace(skillName, routeEntries, draft)`: true when `activeRequiredEntries(manifest, draft)` contains `key: 'workspace'` for the SKILL.md frontmatter manifest (`getSkillByName(skillName)?.inputs`, never the `ResolverInput.manifest` census override and never `allManifestEntries`) or for any route entry's manifest loaded through the existing `loadSubroutineInputs` export (null/unparseable = not declaring; admission owns those errors). Route entries are the `entries` array `resolveRouteEntries` already returns inside `draft()`; empty entries mean SKILL.md only.
- **D2. Call site (answers "Open for the plan" 1).** The write runs inside `draft()` exactly where the final `assertWorkspaceBindingAgrees` call sits today: after `applyRemainingOverlayInputs(context)`, before `applyStrategyPathBinding(context)`. At that point blueprint phase inputs, existing handoff inputs, overlay inputs and blueprint bindings are all in `draftHandoff.inputs`, so `deploy_action` is present for variant evaluation; nothing later mutates `inputs` (strategy binding only rewrites strategy keys in place, log-path fill touches `outputs`).
- **D3. Write and agreement in one helper (answers "Open for the plan" 2).** One `applyWorkspaceBinding(context)` step, in this order:
  1. If `input.workspace !== undefined` and `draftHandoff.inputs.workspace !== undefined` (a value exists from existing handoff, overlay, phase inputs or blueprint bindings) and they differ → throw `WORKSPACE_BINDING_CONFLICT` naming both values (existing `assertWorkspaceBindingAgrees`, unchanged text). Presence is key-present-and-not-undefined; an empty string is a present conflicting value, matching today's final-check behavior for overlay empty strings.
  2. Else if `input.workspace !== undefined`, the key is absent, and `receiverDeclaresWorkspace(...)` → write `inputs.workspace = input.workspace`, push exactly one `resolved_fields` entry `{key: 'workspace', status: 'RESOLVED', source: 'cli_arg', verification_required: false, value}`, and remove bookkeeping for the key the census pass created before the value existed (D4).
  3. Otherwise nothing: no write, no provenance, no agreement error. An existing supplied value with no `--workspace` passes through untouched (the whole step is gated on `input.workspace !== undefined`, as today).
  `createDraftHandoff`'s pre-merge write (lines ~745-750) is deleted, so the only producer of the key in a draft that never had one is this step. The pre-pass provenance push at ~1182-1188 (`!context.manifestEntriesByKey.has('workspace')`, the all-variant map — design B1) is deleted; the write-time push in step 2 replaces it.
- **D4. Census bookkeeping reconciliation.** When the census (receiving-manifest active required entries) declares `workspace` and no source supplied it before the pass, `resolveDependencyEntry` records `missing_fields` `{key: 'workspace', source: 'skill_manifest'}` and a `next_steps` `{type: 'ask_user', field: 'workspace'}` before the gate write runs. Step 2's write therefore also removes exactly those two entries (key `workspace` in `missing_fields`; entries with `field === 'workspace'` in `next_steps` — such entries only ever arise from the workspace input itself because `handledInputKeys` makes the pass single-visit per key). It touches nothing else: `verification_actions` never carries workspace (no canonical candidates, `type: string`), `ambiguous_fields` cannot (workspace is never a path entry), and no `resolved_fields` entry exists to remove. When `--workspace` is absent the write does not happen and the missing report correctly stays. When a value was already present the pass resolved it through the generic draft-value branch with its own provenance and no `cli_arg` line is pushed — the key was not written.
- **D5. Provenance semantics.** "The key was written" = step 2 executed the assignment (the key was absent before). A key already holding an agreeing value is not written, so no `cli_arg` line; this matches the pre-existing behavior for values from phase inputs/existing handoff (they never reported `cli_arg` on the agreeing path today either — the old block keyed on the census map, not the value's origin — and the brief requires only that provenance is reported when written).
- **D6. Variant evaluation input for the predicate.** `activeRequiredEntries(manifest, draftHandoff)` directly: at the call site `draftHandoff.inputs` is the fully merged post-resolution object, so no census-style overlay copy is needed. Variant `when` clauses can also match top-level draft keys (`blueprint`); using the draft itself preserves that.
- **D7. `resolveReceivingManifest` first-entry choice unchanged** (answers "Open for the plan" 2nd item): this leaf reads every route entry only for the workspace predicate and does not change admission.
- **D8. Conditional frontmatter additions: none.** Live re-scan on this base (SKILL.md + every subroutine frontmatter vs body/`outputs_written` `[workspace]` uses): every consumer of `inputs.workspace` or `[workspace]` in `outputs_written` declares `workspace` (`prep/forms-provision`, `prep/offer-reservation`, `finalize/forms-declaration`); `cast-draft-changelog` scripts read `inputs.workspace_root`, a different key. No skill or subroutine frontmatter gains an input.
- **D9. No schema edits, no envelope change, no substitution changes** (design exclusions). dev-cf-workers-deploy, dev-lens-connector, cast-draft-changelog schemas stay exactly as-is; they are the product contract the tests validate against.
- **D10. Tests live in `.claude/hooks/tests/handoff-resolver.test.ts`** (design: smallest test at the real boundary — the `draft` function plus the skill's own schema validator). They construct drafts in-process like T4/T5, read the real blueprint/skill manifests through the harness temp root (copied skill definitions), and read the deploy schema file + `validateForHalt` from `sourceRoot` (the harness copy excludes `data/`; schema content is identical on the leaf branch because this leaf edits no schema). No new proof machinery: runner is the existing `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts`.
- **D11. Note for review (brief/design disagreement: none found).** Brief and design agree; design correction of 2026-12-01 (agreement whenever a value exists, write after resolution) is binding and fully reflected in D2-D5.

## Interfaces needed (all existing)

- `resolveRouteEntries(skillName, phase, routeOverride)` → `{ route, entries }` — already imported in handoff-resolver.
- `loadSubroutineInputs(skillName, entryId)` → `InputManifest | null` — existing export in subroutine-registry (import added).
- `getSkillByName(skillName)?.inputs` — existing export in skill-registry (import added; `skillLogPath` already imported from the same module).
- `activeRequiredEntries(manifest, draft)` — already module-local in handoff-resolver.
- `validateForHalt` — `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` (test import only).

## Waves and units

Every wave holds exactly one unit (the product change, the test file change and the doc sentence are one coherent resolver change; splitting them serves no one) → **serial-solo**: implement-issue's rule has A implement this plan itself with no workers.

### Wave 1 — U1: resolver gate, tests, doc sentence

Owns:
- `.claude/hooks/infrastructure/handoff-resolver.ts` — delete the pre-merge write in `createDraftHandoff`; delete the pre-pass provenance push; add `receiverDeclaresWorkspace` + `applyWorkspaceBinding` per D1-D5 at the D2 call site; import additions.
- `.claude/hooks/tests/handoff-resolver.test.ts` — new criterion tests T-C1, T-C2, T-C3b, T-C4 (written and committed red-first at plan.synthesis); T4/T5 and `workspace overlays cannot replace a supplied workspace` must stay green unmodified.
- `.claude/workflow/orchestrator/handoff-drafting.md` — line 59 sentence becomes the declared-input rule.

Depends on: nothing. Shared test resources: none (all tests in-process, sandboxed `.spec`, no network, no paid calls — signpost 7a).

## Doc checklist (one line each)

- `.claude/workflow/orchestrator/handoff-drafting.md` — line 59 rewritten to the declared-input rule (in U1).
- No other doc affected: grep of `.claude/workflow/orchestrator/*.md`, `.claude/docs/*.md`, `orchestrator.md` for `inputs.workspace` write statements finds only line 59; `cli_arg` has no consumer outside the resolver (the report field is the consumer contract).

## Criterion verification map

Runner for all: `akrogon run-check --name <label> -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` (exists at AKROGON_BASE; 143 pass in 2.7 s at baseline, log recorded). Each run-check uses `-t '<test name pattern>'` to scope to the planned criterion tests where the file-level run is not needed. Sizes: seconds. Rerun trigger: any edit to handoff-resolver.ts or the test file. No paid calls anywhere in this leaf; no budget applies.

### Criterion 1 — go_live draft carries no `inputs.workspace` and passes the deploy schema unedited

- **Test T-C1** `go-live draft with deploy_action go_live carries no inputs.workspace and passes the deploy handoff schema`: `setBlueprintState('website/local-business-website', 'deployment-go-live')`; `draft({skillName: 'dev-cf-workers-deploy', mode: 'blueprint', blueprint: 'local-business-website', phase: 'deployment-go-live', workspace: 'website', dependencyRegistry, existingHandoff: {id: '...', inputs: {project_root: '<ws artifact root>', project_config_path: '...', registry_path: '...'}}, userOverlay: {inputs: {deploy_action: 'go_live', confirm_cutover: false}, outputs: {log_path: '.temp/handoff-resolver-tests/path-policy.md'}}, fileExists: existsFromSet([...])})`. Assert `inputs.workspace` undefined; assert no `resolved_fields` entry with key `workspace`; assert `validateForHalt(deploySchema, report.draft_handoff)` is `ok: true` (schema loaded from `sourceRoot/.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`; the whole draft object validates because the schema constrains only `inputs`).
- **Observation**: real boundary = the draft function + the skill's own ajv validator; state before = base draft carries `inputs.workspace: 'website'` and schema fails `data/inputs must NOT have unevaluated properties` (proven in charting proof P1/P2); after = no key, schema passes. Product failure caught: #949's INVALID_HANDOFF at validation/preflight.
- **Proof command**: `akrogon run-check --name c1-go-live-schema -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts -t 'go-live draft with deploy_action'`. Size: seconds. Rerun trigger: product or test edit.
- **Red at planning**: natural red on base — log `implementation/check-c1-go-live-schema-1796119717401-2713421.log`, exit 1: `error: A go-live receiver declares no workspace input, so the resolver must not write one / Expected: undefined / Received: "website"` — the unconditional write puts the key in inputs. The schema assertion behind it (ajv `unevaluated properties`) is already proven by charting proof P1 on the same base.
- **Condition cases**:
  - C1-a (the write is gated at all — key absent for non-declaring active variant): the base product violates this condition, so the base red run above is its red proof; no mutation needed.
  - C1-b (active-variant evaluation, never any-variant): mutation shown red — temporary edit gating the write on `allManifestEntries` of the SKILL.md manifest (the prep variant declares workspace, so `go_live` still receives the key), discarded after the run. Log `implementation/check-c1-go-live-mutation-anyvariant-1796119818612-2716703.log`, exit 1: same core assertion failure `Expected: undefined / Received: "website"`. The test fails whenever the key appears on a `go_live` draft, however the gate went wrong.
  - C1-c (deploy_action present for the predicate): the test supplies it through overlay inputs, which only enter `draftHandoff.inputs` during the resolution pass — if the predicate ever evaluated the pre-pass draft it would see no `deploy_action`, no variant would match, and T-C3b (same mechanism, positive direction) would lose its write and go red. Traced pairing with T-C3b; no separate case. The call site itself is post-pass by construction (D2), so the violation cannot exist in the implementation without moving the call site, which the implementation review sees in the diff.

### Criterion 2 — direct-mode dev-lens-connector draft carries no `inputs.workspace`

- **Test T-C2** `direct dev-lens-connector draft with --workspace carries no inputs.workspace and reports no workspace provenance`: `draft({skillName: 'dev-lens-connector', mode: 'direct', workspace: 'website', dependencyRegistry, userOverlay: {route: 'default', outputs: {log_path: '.temp/handoff-resolver-tests/path-policy.md'}}})` in the no-state sandbox. Assert `inputs.workspace` undefined and no `resolved_fields` `workspace` entry.
- **Observation**: direct mode exercises the `readSubroutineInputs` scan over route `default` (doctor/provision/publish declare no workspace) plus the empty SKILL.md inputs. Product failure caught: unconditional write reaching closed-schema skills (dev-lens-connector's own schema is additionalProperties-false).
- **Proof command**: `akrogon run-check --name c2-lens-direct -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts -t 'direct dev-lens-connector'`. Size: seconds.
- **Red at planning**: natural red on base — log `implementation/check-c2-lens-direct-1796119723873-2713818.log`, exit 1: `Expected: undefined / Received: "website"` at the key assertion. The provenance assertion behind it would also fail on base because the pre-pass push fires unconditionally when the census map lacks workspace.
- **Condition cases**: the no-route variant of the scan ("A draft with no route counts SKILL.md only") is exercised because direct mode with only an overlay route resolves entries for `default`; the strict no-route case is the same code path with `entries: []` and needs no separate case beyond T-C2's assertions (the predicate input differs only by an empty array).

### Criterion 3 — declaring receivers still receive the key

- **T4 part (forms-provision obligation)**: existing test T4 (lines 3081+) proves it; design locks it green. No new test. Proof: the file-level green run.
- **Test T-C3b** `dev-cf-workers-deploy prep draft with --workspace writes inputs.workspace with cli_arg provenance and no missing report`: `setBlueprintState('website/local-business-website', 'deployment-prep')`; fresh draft (no existing workspace anywhere): `existingHandoff: {id: '...', inputs: {project_root: ..., project_config_path: ...}}`, `userOverlay: {inputs: {deploy_action: 'prep'}, outputs: {log_path}}`. Assert `inputs.workspace === 'website'`; exactly one `resolved_fields` workspace entry with `source === 'cli_arg'`; `missing_fields` has no key `workspace`; `next_steps` has no `field === 'workspace'`.
- **Observation**: the census (`prep/emit-deploy-config` first entry) declares workspace in its prep variant, so without reconciliation the pass reports the key missing before the write; the test proves write + reconciliation + provenance together. Product failure caught: orchestrator halting a fresh prep draft asking the user for a value the resolver itself supplies.
- **Proof command**: `akrogon run-check --name c3-prep-write -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts -t 'dev-cf-workers-deploy prep draft'`. Size: seconds.
- **Red at planning**: natural red on base — log `implementation/check-c3-prep-write-1796119726711-2714048.log`, exit 1: provenance assertion fails with `Received: "existing_handoff"` (expected `cli_arg`). The pre-merge write makes the pass resolve the key through the draft-value branch and suppresses the pre-pass push, so base never reports `cli_arg` for a declaring receiver. (`inputs.workspace` itself is present on base through the unconditional write, and the missing-report assertions pass on base — the value is not the red part; the provenance is.)
- **Condition cases**:
  - C3-a (write happens for declaring receivers): base satisfies it, so mutation shown red — temporary edit removing the unconditional write in `createDraftHandoff`, discarded after the run. Log `implementation/check-c3-prep-write-mutation-1796119768220-2715356.log`, exit 1: the draft throws `WORKSPACE_BINDING_CONFLICT` at the unconditional final agreement because no writer ever ran — the missing write surfaces as a failing draft, proving the test cannot pass without a write path. On the implemented shape the equivalent violation (write gated off for declaring receivers) leaves `inputs.workspace` absent and fails the value assertion in the same test.
  - C3-b (bookkeeping reconciled — no contradictory missing entry): same mutation run shows the census missing entry survives when no write happens; the implemented violation shape (write present, reconciliation absent) is the same observable in reverse and fails the `missing_fields`/`next_steps` assertions. Traced: the reconciliation in D4 removes exactly the entries the pass creates for a key the write later satisfies; an implementation skipping it cannot pass the two assertions.
  - C3-c (provenance reported only when written): negative direction proven by T-C2's base red above (cli_arg pushed for a non-written key); positive direction by T-C3b's base red (written-but-misreported on base, correctly reported after).

### Criterion 4 — conflict refusal and no-write/no-synthesis cases

- **Existing coverage (stay green, no edits)**: T5 (declaring receiver, differing existing value refused naming both values; no `--workspace` synthesizes nothing; existing value survives) and `workspace overlays cannot replace a supplied workspace` (declaring receiver, overlay 'seo' and '' both throw).
- **Test T-C4** `non-declaring receiver refuses a conflicting workspace from overlay or existing handoff`: direct-mode `dev-lens-connector`, `workspace: 'website'`:
  1. `userOverlay: {inputs: {workspace: 'seo'}, outputs: {log_path}}` → throws `WORKSPACE_BINDING_CONFLICT` naming `'seo'` and `'website'`.
  2. `existingHandoff: {id, inputs: {workspace: 'seo'}}` → throws `WORKSPACE_BINDING_CONFLICT` naming both.
  3. Positive control: `userOverlay: {inputs: {workspace: 'website'}, ...}` → no throw, `inputs.workspace === 'website'`.
  Assert thrown messages contain both values (assertThrowsWith + assertContains, the T5 pattern).
- **Observation**: the post-resolution agreement running whenever a value exists (design correction); product failure caught: silently overwriting user-supplied overlay intent on receivers the gate does not write for.
- **Proof command**: `akrogon run-check --name c4-conflict -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts -t 'non-declaring receiver'`. Size: seconds.
- **Red at planning**: green on base (log `implementation/check-c4-conflict-baseline-1796119740273-2714522.log`, exit 0 — the unconditional write plus unconditional final agreement already throw), so the deliberate violation: temporary edit gating the final agreement on the census declaring workspace (the pre-correction shape from design B-correction), discarded after the run. Log `implementation/check-c4-conflict-mutation-1796119754175-2714894.log`, exit 1: `error: A differing overlay inputs.workspace must be refused even when the receiver declares no workspace: expected function to throw` — the conflicting overlay passes silently, exactly the regression the correction forbids.
- **Condition cases**: "no `--workspace` writes nothing and keeps an existing supplied value" is T5's existing assertions on a route-declaring receiver; the non-declaring pass-through is the same merged-inputs path (createDraftHandoff no longer writes, so with no CLI there is simply no writer) — traced: after the leaf, the only writer is D3 step 2, which is gated on `input.workspace !== undefined`; no case needed beyond T5.

### Whole-file green

- `akrogon run-check --name resolver-file-green -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` must end green at implement end (T4/T5/overlays unchanged); the brief names no whole-suite requirement beyond the leaf's own tests, and `merge_checks` is owned by the land run, not this plan.
- `bun run hooks:typecheck` through the configured `cheap` check is the merge-owned surface; no separate plan proof.

## Budget note

No paid launches anywhere in this leaf: all proofs are in-process bun tests, seconds each. `AKROGON_SESSIONS`/`AKROGON_SESSION_MINUTES` do not apply. The env names GOOGLE_OAUTH_* declared in repo config are unused by every proof command here; `akrogon status` shows no `Missing:` lines.

## Implementation notes

- 2026-12-01 (check.fix, F1 repair decision, refines D3 within its scope): the pre-pass agreement must also cover the pre-overlay merged inputs. `createDraftHandoff` regains its agreement check on the merged phase-inputs-plus-existing value — without the write — so a saved conflicting `inputs.workspace` is refused before `applyRemainingOverlayInputs` can overwrite it, while the post-pass agreement in `applyWorkspaceBinding` still covers overlay-originated values. Both layers agree with criterion 4's wording (a differing existing handoff or overlay value is refused); neither weakens the gate.
- 2026-12-01 (plan.synthesis): baseline before the test commit — `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` 143 pass / 0 fail (log `implementation/check-plan-resolver-baseline-1796119031298-2676394.log`); after the test commit 144 pass / 3 fail, the only reds being T-C1, T-C2 and T-C3b (log `implementation/check-resolver-file-after-tests-1796119843134-2718308.log`), confirming no existing expectation broke. `bun run hooks:typecheck` green (log `implementation/check-plan-typecheck-1796119835748-2717064.log`). Tests committed red-first in cc26dee2e6 with the Test-Change trailer.
- 2026-12-01: one imprecise scan in the synthesis evidence — the C3 run `-t 'prep draft with --workspace'` also matched T4 (which passed); the scoped proof command uses `-t 'dev-cf-workers-deploy prep draft'`, matching only T-C3b.
