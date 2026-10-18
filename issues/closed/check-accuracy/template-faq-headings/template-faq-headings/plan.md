# Plan: template-faq-headings

Direct synthesis — `debate: "no"`, so brief and design are the inputs. No positions or rebuttals exist.

## Read-first

- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — `applyRoleProjection` (`case 'faq'`, ~L389), `splitTitleDescription` (~L301), `mergeProjectedGroup` (~L461), `splitUnits` (~L225).
- `.claude/skills/_shared/schemas/section-shape-contract.ts` — faq `fields`/`extractor_projection` (~L43-49); `heading` is already a declared field, so this is a projection gap, not a contract gap.
- `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` — fixture runner shape (fixture.json, writer/, compositions/, expected/ goldens).
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/` — closest existing pass fixture (faq section present, conditional).
- `.claude/hooks/tests/extracted-entries-regressions.test.ts` — how the stage-6 recording feeds `check-extracted-entries.js`.
- `.claude/hooks/tests/fixtures/composition-spine/` — `family/content` (recorded writer copy + manifest.yaml), `recordings/stage-2/output/templates/service.json`, `extract-script/` (new goldens).
- `.claude/skills/dev-build-astro/kit/pattern-island-component-template.svelte` — components render `item.title` verbatim (`<h3>{item.title}</h3>`), settling the trailing-period question.

## Decisions

- **D1.** In `applyRoleProjection` `case 'faq'`, set `entry.heading = sectionHeading` (the writer section's H2, already computed by `splitUnits`). Assign `heading` *before* `items` so the emitted key order is `…, blocks, heading, items` — the committed golden is byte-compared.
- **D2.** In `splitTitleDescription`, before stripping `**` and colon-splitting, match a leading bold span `/^\*\*([^*]+)\*\*\s+(.+)$/`: `title` = the captured inner text trimmed (period kept verbatim), `description` = the remainder with `**` stripped and trimmed.
- **D3.** Colon/em-dash fallback and the plain-item path are unchanged: `Title: description` still splits on the first `:`/`—`; an item with neither keeps its whole `**`-stripped text in `title`, `description: ''`.
- **D4.** The title keeps the lead-in's trailing period. Components render `item.title` verbatim, so the writer's sentence punctuation belongs in the value; criterion 2's `**Lead-in.**` example reads the lead-in as its full text.
- **D5.** The downstream consumer check for this script's output is `verify-composition-coverage.js` (verified live: exit 0 over the spine run). `check-extracted-entries.js` certifies the dev-extract-batch agent path (stage-6/7); the script's raw-markdown blocks are not its input shape, and the stage-6 recording is never hand-edited — it stays a downstream-compat surface only.
- **D6.** Update the faq `extractor_projection` line in `section-shape-contract.ts` to state the section heading projects into `heading` (doc-as-code line; no other agent or human doc names this behavior — `kit/contracts.md` already documents `{ heading, items }` as the FAQ output shape).
- **D7.** The synthetic variation lives in one labeled fixture dir `synthetic-faq-lead-ins` (rule 3: one real case + labeled synthetic). No recording holds an FAQ or `**Lead-in.**` item, so this is synthetic and named so.
- **D8.** `fixtures/composition-spine/extract-script/*.json` goldens were recorded from the current (pre-fix) script over the recorded inputs. The spine writer copy contains no faq or unordered-list section, so a correct fix leaves those bytes identical; a mismatch proves the fix touched an unaffected section's content.

## Interfaces

- `applyRoleProjection(entry, role, sectionMarkdown, units, sectionHeading, heroHeading)` — unchanged signature; `sectionHeading` already in scope.
- `splitTitleDescription(text) -> { title, description }` — unchanged signature; used by `process-steps` and `list-items` cases.
- `check-extracted-entries` contract fields for `faq` already include `heading` — no schema edit.

## Checklist / waves

Every wave holds exactly one unit → **serial-solo**: slot A implements the plan itself, no workers.

- **U1** — product change, serial-solo.
  - Owns: `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (`case 'faq'` heading, `splitTitleDescription` bold-first split), `.claude/skills/_shared/schemas/section-shape-contract.ts` (faq `extractor_projection` line).
  - Shared test resources: none.
  - Prereqs: none.
  - Doc line: one affected doc — `section-shape-contract.ts` faq `extractor_projection`; no other agent/human doc affected.

## Criterion → proof mapping

| # | Criterion | Boundary observed | Before → after | Failure it catches | Proof command | Size | Rerun trigger |
|---|-----------|-------------------|----------------|--------------------|---------------|------|----------------|
| 1 | FAQ entry carries section heading in `heading` | `applyRoleProjection` faq output in emitted page-data JSON | `faq` = `{…, blocks, items}` only → adds `heading: "Plumbing FAQs"` | every FAQ renders titleless (contract field unpopulated) | `akrogon run-check --name <label> -- bun run test:extract-template-family` | seconds | any edit to extractor or synthetic fixture |
| 2 | `**Lead-in.** body` → lead-in as title, body as description | `splitTitleDescription` via `list-items` item 0 | `{title: "Drain clearing. Clogs removed same visit.", description: ""}` → `{title: "Drain clearing.", description: "Clogs removed same visit."}` | title swallows whole text, empty description (#252) | same command | seconds | same |
| 3 | `Title: description` and plain items unchanged | `splitTitleDescription` via items 1 and 2 | colon split and whole-text title preserved byte-for-byte in golden | regression in existing split behavior | same command | seconds | same |
| 4 | No writer text lost | emitted item object vs golden | lead-in appears exactly once (in `title`), body exactly once (in `description`) — byte-equal golden asserts no duplication | lead-in copied into description or dropped punctuation | same command | seconds | same |
| 5 | Spine run keeps unaffected sections; output passes consumer check | real script run over recorded writer copy + stage-2 composition; emitted project | extracted plumbing/drain-cleaning JSON byte-equal to `extract-script/` goldens; `verify-composition-coverage.js` exits 0 | extraction drift on unaffected sections; broken downstream render coverage | `akrogon run-check --name <label> -- bun test ./.claude/hooks/tests/extract-template-family-spine.test.ts` | seconds | any edit to extractor, spine fixtures, or goldens |

## Verification

Planned criterion tests only (no whole-suite or merge_checks additions):

- `bun run test:extract-template-family` — criteria 1–4 via the `synthetic-faq-lead-ins` golden.
- `bun test ./.claude/hooks/tests/extract-template-family-spine.test.ts` — criterion 5.

## Red evidence recorded

- `check synthetic-fixture-red: 1` — `implementation/check-synthetic-fixture-red-1792269480692-3913774.log`: `[FAIL] synthetic-faq-lead-ins: output src/data/services/plumbing.json differs from expected golden` (missing `faq.heading`, unsplit lead-in item). All other fixtures pass — the failure is isolated to this leaf's behavior.
- `check spine-golden-baseline: 0` — `implementation/check-spine-golden-baseline-1792269505559-3931054.log`: passes pre-fix by design; the fix is additive on section roles absent from the spine copy, so it must stay green. It is a regression guard, not a red-now test.

## Notes

- Open question from design ("does the title keep the lead-in's trailing period") answered by D4.
- Tests committed on the leaf branch before product code: `f0e52bdd8`.
- No env values, grants, or credentials involved (`env_names: []`, no `Missing:` lines in `akrogon status`).
- Scope stays inside the owned surfaces: `extract-template-family.ts` and `section-shape-contract.ts`; stage-6 recordings and `check-extracted-entries.js` untouched.
