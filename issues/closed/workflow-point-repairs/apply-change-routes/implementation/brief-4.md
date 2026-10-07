# Brief 4: blocking route/repair/replay tests + update two stale inject-context assertions

## 1. Goal

Plan U4/D6. A new owner test proves done-criteria 1-3 mechanically and replays the recorded live-run artifacts for criterion 6; two existing assertions in `inject-context.test.ts` that still name the retired `targeted` route move to `apply-change`.

## 2. Acceptance criteria

New file `.claude/hooks/tests/apply-change-routes.test.ts` covering:

1. **apply-change input set (criterion 1).** For `design-create-compositions`: `resolveRouteEntries('design-create-compositions', null, 'apply-change')` returns `['targeted/apply-change']`; `resolveEffectiveInputManifest(handoff, entries)` yields required keys exactly `[composition_maps_path]`; a direct handoff `{skill, mode:'direct', route:'apply-change', objective:'Change the variant prop of the order-2 section in custom/homepage.json from base to alt', inputs:{composition_maps_path:'<abs path to fixtures/apply-change-routes/compositions/composition-maps>'}, outputs:{log_path:'<tmp>'}}` validates with `validateHandoffSchema` → `valid: true`. Same shape for `write-content` with `content_path` → required exactly `[content_path]`; for `dev-build-astro` with `output_path`+`project_name` → required exactly `[output_path, project_name]`.
2. **old route refused (criterion 1).** For each of the three skills: `validateHandoffSchema` on the same handoff with `route: 'targeted'` → invalid with an error containing `phase-route-unknown` and naming `targeted`; and `bun inject-context.ts <skill> <handoff> targeted` exits non-zero with stderr naming `targeted`.
3. **repair kinds resolve (criterion 2).** One handoff per batch skill — `design-compose-batch` kind `missing_slots`, `dev-extract-batch` `missing_fields`, `dev-assemble-batch` `failing_checks`, `write-batch` `missing_sections` and `violations` (five cases; `site_annotations` excluded — it is not a retired-bundle kind): the handoff carries `work.items: [{unit_id:'r1', path:<fixture abs path>, spec_path:<existing file>, output_path:<tmp dir>, repair:{kind, items:['x']}}]`; `bun inject-context.ts <batch-skill> <handoff>` exits 0 and stdout contains `## Subroutine: targeted/<mapped>`; `validateHandoffSchema` on the batch handoff is valid. The test keeps its own expected `{batch, kind, subroutine}` table — enumerate the five explicitly, do not scrape the SKILL.md frontmatter at runtime.
4. **missing read refused (criterion 2).** The same write-batch repair handoff with `spec_path` dropped: `inject-context write-batch <handoff>` exits non-zero with stderr containing `batch-missing-read` and `spec_path`.
5. **recorded replay (criterion 6).** For each case dir under `.claude/hooks/tests/fixtures/apply-change-routes/recordings/*/`: read `handoff.json`, `changed-files.json` (`{path: {before, after}}` map), and `meta.json`; `validateHandoffSchema` on the recorded handoff is valid; `assertDiffTouchesOnlyTarget(caseName, changedFiles)` (import from `.claude/workflow/scripts/lib/apply-change-diff.ts`, written by a parallel unit — treat it as available; if absent at runtime the test still compiles, import path only) holds; `meta.json` carries non-empty `model`, `argv`, `captured_at`. If the `recordings/` dir is absent or empty, this case throws a clear error (recordings are a required artifact).
6. **inject-context.test.ts updates.** Line ~166: `targeted (targeted/apply-change` → `apply-change (targeted/apply-change`. Lines ~361-363: `run(['dev-build-astro', handoff, 'targeted'])` → `run(['dev-build-astro', handoff, 'apply-change'])`, keep the `## Subroutine: targeted/apply-change` assertion unchanged.

## 3. Read-first

- `.claude/hooks/tests/inject-context.test.ts` :15-80 (`run`, `writeHandoff`, `specRoot` patterns), :160-170, :355-370 — copy the spawn helper shape.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` :90-130 — `validateHandoffSchema` import/context pattern.
- `.claude/hooks/validation/validate-handoff-schema.ts` exports :1709-1725 (`resolveRouteEntries`, `resolveEffectiveInputManifest`, `validateHandoffSchema`, `createHandoffValidationContext`).
- `.claude/skills/_shared/scripts/context-build.ts` :175-195 (batch repair mapping + `batch-missing-read`).
- `.claude/hooks/tests/fixtures/apply-change-routes/` — fixture layout (README describes targets).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- New: `.claude/hooks/tests/apply-change-routes.test.ts`.
- Edit: `.claude/hooks/tests/inject-context.test.ts` two spots (criterion 6).
- Imported interface (parallel unit writes it): `.claude/workflow/scripts/lib/apply-change-diff.ts` exporting `assertDiffTouchesOnlyTarget(caseName: 'compositions'|'write-content', changed: Record<string,{before:string,after:string}>)` — throws on violation. If the file is not present when you finish, still commit; A's lane test run gates on it.
- Handoffs: write to `fs.mkdtempSync` dirs; `spec_path`/`path` may point at the committed fixture files (existence is checked for reads where declared).
- Batch handoff minimum: `{$schema:'handoff-v1', id, skill:'<batch>', mode:'direct', inputs:{}, outputs:{}, work:{items:[…]}}` — match the shapes in `inject-context.test.ts` batch tests :425-460.

## 5. Do-not

- Do not edit any SKILL.md or fixture file — this unit owns only the two test files. A mismatch about fixture shape goes back to A.
- Do not weaken criterion-2 coverage by omitting a repair kind; all five cases land.
- Do not rename `targeted/apply-change` assertions that name subroutine IDs (file names, valid).
- `inject-context.test.ts` changes are exactly the two named spots. Reason: minimal diff on a shared test file; other `targeted/` hits there are subroutine-file assertions that stay true.
- If `resolveEffectiveInputManifest` has a different call signature than assumed, adapt the assertion to still prove the required-keys set — never skip the input-set check.

## 6. Ordered steps

1. Write the new test file skeleton: imports, `run` helper copied locally, fixture dir constant.
2. Implement cases 1-2 (route entries, effective manifest required keys, refusal via schema + injector).
3. Implement case 3-4 (batch kinds table, missing-read refusal).
4. Implement case 5 (recordings replay, fail-hard when absent).
5. Edit `inject-context.test.ts` :166 and :361-363.
6. Run `bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts ./.claude/hooks/tests/inject-context.test.ts` — the recordings case may fail on missing recordings before Wave 3 records them; that is expected, report it. Everything else must pass.
7. Run the changed-tests command; paste results.

Advisory size: 2 files (one new ~200 lines), under 30 turns.

## 7. Commands

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify` plus the targeted `bun test --isolate` run above.

## 8. Done-when, evidence and report

Done when cases 1-4 pass, case 6 edits land, the recordings case exists and fails only on absent recordings (or passes if they landed), and the checks command exits 0. Commit one commit on your worktree HEAD with message `apply-change-routes: blocking route/repair/replay tests` and trailer `Test-Change: .claude/hooks/tests/inject-context.test.ts route rename follow-up (retired targeted route key; assertion names unchanged subroutine file)` — check `src/test-files.ts` path rule; if it does not cover this file, omit the trailer. Return the commit ID and fill below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
