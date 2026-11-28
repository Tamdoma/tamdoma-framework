# Brief 3 — U3: extraction route, zero-unit advance, status bucket (criteria 5, 6)

## 1. Goal

Put the derivation at the end of the website extraction prep route, emit `units: []` manifests for derived pages, let `checkManifestRule` advance them, and give `family-membership.ts check` a `status` bucket. Plan D8, D9, D10.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` — all green: `units: []` manifest advances with no generation record; unfinished and failed records still refuse.
2. `bun test --isolate ./.claude/hooks/tests/phase-close-commit.test.ts` — all green: P6 commits files written under `output_dir` at a zero-unit close.
3. `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts ./.claude/hooks/tests/family-artifact.test.ts` — all green: `check` prints a `status` bucket with `['form-error','thank-you']` on the happy fixture; `negative/status-unit-no-artifact` emits `UNIT_NO_ARTIFACT`; `/404` generated skip unchanged.
4. `bun test --isolate ./.claude/hooks/tests/page-data-guidance.test.ts` — all `criterion 5` cases green (route last step, three blueprints' `meta_mapping_path`, `units: []` contract, `content-extraction.md` invokes `bun … extract-template-family.ts`, coverage Step 4 names derived scope).
5. `bun test --isolate ./.claude/hooks/tests/repair-rule-text.test.ts` — pinned `coverage.md` Step-4 strings still hold (its pins are producer-defect lines; keep them).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/page-data-guidance.test.ts` — the doc/route assertions.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts:1-29` — CLI contract the route step documents.
- `.claude/skills/_shared/scripts/status-kind.js` — `statusKindForRoute(route)`; `.claude/skills/dev-build-astro/scripts/lib/page-data/status.ts:22-28` shows an existing importer's import line.
- `.claude/skills/_shared/scripts/family-membership.ts:96-256,414-461` — `resolveFamilies`, `check`, `assigned`/`UNIT_NO_ARTIFACT` at ~203-233.
- `.claude/workflow/scripts/advance-phase.ts:692-762` — `checkManifestRule`; the `units.length === 0` record branch already exists at ~737-756.
- `.claude/hooks/tests/{phase-advance-decisions,phase-close-commit,family-resolver,family-artifact}.test.ts` — the planned cases (read them; do not edit).

## 4. Change list and needed interfaces

Worker worktree: `/home/ivan/.akrogon/worktrees/framework/page-data-spine-rerecord-u3` at commit `82c644bf2f`. Owned paths:

- `.claude/skills/dev-build-astro/SKILL.md` — `data-extraction-prep` route gains `- prep/derive-page-data` as its last step.
- `.claude/skills/dev-build-astro/subroutines/prep/derive-page-data.md` — NEW subroutine: derive every resolved page set by running `extract-template-family.ts` — template families (`--family <key> --composition <templates>/<key>.json --members <members> --writer-manifest <writer_content_path>/manifest.yaml --writer <writer_content_path> --site-media-map --component-map --assignment-manifest --meta-lookup --out <output_path>`), custom pages one composition each (`--family pages`), secondary units (`--kind secondary --family pages`), status units (`--kind status --meta-lookup` required). Skip entirely when `offer_slug` is bound. Check `kit/contracts.md`/`extract-template-family.ts` header for exact flag names — state only what the CLI accepts.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — website lane (no `offer_slug`): derived pages get no `page` unit; manifest emits `blueprint:`, `output_dir: /[output_path]`, `units: []`; assignment/partition steps collapse to the zero-unit form; offer path unchanged.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — website/direct runs: Steps 2-4 (agent extraction + `check-extracted-entries.js`) replaced by invoking `bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts` per resolved unit set (the same invocations the new subroutine documents); prepass text and the `offer_slug` batch flow stay.
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` — Step 4 scope: `check-extracted-entries.js` does not run on derived pages (website lane); keep the offer-lane command and the producer-defect text `repair-rule-text.test.ts` pins.
- `.claude/workspaces/website/blueprints/{national-brand,local-business,ecommerce}-website.md` — `development-data-extraction-prep` gains `inputs: meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md` (copy the exact binding the `development-data-extraction` phase below it uses).
- `.claude/workflow/scripts/advance-phase.ts` — in `checkManifestRule`, when the parsed manifest's `units` is an empty array, return before the generation-record match (no manifest can match a record, coverage over zero units is empty); the unfinished/failed record loop still runs. Parse the manifest to read `units` — `loadYaml` is already imported.
- `.claude/skills/_shared/scripts/family-membership.ts` — import `statusKindForRoute` (CJS sibling; mirror the `lib/page-data/status.ts` import form); writer units whose `route` maps to a kind form a `status` bucket: `assigned` includes them (`UNIT_NO_ARTIFACT` on a missing writer file), `check` prints `status` in the result object beside `families`/`custom`/`secondary`, `ResolveResult` type updated. A unit claimed by a family/custom/secondary whose route also maps to a kind stays out of `status` (existing claim wins); the `generated` skip for `/404` is untouched.

No prerequisites; disjoint paths from units 1 and 2 (unit 1 owns `coverage.md`? No — `coverage.md` and `repair-rule-text`'s pinned file are yours; unit 1's guidance files do not overlap).

## 5. Do-not, reasons and exceptions

- Do not edit tests — red or wrong planned tests are mismatches returned to A.
- Do not touch `composition-spine` fixtures/tests, `check-extracted-entries.js` code, `dev-extract-batch`, or `approved-page-data.js` — other leaves/units own them.
- Do not run `git stash`; WIP-commit then `git reset --soft 82c644bf2f` and make one returned commit.
- Mismatch over scope change; a revised brief from A is the only exception.

## 6. Ordered steps

Advisory size: ~10 files, under 50 turns.

1. `advance-phase.ts` zero-unit skip; run its two test files.
2. `family-membership.ts` status bucket; run its two test files.
3. Route + subroutine + four docs; run `page-data-guidance.test.ts` criterion-5 cases and `repair-rule-text.test.ts`.

## 7. Commands

`bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts`
`bun test --isolate ./.claude/hooks/tests/phase-close-commit.test.ts`
`bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts ./.claude/hooks/tests/family-artifact.test.ts`
`bun test --isolate ./.claude/hooks/tests/page-data-guidance.test.ts`
`bun test --isolate ./.claude/hooks/tests/repair-rule-text.test.ts`

## 8. Done-when, evidence and report

All acceptance commands green (criterion-5 doc cases except other units' pointers), one commit. `Test-Change:` trailers only if a test file is touched — none should be.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
