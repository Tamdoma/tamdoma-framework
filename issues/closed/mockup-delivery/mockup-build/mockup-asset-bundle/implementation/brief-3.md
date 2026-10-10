# Brief U3: drop the media_path resolution rule, teach the staged bundle

## 1. Goal

Plan D4/D6 + brief criterion 7: every `design-create-mockup` producer, assembler, checker and kit doc stops teaching "photo src resolves under `media_path`" and instead teaches the self-contained bundle: prep stages the declared photo pool into `<output>/assets/` via `mockup-bundle.ts` and workers reference staged `assets/…` paths only.

## 2. Numbered acceptance criteria

- AC1: no file under `.claude/skills/design-create-mockup/` states or implies that HTML `src`/`img` paths must resolve under `media_path` or that builders compute relative paths from the HTML file to a media directory. The sentence "Photo path correctness… resolves… under media_path" and equivalents are gone everywhere.
- AC2: `SKILL.md` Universal Rules row "Photo path containment" is replaced by a row meaning "Delivery folder containment — every `<img src>` resolves inside the delivery folder (`assets/…`); workers never write binaries"; `media_path` input description becomes "declared photo pool root for prep staging (managed tree `/.spec/shared/business/media/web/photos/`)" — the input itself stays.
- AC3: `prep/variant-planner.md` and `prep/page-planner.md` each gain one staging step before assignments/manifest writes: when `media_path` is present, run `bun .claude/skills/_shared/scripts/mockup-bundle.ts stage --spec-root <repo root> --output-path <output_path>` which stages the pool into `<output_path>/assets/photos/` and writes `<output_path>/assets/provenance.json`; the script itself reruns the optimizer when the pool is stale — the docs say prep fails to stage unless the result is current, matching what the script enforces. Assignments/manifest `asset_paths` enumerate the staged delivery files (existing logo/font entries plus `assets/photos/…` entries). The `media_context` block keeps its key but its `media_path` value now means the staged bundle root, and it carries `provenance_path: <output_path>/assets/provenance.json`.
- AC4: `build/variant-builder.md` and `build/page-builder.md` reference photos only from the unit's `asset_paths`/`media_context` staged entries (`assets/…` relative to the HTML file); the over-traversal/path-resolution algorithm is deleted; "never stage binaries / never write binaries" is explicit.
- AC5: `finalize/variant-assembler.md` and `finalize/page-assembler.md` replace the "resolve under media_path" checks with "every relative `img src` resolves inside the delivery folder" and photo-treatment notes reference `delivered_path`s; checklist lines updated identically.
- AC6: `kit/contracts.md` (:115 area), `kit/quickref.md` (:23 `media_path` row), `kit/pattern-mockup-template.html` (:176 comment) match the new rule; `subroutines/phases/whole-skill-page-mockups.md` (:215 area) drops "remain under media_path" for "resolve inside the delivery folder" and adds the same staging step where it loads media context.
- AC7: `photo-intake-resolve.test.ts` still passes — planners still name `media/web/photos` and `photo-map.json`, and `media/photos/README.md` "Best For" mapping reads stay; resolve README basenames to staged `assets/photos/` paths via provenance `delivered_path`/`source_path`, not via `media_path`.

## 3. Read-first list

- `.claude/skills/design-create-mockup/SKILL.md` (:44 input, :212 rule)
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` (:217-224 asset copies, :312 asset_paths, :363 outputs, :415 checklist)
- `.claude/skills/design-create-mockup/subroutines/prep/page-planner.md` (:111-116 media context, :174 assignments)
- `.claude/skills/design-create-mockup/subroutines/build/{variant-builder.md,page-builder.md}` (:106, :135, :160-165)
- `.claude/skills/design-create-mockup/subroutines/finalize/{variant-assembler.md,page-assembler.md}` (:43, :108-109, :141, :152-161, :205)
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md` (:215)
- `.claude/skills/design-create-mockup/kit/{contracts.md,quickref.md,pattern-mockup-template.html}`
- `.claude/hooks/tests/photo-intake-resolve.test.ts` (assertions that must keep passing)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Only the nine markdown/html files above. Contract being taught (binding, from plan D1/D2/D6):

- Bundle: photos `assets/photos/<subdir>/<name>` (subdir shape preserved from the managed pool), logos at `assets/` beside fonts, provenance `assets/provenance.json` = `{files: [{delivered_path, source_path, derivative_hash, kind}]}`.
- Prep calls `mockup-bundle.ts stage` once before writing assignments; staged `delivered_path`s join `asset_paths`.
- Workers reference staged relative paths only; a worker never writes a binary file (hook-refused).
- Review/refine/publish all consume the delivery copy.

`media_path` the handoff input still means the managed pool root (input-resolution.md unchanged). `media_context.media_path` inside assignments now names the staged bundle root — rename it `bundle_path` inside `media_context` if every consumer reference in the same files is updated consistently; prefer minimal churn: keep the key name if fewer than five consumer lines depend on it, otherwise rename and say why in the report.

## 5. Do-not, reasons and exceptions

- Do not edit `input-resolution.md`, blueprints, `dev-lens-connector`, `resolve-assets.md`, or `media-asset-preparation.md`: resolution ownership and the public/ copy lane are other leaves' surfaces.
- Do not change `media_path` the handoff input key or the orchestrator resolution rule: the pool declaration stays.
- Do not delete `_photo-treatments.yaml` mechanics; repoint its references to delivered paths.
- Do not add new prohibitions or rules beyond D4/D6 wording.
- Do not touch `photo-intake-optimizer.ts` or any `.ts` file.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

Restated: only design-create-mockup docs change; the input contract survives; wording disputes return as mismatch.

## 6. Ordered steps

1. `grep -rn "media_path\|media/photos" .claude/skills/design-create-mockup/` and fix every consumer line per AC1–AC7 (SURFACES list above; confirm none missed).
2. Run `bun test --isolate ./.claude/hooks/tests/photo-intake-resolve.test.ts` — must stay green (fix wording if a literal check broke).
3. Run the changed-tests command (§7).
4. Commit on detached HEAD (`docs: drop media_path resolution rule for staged mockup bundles`).

Advisory size: about 9 files, under 36 turns.

## 7. Commands

- Targeted: `bun test --isolate ./.claude/hooks/tests/photo-intake-resolve.test.ts`
- Changed tests: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'` with `AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5`

## 8. Done-when, evidence and report

`grep -n "under .media_path\|resolve under media_path\|resolves under"` over the skill returns nothing; AC1–AC7 verified; both commands exit 0; one commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
