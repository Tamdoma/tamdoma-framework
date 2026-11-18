# Brief 1: write-content carry step (unit U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/wireframe-readers-move-u1`. The repo root is that path, and all paths below are relative to it.

## 1. Goal

Write-content prep stops parsing wireframes in model prose. A new script carries each page's wireframe briefs, section list, meta-mapping H1 and lock links into the unit specs, and every unit (homepage and custom pages included) follows `inputs.sections`. Plan decisions: D1-D7, D13.

## 2. Acceptance criteria

1. `bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'stage 8'` passes: `[wcp-c1]` buffalo, national, ecommerce, `[wcp-c2]` and `[wcp-c7]`. These are planned tests, committed already, and you do not edit them.
2. `bun test ./.claude/hooks/tests/check-writing-pages.test.ts` passes. The three `inputs.sections: null on a <type> unit throws MISSING_INPUT` cases cover service-page, custom-page and core-homepage.
3. `bun test ./.claude/hooks/tests/wireframe-readers-move.test.ts -t 'criterion 5'` passes. No `parse_sections_list` or `wireframes_path + "/*.md"` remains in `.claude/skills` or `.claude/workflow`.
4. `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'Step 2.6b'` still passes. That test slices `extract-unit-specs.md` from `### Step 2.6b` to `### Step 2.6c`, so keep both headings and the line starting `Allowed writer-owned fields remain unflagged` that contains `` `area_facts[]` ``.
5. `bun run hooks:typecheck` is clean.

## 3. Read first

- `.claude/hooks/tests/ia-spine.test.ts`, section `// ---------- stage 8: write-content prep ----------` to the end. This is exactly how the script is called and what it must write.
- `.claude/hooks/tests/harness/carried-spec.ts`, the spec fields checked.
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts`: `readWireframes`, `joinRoute`, `sectionBriefs`, `WireframeError`, `RouteView` (lines 300-370).
- `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` (`parseMetaMapping`, `normalizeRouteKey`; CommonJS, use `require` as `ia-spine.test.ts` does).
- The pattern to copy is `.claude/skills/write-content/scripts/allocate-area-facts.ts` (a script that writes into existing specs; copy its arg parsing, yaml io and error style).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Steps 2.5, 2.6, 2.6c, 3, 5b, 6, Custom Page Fields, Rewrite Mode)
- `.claude/skills/write-content/kit/contracts.md` (common fields, line ~235 custom-page, line ~272 Hero H1 sources)
- `.claude/skills/write-content/subroutines/units/core-homepage.md` (fixed outline 120-134ish, lines 98, 110), `subroutines/units/custom-page.md`
- `.claude/skills/test-verify/scripts/check-writing-pages.ts:262-333`
- `.claude/skills/write-review-copy/SKILL.md:123` (question 4), `subroutines/lanes/website.md`
- `.claude/skills/_shared/scripts/batch-lane.ts:705-710` (reads `internal_links[].to_route`; keep it route-only)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths, all under `.claude/`:

- `skills/write-content/scripts/carry-wireframe-briefs.ts`
- `skills/write-content/subroutines/prep/extract-unit-specs.md`
- `skills/write-content/SKILL.md`
- `skills/write-content/kit/contracts.md`
- `skills/write-content/subroutines/units/core-homepage.md`
- `skills/write-content/subroutines/units/custom-page.md`
- `skills/test-verify/scripts/check-writing-pages.ts`
- `skills/write-review-copy/subroutines/lanes/website.md`
- `hooks/tests/fixtures/ia-spine/stages.json`

There are no prerequisites. The shared resource is the ia-spine fixtures, read-only.

1. **New `carry-wireframe-briefs.ts`.**
   - CLI: `bun carry-wireframe-briefs.ts --wireframes <W> --meta-mapping <meta-mapping.md> --page-plan <page-plan.yaml> --specs <dir> [unit_id ...]`.
   - Input set:
     - It reads every `<dir>/*.yaml` except `_`-prefixed files and `internal-links.yaml`.
     - With unit ids, it reads only `<unit_id>.yaml`.
     - Each spec already has `route`.
   - It computes every spec first and writes all only when none failed.
   - Per spec, with `view = joinRoute(readWireframes(W), spec.route)`, it writes:
     - `inputs.sections` = `view.sections`
     - `inputs.target_word_count` = `null`
     - `inputs.seo.h1` = the meta-mapping row's `h1` for `normalizeRouteKey(route)`
     - `inputs.page_brief` = `{stem: view.stem, blocks: view.stem_brief.blocks, prohibited_topics: view.page_brief?.prohibited_topics ?? [], prohibited_sections: (view.page_brief ?? view.stem_brief).prohibited_sections}`
     - Top-level `sections.<id>.brief` = `sectionBriefs(view)[id]` for every id. Keep other keys already under `sections.<id>` (Step 2.6c framing such as `headline`) and other top-level `sections` entries.
     - Overwrite stale earlier values.
   - Lock links:
     - When the page plan entry for the route has `parent: {route, lock}`, find `lock` (a key) in `joinRoute(set, parent.route).locks`.
     - Write one `internal_links` entry `{to_route: parent.route, href: parent.route + (lock.fragment ?? ''), anchor_text}`, replacing any existing entry with that `to_route`.
     - `anchor_text` keeps the old entry's text, or else is the lock key.
     - A kept lock gives `/parent#section_id`. A dropped lock gives `/parent` with no fragment.
   - Refusals print to stderr and exit 1, writing nothing. Each message contains the code and the route:
     - `ROUTE_STEM_MISSING`/`ROUTE_STEM_AMBIGUOUS` (the WireframeError)
     - `H1_MISSING <route>` for a missing row or blank h1
     - `LOCK_UNKNOWN <route> <key>`
   - Use specific error types, and no broad try/catch or fallback.
2. **`extract-unit-specs.md`.**
   - Remove Step 2.6's glob and `parse_sections_list()` parsing.
   - Where the model needs a route's section ids before the carry step (2.6c framing), it runs `bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <wireframes_path> --route <route>` (prints the joined route JSON with `sections`).
   - Add a numbered step after Step 5b that runs the carry script on `spec_output_path` (Rewrite Mode passes the selected unit ids).
   - Step 3 templates show `inputs.seo.h1`, `inputs.sections` (written by the carry step), `inputs.page_brief`, `sections.<id>.brief`, `target_word_count: null`, and `internal_links[].href?`.
   - Drop "Custom Page Fields ... `inputs.sections: null`".
   - Add `page_plan_path` to the required inputs in this file's frontmatter.
3. **`write-content/SKILL.md`:** add required input `page_plan_path` (IA page plan; resolved by key from `skill-dependencies.yaml`). Do not edit `skill-dependencies.yaml`, which A regenerates.
4. **`kit/contracts.md`:**
   - `sections: [string]` for every unit (no null). The custom-page line that says `sections` is null with a fixed outline changes to follow `inputs.sections`.
   - Hero H1 canonical source for every unit type is `inputs.seo.h1` (meta-mapping).
   - `internal_links[].href` is an optional key, and the writer links to `href` when present, else `to_route`.
   - Document `inputs.page_brief` and `sections.<id>.brief` with field names `required_topics`, `prohibited_topics`, `prohibited_sections`, `word_ceiling`, `resolution_brief` and `heading_directive`.
5. **`core-homepage.md` and `custom-page.md`:** remove the fixed outline and the "`inputs.sections` is null" lines. The page writes one section per `inputs.sections` id in order, guided by `sections.<id>.brief`, with the hero H1 from `inputs.seo.h1`.
6. **`check-writing-pages.ts`:** `readSpec` requires a string list for every unit type (`MISSING_INPUT: inputs.sections` on null). Remove the `sections === null` branches in `structureIssues` and its null type.
7. **`write-review-copy/subroutines/lanes/website.md`:** for SKILL.md question 4, the reviewer reads `sections.<id>.brief.required_topics`, `inputs.page_brief.prohibited_topics` and `prohibited_sections` from the spec at `spec_path`, and judges coverage itself. Add no script or text match.
8. **`fixtures/ia-spine/stages.json`:** add stage 8 `{"n": 8, "name": "write-content prep", "mode": "real", "provenance": "wireframe-readers-move: carry-wireframe-briefs.ts runs real on the stage 6 replayed wireframes, the stage 7 recorded meta-mapping and each case page plan (Buffalo's copy adds one kept and one dropped parent lock); refusal and rewrite cases run on copies"}`. Match the existing entry style.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or fixture other than `stages.json`. Planned tests are A's, and a wrong or red planned test is a mismatch returned to A. The exception is none.
- Do not touch `skill-dependencies.yaml`, blueprints, design-create-compositions, dev-build-astro or recordings. Other units and A own them, and an overlap breaks cherry-picks. The exception is a revised brief from A.
- Do not put lock fragments in `to_route`. batch-lane reconcile compares `to_route` against routes.
- Do not match topic text in any script. Coverage is the reviewing model's judgment (loose-judgment L1).
- Do not add fallbacks: no default H1, no skipping a stemless route. Refusals are part of the contract.
- Return a mismatch with evidence instead of changing scope or an interface. The exception is a revised brief from A.

Restated: tests are A's (exception none); other paths belong to other units (exception a revised brief); `to_route` stays route-only for batch-lane; no text matching (L1); no fallbacks (refusals are tested); mismatches go to A.

## 6. Ordered steps

1. Install with `bun install --frozen-lockfile --backend=copyfile`. Run criterion 1 red (Module not found).
2. Write the script. Run criterion 1 green.
3. Edit `check-writing-pages.ts`. Run criterion 2 green.
4. Edit the prose files (`extract-unit-specs.md`, SKILL.md, contracts, units, review lane). Run criteria 3 and 4.
5. Add the `stages.json` row. Run criterion 1 (`[wcp-c7]`).
6. Typecheck, then commit once.

Advisory size: 9 files, under 40 turns.

## 7. Commands

- `akrogon run-check --name u1-stage8 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'stage 8'`
- `akrogon run-check --name u1-cwp -- bun test ./.claude/hooks/tests/check-writing-pages.test.ts`
- `akrogon run-check --name u1-c5 -- bun test ./.claude/hooks/tests/wireframe-readers-move.test.ts -t 'criterion 5'`
- `akrogon run-check --name u1-cv-26b -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'Step 2.6b'`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

All five criteria are green, with the cited `check <label>: 0 <path>` lines, and one commit is on the worktree's detached HEAD. The commit message has no co-author line. This unit changes no existing test file, so it needs no `Test-Change` trailer. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
