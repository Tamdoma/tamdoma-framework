# Brief: persona-text-bounds

## What
- `.claude/skills/arch-define-entity/data/persona.schema.json`: remove `maxLength` from `tone_of_voice` (`:60`) and `writing_instructions` (`:65`). Keep both `minLength` values. (operator 2026-10-18, 1a)
- The renderer validates the persona against its own frozen schema copy (`renderers/1.7.0/render.js:10576`, `:10665`, cwd set to the version's `assets/` at `:18460`), so the source edit alone does not reach rendering. Freeze a new renderer version with `scripts/freeze-renderer.ts` after the schema edit and make it the default (`scripts/render-sites.ts:72`, `modules.json:2`). Existing frozen versions stay byte-identical. Built sites keep their recorded version unless an upgrade intent lists them (`render-sites.ts:149-165`). (A)

## Why
Both strings are templates filled with operator inputs (`.claude/skills/arch-define-entity/scripts/generate-persona.ts:427-428`, `:576-583`) before validation (`:627-642`). A long niche, geography or business name pushes valid input past the cap and halts `persona_schema_invalid` (#281). No inspected reader needs the bound (`issues/chart/satellite-plan-fit/forks/persona-cap.md` Findings).

## Done-criteria
1. A handoff whose niche and geography make rendered `tone_of_voice` longer than 200 and `writing_instructions` longer than 400 characters: `generate-persona.ts` writes the persona with no halt, and the new default renderer renders a site from it with no `PERSONA_SCHEMA_DRIFT`.
2. A generated persona with `tone_of_voice` cut to 39 or `writing_instructions` cut to 79 characters, one field at a time: the exported `personaSchemaValidator()` (`generate-persona.ts:625-642`) rejects it with the `minLength` error, and the new renderer rejects it with `PERSONA_SCHEMA_DRIFT`. No generator option or template change is added for this. (A,B F1)
3. Every earlier renderer folder (1.0.0 to 1.7.0) is unchanged against its `closure.json` hashes.
4. Deliberate break: restore one `maxLength` in the new version's frozen schema copy, and criterion 1 turns red at render.
5. `bun test .claude/skills/arch-define-entity .claude/skills/dev-render-satellite` passes.

Not promised: upgrading existing networks to the new renderer version.
