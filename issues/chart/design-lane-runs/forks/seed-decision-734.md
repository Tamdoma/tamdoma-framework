# Seed decision #734

## Question

Tamdoma/tamdoma-framework#734: ## Operator decision (Ivan Juras, 2026-11-19)

## Findings

- pull time 2026-11-19T13:05:28Z (`akrogon pull`, framework: 31 open issues pulled)
- `gh api graphql` issue #734: author ivanjuras, lastEditedAt null, userContentEdits totalCount 0
- `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`: admin
- effort-guard.ts `modelFamily` matches only `opus|sonnet|haiku`. Probe on main: `evaluateDispatch` with pin claude-fable-5-2/medium and `availableModels.user ['opus','sonnet','fable']` returns `model-not-available`. No settings file on this host (user, managed, framework, consumer repos) sets availableModels, so the decision as written has no consequence here. A judged it non-blocking. C holds it is a Fix-bar finding. Recorded, not acted on.

## Taken

## Operator decision (Ivan Juras, 2026-11-19)

Run `design-create-design-system` and `design-variant-batch` on `claude-fable-5-2` at `medium`, through a dedicated Fable batch slot. Planning, finalize, audits and the Lens upload stay on their current pins. The change below was applied locally and used for a full design phase (design system, one homepage variant, two redesign rounds, finalize, content verify, audit, Lens publish). Ship it as is:

- `.claude/skills/_shared/constants/batch-slot-pool.json`: new group `{"name":"fable","model":"claude-fable-5-2","effort":"medium","members":["meta-batch-slot-11"],"capacity":1}`. Slot files regenerated with `.claude/skills/_shared/scripts/make-batch-slots.sh`, so every slot description reads "of 11", and `meta-batch-slot-11/SKILL.md` is new.
- `design-create-design-system/SKILL.md` and `design-variant-batch/SKILL.md` frontmatter: `model: claude-fable-5-2`, `effort: medium`.
- `.claude/workflow/effort-pins/design-fable.md`: the pin basis record.
- `.claude/workflow/scripts/contracts-verify.ts`: `ExpectedModel` gains `'claude-fable-5-2'`. `EFFORT_ORACLE` entries for the two skills and `meta-batch-slot-11` are `paired_check` against `design-fable.md`.
- `.claude/hooks/tests/skill-effort-pins.test.ts`: the slot count is 11.
- Recorded-session tests check each recording against the pin it was recorded at, not the live skill pin:
  - `declared-surfaces.test.ts`: per-stage `recordedPin`. The `skillPin` helper was removed.
  - `media-intake-spine.test.ts`: uses `session.tier_check`.
- `.claude/hooks/tests/context-loading-coverage.md`: regenerated with `scan-context-loading.ts`.

Done when: `bun run hooks:verify` passes with the Fable pins, and a design-variant-batch round dispatches on `meta-batch-slot-11` without `slot-worker-pin-mismatch`.


seed decision from Tamdoma/tamdoma-framework#734, taken at import on 2026-11-19, not asked, decided by ivanjuras
