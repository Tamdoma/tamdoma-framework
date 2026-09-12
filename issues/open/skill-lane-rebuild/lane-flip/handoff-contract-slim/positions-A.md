# Position A: handoff-contract-slim

## Recommendation

Build the slim contract around one shared resolver: `resolveRouteSubroutines(skill, phaseRecord)` returns the route name (phase `route` key, absent = `default`) and its ordered subroutine entries from the skill's frontmatter `routes:` map. Every consumer that today reads `handoff.subroutines` switches to this resolver; the handoff itself carries work only.

Concretely:

1. **Envelope rejection**: `validateHandoffEnvelope` rejects `subroutines` and `libraries` keys with named errors (`handoff-subroutines-removed`, `handoff-libraries-removed`), and `outputs.deliverable_path` is rejected — `deliverable_dir` is the only deliverable field. `subroutines`/`libraries`/`deliverable_path` drop from `HandoffObject`, `ParsedHandoff`, and `HandoffOutputs` in `types/`.
2. **Phase record**: `ParsedPhase` gains `route?: string` and loses `subroutines` (blueprint phase keys per design: name, skill, checkpoint, actor, scope, parallelizable, route, repairs_with). `normalizePhase` parses it; `blueprint.schema.yaml` swaps the `subroutines` item field for `route` (string, route-name pattern).
3. **Phase binding checks** in `validateBlueprintContinuity` (renamed): phase name resolves → else `phase-not-in-blueprint`; `phase.skill !== handoff.skill` → `skill-not-allowed-in-phase`; `phase.scope !== (handoff.scope ?? null)` → `phase-scope-mismatch` (strict equality, nulls normalized); `phase.route` names a route absent from the skill's `routes:` → `phase-route-unknown` listing the declared route names. Skill with a `subroutines/` dir but no `routes:` map → same `phase-route-unknown` with an empty route list (the injector fails identically at dispatch; one error name keeps the vocabulary closed).
4. **Route-resolved consumers**: `resolveEffectiveInputManifest`, `resolveInPhaseInputProvenance`, output parity, `resolveEffectiveOwnership` (shared-promotion), `validate-parallel-execution.ts`, `manifest-enforcement`, `context-embed`, `phase-sequence`, and `integration-write-non-canonical` all take entries from the route resolver instead of `getCanonicalSubroutines(handoff)`. `getCanonicalSubroutines` is deleted.
5. **Output parity**: every `outputs_written` candidate of the route's subroutines must resolve inside `outputs.deliverable_dir`; a candidate equal to the declared `deliverable_dir` output is the directory itself, all others are files that must sit strictly inside it. `handoff_output_mode`, `hasCatalogFreeLogSkillPosture`, and `validateSubroutineOutputModes` are deleted; posture is `skill.outputType === 'log'` → `log_path` only, else `deliverable_dir` required. `validate-subroutine-output-posture.ts` and the six `handoff_output_mode` frontmatter keys go with it.
6. **Dispatch dir creation**: `pretool-skill.ts` creates `outputs.deliverable_dir` and `dirname(log_path)` after `normalizeInvocation`, before `runEnforcement`. Inside the validator, a required `type: path` input whose value equals or descends from `outputs.deliverable_dir` takes the forward-path branch (security only, no existsSync) — same treatment as in-phase producer provenance, now route-resolved.
7. **Full block messages**: `emit()` truncates every line at `MAX_CHARS` (260) — that is the F16 truncation. `pushBlock`/`pushWarn` for BLOCK and ERROR must print the untruncated line (message and meta) to stderr; keep truncation for INFO/NOTICE/WARN chatter.
8. **Preflight script**: new `.claude/hooks/scripts/validate-handoff.ts <skill> <handoff>` — parse JSON, run `validateHandoffSchema`, print every error, exit non-zero on any.
9. **Docs**: rewrite `orchestrator/handoff-schema.md` to the slim envelope (drop `subroutines`, `libraries`, `deliverable_path`, `handoff_output_mode` sections; add `route` semantics and the new error names). No `.claude/workflow/handoff-schema.md` exists — the orchestrator path is the only one.
10. **Resolver**: `handoff-resolver.ts` drops `--subroutines`, `libraries` handling, and `deliverable_path` drafting (it currently writes all three into drafts the new validator would reject).
11. **Fixtures/tests**: 7 JSON fixtures carry `subroutines` (4 under `dev-lens-connector/fixtures/handoffs/`, plus meta-create/design-pick/reference-pack); 32 test files reference `subroutines`. Rewrite to the new shape; add coverage for each new error name, removed rules, log-only skills, the F18 two-file parity case, and dir creation.

## The connector-lane fork (for rebuttal)

`integration-write-non-canonical.ts` authorizes Lens write commands by checking `handoff.subroutines` contains the owning subroutine, and `lens-connector-handoff.schema.json` selects input requirements through `subroutines` in seven `allOf` branches. All connector handoffs are `mode: direct` — no phase record, so no route name exists to resolve; the injector already defaults them to `default` (`doctor/provision/publish`).

- **F1 — this leaf's reading (recommended)**: the connector rule resolves the route's entries and checks ownership against them. Direct-mode connector handoffs get `default`, which contains `provision` and `publish` — so `ensure-*`/`upload`/`ensure-review-link` commands stay authorized. `pull`, `resolve`, `register-site-host`, `open-site-round`, `verify-closures` lose authorization until a blueprint phase names their route. The connector schema's `subroutines` conditions are deleted; input requirements become unconditional or key off a required input. This honors the locked interface (no `route` on the handoff) and records the limitation.
- **F2 — alternative**: add `route` to the handoff envelope for direct mode. One field restores full connector authorization and gives direct-mode dispatches a route carrier. Cost: contradicts the design's interface list, which is verbatim-locked — so this is a design conflict note, not a plan choice.

If B reads the design as permitting `handoff.route`, the deciding text is the interface list: "handoff JSON keys id, mode, blueprint, phase, skill, objective, inputs, verified_inputs, outputs.deliverable_dir, outputs.log_path" — no route. I read that as closed.

## Ambiguity flagged for rebuttal

"File-vs-dir is read from the subroutine's `outputs` type" has no clean literal reading: `outputs[].type: path` covers both files (`wireframe_notes`, `manifest_path`) and dirs (`deliverable_dir`, `run_workspace`), and `outputs_written[].type` exists on only 8 files with values like `text/plain`. My reading: the `outputs` list entry keyed `deliverable_dir` declares the directory; every other `outputs_written` candidate is a file that must resolve inside it. If B has a better reading of "outputs type", rebuttal settles it.

## Risks

- **R1 — owned-surfaces list is narrower than the blast radius.** The design names five files; `handoff.subroutines` is actually read by `shared-promotion.ts`, `manifest-enforcement.ts`, `context-embed.ts`, `phase-sequence.ts`, `library-injection.ts`, `integration-write-non-canonical.ts`, `handoff-resolver.ts`, `declared-output-window.ts` (`run_path` rule reads `deliverable_path`), `posttool-skill.ts` (template keys), `phase-actor.ts` (`ParsedPhase.subroutines`), `blueprint.schema.yaml`, and both handoff types. Leaving any reader on the deleted field silently degrades it (empty entries → wrong manifest, lost ownership resolution, dead batch gates). Plan must either touch them or consciously accept the degradation; library-injection/spawn-gate die in agent-lane-removal anyway.
- **R2 — blueprint phases still carry `subroutines:`** (132+ declarations across 11 blueprint files; zero `route:` keys today). After this leaf, every such phase resolves `default`, and the injector delivers the default route's subroutines — wrong content for e.g. `test-verify` scope `writing` phases — until blueprint-phase-split converts them. The validator passes (route `default` exists), so the failure is silent wrong-context injection, not a block. Record as a known interim state; blueprint-phase-split is the fix.
- **R3 — `deliverable_dir`-only widens write authority**: exact-file authority for single-file outputs becomes recursive-dir authority. Design accepts this ("keep deliverable_dir and log_path only"); the declared-output window and `run_path` rule must be re-audited for the dir-only world.
- **R4 — fixture churn**: 32 test files reference `subroutines`; several (parallel-execution, batch-prep, manifest-enforcement, library-injection suites) test behavior whose trigger field is deleted. Rewrites must distinguish "tested deleted machinery" from "tested surviving behavior via a deleted field".
- **R5 — `phase-scope-mismatch` strictness**: phases with `scope` set will now reject handoffs that omit `scope`. Today scope is a lookup disambiguator, not an equality check. Blueprint-mode handoffs authored without scope against scoped phases start blocking — intended per criterion 3, but it is a new rejection surface.
- **R6 — untruncated BLOCK lines**: removing truncation for BLOCK/ERROR means multi-KB stderr lines in hook output. The tool result wants the full list; the compact-log aesthetic for non-blocking levels is preserved.

## Simpler alternative

Keep `handoff.subroutines` as a checked copy (design option 11b) — the validator already had the mirror rules. Rejected by the operator: two mirrors contradicted each other (F16) and the model could pick targets. The route-in-skill design removes the whole class: one source of truth, no mirror to drift.

An even simpler rejected option: keep `deliverable_path` alongside `deliverable_dir`. Rejected by "keep `deliverable_dir` and `log_path` only" — one deliverable field, one parity rule.

## Acceptance evidence

- `bun .claude/hooks/scripts/validate-handoff.ts test-verify <fixture-with-subroutines>` prints `handoff-subroutines-removed` (and any other errors in full) and exits non-zero; same script on a clean handoff exits 0.
- Handoff naming phase route `bogus` on `test-verify` → `phase-route-unknown` listing `default, writing, mockup-content, foundation, render, render-minimal, fixture-final, remediation`.
- Handoff `scope: wrong` against a scoped phase → `phase-scope-mismatch`; `skill` mismatch → `skill-not-allowed-in-phase`; unknown phase → `phase-not-in-blueprint`.
- `admin-activate-workspace` (`output-type: log`) handoff with only `log_path` → valid; `write-content` without `deliverable_dir` → blocked.
- F18 case: subroutine declaring two `outputs_written` files, `deliverable_dir` covering both → valid; covering one → `output-parity-mismatch` naming the uncovered file.
- Dispatch-time: `pretool-skill` run leaves `deliverable_dir` and the `log_path` parent on disk before validation; a required `output_path` input equal to `deliverable_dir` is not reported missing.
- `bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify` → 0.

## Read-first list

- `.claude/hooks/validation/validate-handoff-schema.ts` (main rewrite)
- `.claude/hooks/infrastructure/subroutine-registry.ts` (`getCanonicalSubroutines`, `loadSubroutineOutputsWrittenResult`, `declaredOutputShape` to replace)
- `.claude/hooks/infrastructure/phase-actor.ts` (`ParsedPhase`, `normalizePhase` — add `route`, drop `subroutines`)
- `.claude/hooks/infrastructure/skill-registry.ts` (`readSkillFrontmatter` pattern for a `getSkillRoutes` helper, `outputType`)
- `.claude/hooks/validation/validate-parallel-execution.ts` (`inferPhaseDefaultSubroutines` → route resolution)
- `.claude/hooks/pretool/pretool-skill.ts` + `declared-output-window.ts` (dir creation, window authority)
- `.claude/hooks/infrastructure/hook-logger.ts` (`emit`/`trunc` — the truncation site)
- `.claude/hooks/infrastructure/enforcement/rules/{handoff-schema,manifest-enforcement,context-embed,phase-sequence,library-injection,integration-write-non-canonical}.ts` (field readers)
- `.claude/hooks/infrastructure/{handoff-resolver,shared-promotion}.ts` (writer + ownership resolver)
- `.claude/skills/_shared/scripts/inject-context.ts` (route resolution already merged — mirror its semantics)
- `.claude/workflow/orchestrator/handoff-schema.md` (doc rewrite)
- `.claude/schemas/blueprint.schema.yaml` (`subroutines` → `route`)
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` + `fixtures/handoffs/` (connector lane)
- `.claude/hooks/tests/test-handoff-schema-*.ts`, `test-handoff-resolver.ts`, `test-parallel-execution-mandate.ts`, `test-integration-write-non-canonical.ts` (fixture rewrites)
- `learnings/LESSONS.md` (regenerate generated files after rebase)
