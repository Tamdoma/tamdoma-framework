# Brief-3: SVG-only bootstrap for v2 (U3)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/operator-photos-u3`

## 1. Goal

Implement plan D9: the image bootstrap gains an SVG-only path for the v2 renderer (logo, background, OG template; no raster prompts, manifest, helper prompt, or page folders), and page kinds without photo slots stop halting.

## 2. Numbered acceptance criteria

1. `runBootstrap({...inputs, svg_only: true})` writes exactly `logo.svg`, `background.svg`, `og-card-template.svg` under `06-images/` and writes no `image-manifest.json`, helper prompt, or `pages/` folders. Verified by a test on a temp site root asserting the file set.
2. `runBootstrap` without `svg_only` behaves exactly as today (SVGs plus manifest, helper prompt, page folders). Verified by the existing bootstrap tests passing unmodified.
3. `planImageSlots` and `buildImageModel` return a page with empty `slots` for `thank_you` and `not_found` kinds instead of halting `IMAGE_BOOTSTRAP_TAXONOMY_DRIFT`. Verified by unit tests for both functions with those kinds.
4. Known page kinds keep their current slot output byte-identical. Verified by existing slot-planner/model tests passing unmodified.

## 3. Read-first list

- `.claude/skills/design-bootstrap-image-slots/scripts/run-bootstrap.mjs` (writeSvgOutputs vs writeManifestOutputs split)
- `.claude/skills/design-bootstrap-image-slots/scripts/load-model.mjs` (model loading; keep SVG path working when slot data is absent)
- `.claude/skills/design-bootstrap-image-slots/libraries/build-image-model.mjs` (buildPage halt to soften)
- `.claude/skills/arch-plan-satellite-network/scripts/slot-planner.ts:142-175` (buildPage refuse to soften)
- `.claude/skills/design-bootstrap-image-slots/test/` (existing test pattern to copy)
- This skill folder's `ponytail.md` (in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/design-bootstrap-image-slots/scripts/run-bootstrap.mjs` (edit): honor `inputs.svg_only`; document the flag in the module header
- `.claude/skills/design-bootstrap-image-slots/scripts/load-model.mjs` (edit only if the SVG path needs it, e.g. skipping slot-plan validation when `svg_only`)
- `.claude/skills/design-bootstrap-image-slots/libraries/build-image-model.mjs` (edit): unknown kind yields empty slots
- `.claude/skills/arch-plan-satellite-network/scripts/slot-planner.ts` (edit): unknown kind yields empty-slots page
- New or extended tests beside the existing bootstrap/slot-planner tests

Binding interface for U2: `runBootstrap(inputs)` with `inputs.svg_only === true` writes SVGs only and resolves without reading a slot plan. Prerequisites landed: none. Shared resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `page-kind-slot-rules.json`. Empty slots are a code path for kinds outside the taxonomy, not new data rows that a later rule edit could silently change. Exception: none.
- Do not edit `site-dist.ts` or any file under `dev-render-satellite/`. U2 owns the caller and the staleness stamp. Exception: none.
- Do not edit `SKILL.md` docs. U7 owns doc updates; parallel doc edits conflict at pick time. Exception: none.
- Do not change v1 output bytes. The default path is frozen behavior with recorded expectations. Exception: none.
- Do not write files under `issues/`. Leaf artifacts live only in the registered checkout or the pick fails. Exception: none.
- Do not widen scope on a conflict; return a mismatch with evidence naming the conflicting requirement and smallest brief correction. Exception: a revised brief from B authorizing the change.
- Reasons restated: rules data stays the taxonomy source, U2 owns the caller, U7 owns docs, v1 bytes are frozen, `issues/` files break the pick, and scope changes need a revised brief.

## 6. Ordered steps

1. Write failing tests for criterion 3 (both functions, both kinds), then soften the two halts. Red then green.
2. Write the failing `svg_only` file-set test (criterion 1), then implement the flag in `run-bootstrap.mjs` (and `load-model.mjs` only if needed). Red then green.
3. Run the full existing bootstrap and slot-planner test files for criteria 2 and 4.
4. Run section 7 commands.

Advisory size: about 4 files, under 20 turns (at least four turns per file). Work clearly beyond that returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Setup once: `bun install` in the worktree. Then only:

```bash
export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; bun run hooks:parity && bun run contracts:verify
```

Targeted checks for red/green turns: the existing bootstrap and slot-planner test files plus the new tests, via `bun test ./<path>`.

## 8. Done-when, evidence and report

Done when criteria 1-4 pass, the section 7 suite is green, and no file outside section 4 changed. Paste command results. Name limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
