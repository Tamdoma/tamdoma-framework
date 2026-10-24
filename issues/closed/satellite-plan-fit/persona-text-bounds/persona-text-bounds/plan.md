# Plan: persona-text-bounds

Debate: off (`debate: no`). Synthesized directly from brief + design + live surfaces.

## Decisions

- **D1 — Remove both `maxLength` caps from the persona schema.** `.claude/skills/arch-define-entity/data/persona.schema.json`: delete `"maxLength": 200` on `tone_of_voice` (:60) and `"maxLength": 400` on `writing_instructions` (:65). `minLength` 40 and 80 stay. Nothing else in the file changes.
- **D2 — New renderer version is 1.8.4.** Dependency `satellite-no-inert-form` landed and froze 1.8.3 (worktree head `d29a596f0`), so `freeze-renderer.ts:74` refuses that version. The schema relaxation changes no emitted bytes (fixture personas already fit the caps); repo history uses patch bumps for non-visible fixes (1.8.1, 1.8.2, 1.8.3), minor bumps for user-visible features. Set `RENDERER_VERSION = "1.8.4"` in `scripts/render-sites.ts:72` and `"renderer_version": "1.8.4"` in `modules.json`, then run `scripts/freeze-renderer.ts` once: it bundles `renderers/1.8.4/render.js`, copies `modules.json` + `assets/` (including the edited `persona.schema.json`), writes `closure.json`/`runtimes.json`, and records `test/fixtures/renderer-expectations/1.8.4.json` via `record-expectations.ts --record`. Commit the generated folder and fixture as frozen output.
- **D3 — One fixture build-record pin tracks the default.** `test/favicon-e2e.test.ts:351` hardcodes `to_version: "1.8.3"` for the exhausted-upgrade scenario (the current default renderer): bump it to `"1.8.4"`, matching what the 1.8.2 and 1.8.3 freezes did. No other file pins the default version; `chrome-copy-e2e-run.ts` and `photo-gate.test.ts` read it from `modules.json`/`RENDERER_VERSION`. No fixture-network build records exist under `test/fixture-network/`; the run-time records resolve `RENDERER_VERSION` per build.
- **D4 — Commit tests before product code.** The new `persona-bounds.test.ts` and the two new cases in `generate-persona.test.ts` land first (Test-Change trailer on the existing-file change), so the red states are recorded in `plan.md` against the current code.
- **D5 — No live-replay proof needed.** The brief's boundaries are the generator plus one frozen-bundle render; `persona-bounds.test.ts` runs the real `render.js` over a real fixture site end to end. No network build records change hands, matching "Not promised: upgrading existing networks".

## Read-first

- `issues/open/satellite-plan-fit/persona-text-bounds/persona-text-bounds/design.md` — locked decisions, dependency note
- `.claude/skills/arch-define-entity/data/persona.schema.json` — the two caps to remove (:57-66)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` — `personaSchemaValidator()` (:625-642), template rendering (:427-428, :576-583)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION` (:72), pin semantics (:148-165)
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — freeze + expectation recording, `ASSET_FILES` includes `persona.schema.json`
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — closure check, `stagePersonasFor`, `verifySourceDrift`
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `buildFixtureSites`, `linkOrSandboxClaude`
- `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` — `to_version` pin (:351)
- `.claude/skills/arch-define-entity/test/generate-persona.test.ts` — `runPersona`/`baseHandoff` helpers
- `learnings/LESSONS.md` — frozen-mirror sync pattern (2026-09-29 kind lesson); re-checkout generated files before clean-tree assertions

## Needed interfaces

- `personaSchemaValidator(): ValidateFunction<Persona>` — live-schema validator the tests exercise for minLength
- `renderers/<v>/` freeze contract: `render.js`, `modules.json`, `assets/` (schema copies), `closure.json`, `runtimes.json`, `renderer-expectations/<v>.json`
- Frozen-bundle validation seam: `assertSchema(validatePersona, persona, "PERSONA_SCHEMA_DRIFT")` inside `render.js` `loadModel`; schema loaded cwd-relative from `assets/.claude/...`
- `generatePersona(handoff)` — halts `persona_schema_invalid` on schema failure; writes `persona.json` + log otherwise
- `slot-plan.json.persona_id` must equal `persona.persona_id` (`SLOT_PLAN_DRIFT`); tests patch it when swapping personas

## Units

Serial-solo (all surfaces overlap through the version constant and the one schema file; one wave of one unit).

- **U-1 — Persona bounds + renderer 1.8.4** (slot A implements directly)
  Owns: `.claude/skills/arch-define-entity/data/persona.schema.json`, `.claude/skills/dev-render-satellite/scripts/render-sites.ts`, `.claude/skills/dev-render-satellite/modules.json`, `.claude/skills/dev-render-satellite/renderers/1.8.4/**` (generated), `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.4.json` (generated), `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` (:351 pin), test files already committed under D4.
  Steps: tests commit → schema edit → `RENDERER_VERSION`/`modules.json` bump → `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` → favicon pin bump → verify.
  Verify: criterion proofs below.

## Criterion proofs

| # | Boundary | Before/after | Failure it catches | Proof command | Size | Rerun trigger |
|---|----------|--------------|--------------------|---------------|------|---------------|
| 1 | `generatePersona` + frozen `renderers/<RENDERER_VERSION>/render.js` over a real fixture site | before: `persona_schema_invalid` on `tone_of_voice` > 200; after: persona.json written, dist rendered | cap restored, or generator/renderer schema divergence | `bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts -t long_inputs_render_persona_beyond_former_caps` and `bun test ./.claude/skills/dev-render-satellite/test/persona-bounds.test.ts -t "long-input persona renders"` | seconds / minutes | schema or freeze change |
| 2 | `personaSchemaValidator()` and frozen `render.js` on short values | before/after: `minLength` errors, `PERSONA_SCHEMA_DRIFT` on 39-char tone and 79-char instructions | minLength lost with the caps | `bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts -t persona_schema_minlength_still_rejects_short_voice_fields` and `bun test ./.claude/skills/dev-render-satellite/test/persona-bounds.test.ts -t "short tone_of_voice"` | seconds | schema edit |
| 3 | every `renderers/<v>/closure.json` vs on-disk bytes (1.0.0-1.8.3) | unchanged | a touched frozen folder or missing expectation | `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` (closureCheck + reproduction per version) | minutes | any renderer change |
| 4 | copied `renderers/1.8.4/` with `tone_of_voice.maxLength` restored in its own assets schema | after: `PERSONA_SCHEMA_DRIFT` on the long persona | frozen copy not actually validating, or live-schema leak | `bun test ./.claude/skills/dev-render-satellite/test/persona-bounds.test.ts -t "one maxLength restored"` | seconds | freeze or asset-copy change |
| 5 | whole skill suites | pass | any regression | `bun test ./.claude/skills/arch-define-entity ./.claude/skills/dev-render-satellite` | minutes | every change |

## Test red record (plan time)

- `check gen-persona-bounds`: `long_inputs_render_persona_beyond_former_caps` fails with `persona_schema_invalid` — `data/tone_of_voice must NOT have more than 200 characters` (log `implementation/check-gen-persona-bounds-1792344190126-381166.log`).
- `check gen-persona-minlength`: `persona_schema_minlength_still_rejects_short_voice_fields` passes (minLength already enforced; documents preserved behavior, not missing behavior) (log `implementation/check-gen-persona-minlength-1792344193046-383087.log`).
- `check renderer-persona-bounds`: long-input and restored-cap tests fail with `persona_schema_invalid` in `composeLongPersona` (generator-side red; renderers/1.8.4 also absent); short-field test already red→green boundary works — it passed because 1.8.3's frozen schema still enforces minLength (log `implementation/check-renderer-persona-bounds-1792344253442-436891.log`).

## Acceptance criteria (from brief)

1. Long-input handoff: `generate-persona.ts` writes the persona, new default renderer renders without `PERSONA_SCHEMA_DRIFT` — proofs 1.
2. Short fields rejected by `personaSchemaValidator()` (minLength error) and by the new renderer (`PERSONA_SCHEMA_DRIFT`), one field at a time — proofs 2.
3. Renderers 1.0.0-1.8.3 unchanged against `closure.json` — proof 3.
4. Restored `maxLength` in the new frozen copy turns criterion 1 red at render — proof 4.
5. `bun test .claude/skills/arch-define-entity .claude/skills/dev-render-satellite` passes — proof 5.

## Open limitation

Existing built networks keep their pinned renderer versions and old schema caps; this leaf ships the new default only (brief: upgrading existing networks not promised).

## Docs touched

- No agent or human doc affected: `arch-define-entity/SKILL.md` and `dev-render-satellite/SKILL.md` name no length bounds; no doc references `maxLength` 200/400.
