# Design: persona-text-bounds

## Binding decisions, verbatim

### Persona cap
From `issues/chart/satellite-plan-fit/forks/persona-cap.md` Taken, operator answer 2026-10-18: "q3 - remove both caps", confirmed "Q3 1a". 1a: remove the `maxLength` on rendered `tone_of_voice` and `writing_instructions` and keep the meaningful-content minimum.

## Standing design
Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Current interpretation for this leaf:
- The real boundary is `generate-persona.ts` on a handoff plus one render through the new frozen renderer. No new machinery.
- A new renderer version is the existing release path (`freeze-renderer.ts`). Frozen folders are never edited, because built sites replay them by version.

## Leaf architecture
Owned surfaces: `.claude/skills/arch-define-entity/data/persona.schema.json`, a new version folder under `.claude/skills/dev-render-satellite/renderers/`, its expectations fixture under `test/fixtures/renderer-expectations/`, `scripts/render-sites.ts` (`RENDERER_VERSION`), `modules.json` (`renderer_version`), the tests the version bump touches.

Literal interfaces: the persona schema, `RENDERER_VERSION`, `renderer_upgrade` intents, `HALT` codes `persona_schema_invalid` and `PERSONA_SCHEMA_DRIFT`.

States and their consumers: persona valid or halted. Consumers: render, `persona-contract.ts`, `design-bootstrap-image-slots/scripts/load-model.mjs:14`, `verify-satellite-vocabulary-enums.ts:180-182` (enums only).

Exclusions: upgrading existing networks, generator template text, other schema fields.

Dependencies: `satellite-no-inert-form` (forms-wiring) also freezes the next renderer version. Both cannot take the same version folder, and `freeze-renderer.ts:74-79` refuses a second freeze of one version. This leaf freezes after it, on top of its version. (A)

Held disagreement (B F2, `issues/chart/satellite-plan-fit/slots/ptb-review-B.md`): B would fold both schema edits into `satellite-no-inert-form` so one freeze ships both. A keeps the separate leaf because that leaf's contract is already transferred and the door does not write a contract twice. The plan may still find the forms leaf's version unmerged and coordinate with it, but this leaf never edits that leaf's files.

Open for the plan: the version number (next minor or patch after the dependency's version), and which fixture-network build records follow the default.
