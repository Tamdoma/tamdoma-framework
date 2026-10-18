# Plan: receiving-contract-draft

Slot A synthesis (`debate: no` — direct synthesis from brief + design).

## Decisions

- **D1 — One receiving selector, shared.** Move `ReceivingManifest`, `skillReceivingManifest`, `resolveReceivingManifest`, and `ReceivingContractError` out of `.claude/hooks/validation/validate-handoff-schema.ts` into `.claude/hooks/infrastructure/subroutine-registry.ts` (which both sides already import); `validate-handoff-schema.ts` imports them and re-exports `resolveReceivingManifest`, `ReceivingContractError` so existing import sites keep working. The draft in `handoff-resolver.ts` computes the effective route (first matching `blueprintContext.phases` entry for `input.phase` → `phase.route`, overridden by `userOverlay.route`, mirroring `resolveRouteEntries`' `override ?? phase?.route`) and selects the draft manifest through `resolveReceivingManifest(skillName, route)` whenever `ResolverInput.manifest` is `null`/`undefined`. `ResolverInput.manifest` stays as a test-injected override. `parseCliArgs` stops loading `getSkillInputs` so live drafts always take the selector.
- **D2 — Route propagated into the draft handoff.** `createDraftHandoff` sets `draftHandoff.route` from the matched phase's `route` when defined; `applyPassThroughFields` continues to let `overlay.route`/`existing.route` override. Manifest selection happens in `draft()` against the same effective route (overlay already applied to the inputs it reads), so the resolver never drafts a required key under a route the operator replaced.
- **D3 — `ia_pages` renamed to `ia_path` in `subroutines/finalize/composition-validator.md`.** Frontmatter `inputs.required` key, the Input table row (typed `path`, description naming `architecture.md`), Gate 0's `--secondary` sentence, and Gate 12's `<ia_pages>` placeholder and prose. The `check-candidate-bindings.js` CLI itself keeps the same argv shape (its usage already says `[ia-path]`); only the doc's placeholder name changes. No `ia_pages` alias is retained anywhere (B R1: a parsed page list is a different value, never a path alias).
- **D4 — `component_map` gets its own producer declaration.** `design-create-components/SKILL.md` gains a `produces:` entry: `key: component_map`, `output_path_pattern: /.spec/workspaces/[workspace]/deliverables/design/components/[project]/_component-map.json`, `format: file`, description naming the `_component-map.json` file inside the components deliverable. `.claude/workflow/skill-dependencies.yaml` is regenerated via `bun run generate:deps`; the manual `component_library_path` entry is preserved untouched. `design-create-components` is declared as the leaf's owned producer declaration; no other skill's `produces` keys change.
- **D5 — Blueprint phase inputs: `unit_specs_path` on composition-maps-finalize only.** `ecommerce-website.md`, `local-business-website.md`, `national-brand-website.md` each get `inputs: { unit_specs_path: /.spec/workspaces/[workspace]/context/writing/[project]/unit-specs/ }` on the `composition-maps-finalize` phase (interpolated-path convention matches `schema_recommendations_path` etc. at :145-153 of local-business-website.md). `component_map`, `ia_path`, `content_path` stay producer-bound (D4 + existing declarations); `component_root` and `output_path` stay overlay/operator-supplied (no producer or canonical path exists). Prep phases get no inputs: everything `prep/page-planner` requires resolves from producers.
- **D6 — Draft-time manifest variant handling is unchanged.** `activeRequiredEntries` already evaluates `variants[].when` against draft inputs and its caller merges overlay inputs first; that logic stays. Both sides (`activeRequiredEntries` and admission's `manifestInputsToValidate`) read the same selected manifest, so criterion 2's parity follows mechanically — asserted by the census test below.
- **D7 — Answers to "Open for the plan".**
  - *Whether the finalize gate's callers derive the IA page list inside the procedure from `ia_path`:* yes. The procedure reads the `architecture.md` itself: Gate 0 builds the SECONDARY unit file from `ia_path` rows; Gate 1 reads coverage from the same file; Gate 12 passes the path to `check-candidate-bindings.js`. `ia_path` stays a path input; no parsed list input is added.
  - *Which composition-spine recorded outputs the finalize run stages:* stage-2's `output/` (`templates/service.json`, `_composition-notes.md`, `_secondary-units.txt`, `_vocabulary-manifest.json`) as `output_path`; `family/component-library/` as `component_map` + `component_root`; `family/ia/architecture.md` as `ia_path`; `family/content/` as `content_path`; `family/design-system/` as `design_system_path`; `recordings/write-content/artifacts/unit-specs/` as `unit_specs_path` — matching stage-2 `handoff.json`'s own input set (`composition-spine/recordings/stage-2/handoff.json:8-16`, provenance in `composition-spine/recordings/README.md`).
- **D8 — Live run driver: `composition-spine/scripts/capture-finalize.ts`.** New thin driver over `.claude/workflow/scripts/lib/phase-capture.ts`'s `captureStage` (the leaf's declared dependency, merged on this worktree's base): `createAcceptanceConsumer` git-archives committed HEAD into `.temp/proof-34b/consumer-finalize`; `stageArtifacts` seeds the canonical deliverable paths from `family/` + `recordings/write-content/artifacts/` + `recordings/stage-2/output/`; `StageSpec` = `{ skill: 'design-create-compositions', phase: 'composition-maps-finalize', project: 'spine-plumbing', blueprint target: local-business-website }` with `operatorValues` supplying objective, `output_path`, `component_root`, `verified_inputs`, `user_confirmation`, and `outputs.{log_path,deliverable_dir}`. Recording lands under `recordings/finalize/` (handoff.json, draft-report.json, session.json, transcript-child.jsonl, captures/, output/, meta.json) using the same `<consumer>` tokenizing helpers; `recordings/README.md` gains a `finalize/` section. Session timeout basis: 1,800,000 ms (`session-trace.ts:14`); the single stage runs once, restart boundary is "re-run the script" (it deletes and rewrites its own recording dir).
- **D9 — Replay assertions extend `composition-spine.test.ts`.** A `describe('finalize recording')` block asserts the recorded finalize dispatch (one `design-create-compositions` child, pin check via `checkChildTier`), the drafted handoff's inputs (`ia_path` present, `ia_pages` absent), `draft-report.json` RESOLVED, and `_composition-notes.md` written. `stages.json` is untouched (stage 4 is the validation stand-in; this recording is separate evidence for the receiving-contract leaf).
- **D10 — Conflicts/notes.** None: design is the authority; nothing in the brief disagrees with the locked contract. Real limitation preserved: `unit_specs_path`'s phase value is an unsubstituted `[workspace]`/`[project]` template at draft time (existing convention for phase inputs; `validatePathSecurity` accepts `/.spec/` prefixes; the skill substitutes at read time). `component_root` remains operator-bound because the project component root has no producer/canonical pattern.
- **D11 — No new public interfaces; the moved functions keep signatures.** `draft()`'s `ResolverInput` gains no new required fields; `captureStage`'s `StageSpec` is consumed as-is (dependency leaf's entry, already merged).

## Read-first paths

- `.claude/hooks/infrastructure/handoff-resolver.ts` — `draft()` :1071-1102, `createDraftHandoff` :744+, `createDraftContext` :787+, `parseCliArgs` :1153+, `resolveRequiredEntries`/`resolveDependencyEntry` :975-1036.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveReceivingManifest` :1437-1455, `validateRouteContracts` :1233-1270, `manifestInputsToValidate` :758-770, export block :1618+.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveRouteEntries` :155, `readSubroutineInputs`, `resolveSubroutinePath` (new home for the selector).
- `.claude/skills/design-create-compositions/SKILL.md` — `inputs` manifest + `routes` map (:39-92).
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` — `inputs` frontmatter :6-27 (`ia_path`, `content_path`, `component_map`).
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — `inputs` frontmatter :10-36, Input table :49-54, Gate 0 :57-90, Gate 9 :270-272, Gate 12 :302-327.
- `.claude/skills/design-create-components/SKILL.md` — `inputs` :75-111, insertion point for `produces` before `routes:`.
- `.claude/workflow/skill-dependencies.yaml` + `.claude/workflow/scripts/generate-skill-deps.ts` — generated file + generator.
- `.claude/workspaces/website/blueprints/{local-business,ecommerce,national-brand}-website.md` — composition phases :110-122.
- `.claude/hooks/tests/handoff-resolver.test.ts` — `setBlueprintState` harness + `dependencyRegistry` stub style; extended for criteria 1-3.
- `.claude/hooks/tests/composition-spine.test.ts` — replay describe for criterion 5's recording.
- `.claude/hooks/tests/fixtures/composition-spine/` — `scripts/capture.ts` (recording-driver precedent), `recordings/stage-2/`, `family/`, `recordings/write-content/artifacts/unit-specs/`.
- `.claude/workflow/scripts/lib/phase-capture.ts` + `scripts/lib/context-acceptance-consumer.ts` — `captureStage`, `StageSpec`, `createAcceptanceConsumer` (dependency leaf phase-capture).
- `.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/` — recorded real `_component-map.json` output for draft/admission staging (design: "recorded design-create-components output", revision ccfe9dff).
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding; lessons note: generated files regenerate after the code edit, not before.

## Interfaces

- `resolveReceivingManifest(skill: string, route: string | null): ReceivingManifest` — moved, signature unchanged; now also called by `draft()`.
- `ReceivingContractError` — moved with the function; still `code: 'RECEIVING_CONTRACT_UNLOADABLE'`; thrown by `draft()` on missing/unparseable first-entry (parity with admission).
- `InputManifest` / `ManifestEntry` — unchanged (`hooks/types/contracts.ts`).
- `StageSpec` / `captureStage` — consumed unchanged (`phase-capture.ts`).
- Input keys: `component_map` (file, `_component-map.json`), `ia_path` (file, `architecture.md`), `component_library_path`, `content_path`, `design_system_path`, `unit_specs_path` (dir), `output_path`, `component_root`.

## Checklist (waves)

### Wave 1 — unit A (resolver + validator + declarations, shared file set none overlapping)

| # | Path | Change |
|---|------|--------|
| A1 | `.claude/hooks/infrastructure/subroutine-registry.ts` | Add `ReceivingManifest`, `skillReceivingManifest`, `resolveReceivingManifest`, `ReceivingContractError` (moved from validate-handoff-schema.ts). |
| A2 | `.claude/hooks/validation/validate-handoff-schema.ts` | Delete moved code; import + re-export the four names. |
| A3 | `.claude/hooks/infrastructure/handoff-resolver.ts` | `draft()` resolves effective route → `resolveReceivingManifest`; `createDraftContext`/`activeRequiredEntries` take the selected manifest; `createDraftHandoff` carries `phase.route`; `parseCliArgs` drops `getSkillInputs`. |
| A4 | `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` | `ia_pages` → `ia_path` (frontmatter, table, Gates 0/12). |
| A5 | `.claude/skills/design-create-components/SKILL.md` | `produces` entry for `component_map`. |
| A6 | `.claude/workflow/skill-dependencies.yaml` | `bun run generate:deps` after A5 lands. |

### Wave 2 — unit B (blueprints + capture driver + recording)

Depends on: A1-A6 (finalized input names and producer bindings exist first).

| # | Path | Change |
|---|------|--------|
| B1 | `.claude/workspaces/website/blueprints/{local-business,ecommerce,national-brand}-website.md` | `unit_specs_path` input on `composition-maps-finalize`. |
| B2 | `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-finalize.ts` | New driver over `captureStage`; stages `family/` + `recordings/` artifacts into canonical paths; operator-values file `scripts/operator-values/finalize.json`; writes `recordings/finalize/`. |
| B3 | `.claude/hooks/tests/fixtures/composition-spine/recordings/finalize/` + `recordings/README.md` | Real `claude -p` recording produced by running B2 (`akrogon run-check`); README section added. |
| B4 | `.claude/hooks/tests/composition-spine.test.ts` | `describe('finalize recording')` replay assertions. |

Serial-solo note: B2→B3→B4 is one unit (driver must run before assertions assert it); the plan therefore runs as a serial wave sequence, A then B — every wave holds ≤2 units of work but B internally is serial. With implement-issue's rule, two waves of dependent units = serial-solo (A implements everything itself).

## Docs

Agent/human docs touched: `composition-spine/recordings/README.md` (finalize section). One-line note: no other doc affected — `handoff-drafting.md` already describes route/overlay behavior generically; `orchestrator.md` untouched. `composition-validator.md` and the three blueprint files are themselves the changed contract/docs.

## Verification (per done-criterion)

| # | Criterion | Proof observation | Command | Size | Rerun trigger |
|---|-----------|-------------------|---------|------|---------------|
| 1 | Draft for each website blueprint's prep/finalize passes admission with real component map + IA file, no hand-added key | New test stages `declared-surfaces/recordings/components/output/_component-map.json` + composition-spine `family` artifacts under a temp `.spec` website workspace, runs real `draft()` per blueprint×phase, asserts RESOLVED with `component_map`/`ia_path` bound to staged paths and no `ia_pages`/`component_library_path` key added, then runs real `validateHandoffSchema` → `valid: true`. Red (pre-fix): `component_map` is never drafted — check `rc-draft-c1234`: 1 `implementation/check-rc-draft-c1234-1792275404727-3411904.log` | `akrogon run-check --name rc-draft-c1234 -- bun test ./.claude/hooks/tests/receiving-contract-draft.test.ts` (also runs 2-4) | seconds | resolver or validator contract edit |
| 2 | Keys resolver drafts as required == keys admission requires, every phase of every blueprint | Census case in same file: iterates every committed blueprint phase, computes admission set = `resolveReceivingManifest(skill, route)` → `manifest.required` (+ `one_of`/`variants` policy note) and resolver set = `draft()` field union; asserts equal. Red (pre-fix): `resolveReceivingManifest` not yet exported from subroutine-registry — same log | same command | seconds | new blueprint or new route manifest |
| 3 | Explicit phase input and overlay value still replaces drafted value | Cases in same file: phase `inputs:` value beats a staged canonical producer path; overlay `inputs.component_map` beats both; `userOverlay.route` selects a different route's manifest. Pre-fix baseline: 2/3 pass (precedence unchanged); the overlay-route case fails because drafts ignore routes — same log | same command | seconds | resolver precedence edit |
| 4 | Other skills keep dependency keys; `skill-dependencies.yaml` matches fresh generation | Case in same file: reads committed YAML, runs `generateYaml(collectSkillContracts())` in-process against a temp output, compares `input_producers` key sets and the new `component_map` entry's `producer_skill`/`output_path_pattern`. Red (pre-fix): `component_map` undefined — same log | same command (plus one live `bun run generate:deps` during B-wave regeneration, observed via `git diff` clean after commit) | seconds | any `produces:` edit |
| 5 | Fresh real finalize run through phase-capture reads `ia_path` in Gates 0 and 12, gates pass | New driver `capture-finalize.ts` runs one real `claude -p` session in an acceptance consumer; recorded `_composition-notes.md` shows Family Assignment + Candidate Bindings sections passing; replay test asserts `inputs.ia_path` in `handoff.json` + notes written. Red (pre-fix): `recordings/finalize/` absent — check `rc-draft-c5-red`: 1 `implementation/check-rc-draft-c5-red-1792275420369-3416698.log` | `akrogon run-check --name rc-c5 -- bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture-finalize.ts` then replay inside `bun test .claude/hooks/tests/composition-spine.test.ts` | minutes (one skill session, timeout basis 1,800,000 ms) | finalize procedure, phase-capture, or binding names edit |
| — | Leaf check | configured leaf check | `akrogon run-check --name cheap -- <checks.cheap>` (per akrogon.yaml) | minutes | final before implement complete |

No `merge_checks` or whole-suite requirement added (brief names none). The criterion-1..4 tests are committed red on the leaf branch before product code (commit 1ed35567c); the criterion-5 replay assertions are committed red (recording absent) in the same commit alongside B2's driver.

## Risks / watch items

- R1: `ResolverInput.manifest` override still honored — injected test manifests must keep precedence over the selector; a wrong order silently restores SKILL.md drafting. Guarded by the census + existing suite.
- R2: `ReceivingContractError` now reachable from `draft()` — a route's missing subroutine file turns a draft into a thrown error; same contract admission already enforces, but CLI callers see a new stderr shape. Kept deliberately (parity), noted in the leaf log.
- R3: The finalize live run needs a model API key inside the acceptance consumer; `launchSkillSession` inherits the parent env — if `ANTHROPIC_API_KEY` is absent the session cannot run and this leaf stops as operator-blocked (readiness.yaml has no `env:` names; `akrogon status` shows no `Missing:` lines at plan time).
- R4: `draftHandoff.route` writes phase route into the emitted handoff — `validateRouteContracts` treats it as an override equal to the phase route (no behavior change), but a stale draft handoff reused under a phase whose route changed now self-describes the old route; accepted because explicit route is meant to survive.

## Implementation notes

2026-10-18 — check.repair B: interpolate declared phase input templates while drafting, before existing/overlay precedence, as required for usable producer-to-reader inputs by brief criteria 1/5 and design system rule 1; D10’s assumption of downstream substitution is disproved by the captured handoff.
