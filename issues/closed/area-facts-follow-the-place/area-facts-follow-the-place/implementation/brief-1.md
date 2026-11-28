# Brief 1: allocator follows page briefs (U1)

## 1. Goal

`allocate-area-facts.ts` reads each requested unit's page brief from the wireframes folder and deals area facts by place, quota and service (plan D1 to D12). `extract-unit-specs.md` Step 5b and Step 7 describe the new rules and command (D13).

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/area-facts-allocation.test.ts` passes all 17 cases (today 9 pass, 8 fail). The test file is planned and committed. Read it first: it is the exact contract.
2. `bun test ./.claude/hooks/tests/ia-spine.test.ts -t ia-c15` passes. It runs the allocator on Buffalo geo pages with the stage 6 wireframes and pins the Step 5b sentence with the regex ``/page brief has `area`[^.\n]*covers that area/i``.
3. `bun run hooks:typecheck` passes.
4. `bun test ./.claude/hooks/tests/website-writer-context.test.ts` still passes (it pins the script path).

Expected and fine: `client-voice-spine.test.ts` "area_facts allocation" goes red after this unit, because the old recordings have no `service_entries`. Do not touch it. A rerecords later.

## 3. Read-first list

- `.claude/skills/write-content/scripts/allocate-area-facts.ts` (whole file, the pattern to extend)
- `.claude/hooks/tests/area-facts-allocation.test.ts` (whole file)
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts`: `readWireframes`, `joinRoute`, `WireframeError`, `PageBrief` (`page_role`, `services`, `office`, `area` optional). `joinRoute(set, route).page_brief` is `null` when the route has a stem but no page brief, and it throws `ROUTE_STEM_MISSING` when no stem lists the route.
- `.claude/skills/write-research-voc/scripts/check-local-facts.ts`: `LocalFacts` shape
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: Step 2.6 (read-wireframes), Step 3 template (`route`, `area_facts`), Step 5b (about lines 764 to 779), Step 7 AREA FACTS block (about lines 887 to 891)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/write-content/scripts/allocate-area-facts.ts`, `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`. No shared test resource. No prerequisite. Worktree created at commit: `1b73df42e2`.

Allocator (D1 to D12):
- D1. Request `{"units":[{"unit_id","places"}],"service_entries":{"<entry id>":"<service key>"}}`. `service_entries` required (may be `{}`), values strings, else exit 1 `REQUEST_INVALID`. Export `type AllocationRequest = { units: AreaRequest[]; service_entries: Record<string, string> }`.
- D2. CLI `allocate-area-facts.ts <facts_path> <spec_dir> <wireframes_dir>`. Call `readWireframes(W)` once. A `WireframeError` exits 1 with its message (same `allocate-area-facts: <message>` stderr form as the other errors).
- D3. Each requested spec must hold a text `route`, else exit 1 `UNIT_UNKNOWN`. Brief = `joinRoute(set, spec.route).page_brief`. `null` brief: no role, services `[]`.
- D4. Project service keys = union of `services` over every page brief in W (not only requested units).
- D5. Before any write: an id in `service_entries` absent from `facts.entries` exits 1 `ENTRY_UNKNOWN` naming the id. A key not in D4's set exits 1 `SERVICE_UNKNOWN` naming key and id. Add both codes to the error-code union.
- D6. Quota: `page_role === 'gbp_landing_page'` is a landing, one row per covered place (today's `location-page` per-place guard). Else a unit whose request has exactly one distinct place is single-place, no quota. Else 2. Remove the `unit_type` read.
- D7. Sort units by `unit_id`. Each round: single-place units first, then the others, each in `unit_id` order. Each unit below quota takes its best eligible entry. Repeat rounds while any unit took one. Stdout follows the sorted order.
- D8. Eligible: not held, not already dealt, place covered, landing per-place guard, and service rule: an entry listed in `service_entries` fits only a unit whose `services` contain its key or are empty.
- D9. Score unchanged.
- D10. Folder rows after research rows, same unit order. Candidates: covered places where the unit holds no research row, capped at quota minus research rows. Skip a place whose folder row a held spec (untouched spec's `area_facts` row with `origin: folder`) or an earlier unit already holds.
- D11. `EXHAUSTED <unit> <place>`: one per folder row dealt (today's line), plus one for a single-place unit that ends with no research row and no folder row. Exactly one line per such unit, including when the place is not in scope (which also prints `UNRESEARCHED <place>`).
- D12. Stdout first prints one `SERVICE_ENTRY <entry id> <service key>` line per request entry, then `ALLOCATED`, `EXHAUSTED`, `UNRESEARCHED` as today.
- Update the header comment: usage with the third arg, the request shape, the stdout lines.

`extract-unit-specs.md` (D13):
- Step 5b point 2 replaces the four bullets. In order: SAB rules first and unchanged (service-area page covers its `service_areas` area, other SAB area-using units cover every `service_areas` area). Then a PLB landing (page brief `page_role: gbp_landing_page`) covers every row of its office's `locations/<office>/geo-areas.md`. Then a unit whose page brief has `area` covers that area (keep the words "page brief has `area`" and "covers that area" in one sentence, the ia-spine pin). Then a unit whose page brief has `office` and no `area` covers every `facts/local.md` scope place whose `location` is that office. Any other area-using unit covers no place and is not requested. Delete "the location it serves". Narrow the "never from facts/local.md" sentence: the office rule reads scope `location`. The page brief is the `page_brief` that Step 2.6 `read-wireframes.ts` prints for the route.
- Point 3: request adds `service_entries`: for the requested places, each `facts/local.md` entry whose subject is one of the business's services, keyed to that service's key as the page briefs' `services` name it. `{}` when none.
- Point 4: command gains `<wireframes_path>` as the third argument.
- Step 7 AREA FACTS template: add `SERVICE_ENTRY [entry id] [service key]` as the first line.
- Keep edits to these spots. Plain, short sentences in the file's style.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or fixture (`.claude/hooks/tests/**`). Tests are locked after planning. A planned test that looks wrong or stays red once your code is right: return a mismatch with the case name, actual output and the smallest fix.
- Do not change `check-local-facts.ts`, `wireframe.ts` or any other script. Out of scope.
- Do not change `facts/local.md` format or the score.
- Never run any `git stash` subcommand: all worktrees share one stash.
- To set work aside, make a WIP commit. Before returning, `git reset --soft 1b73df42e2` and make one commit for the unit.
- No `pkill -f`, `killall` or pattern kills.
Reasons restated: tests are A's contract, other scripts belong to other leaves, the stash is shared. Exception: a revised brief from A.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Edit the allocator (criteria 1, 3). Run the allocator test until green.
3. Edit Step 5b and Step 7 (criterion 2). Run ia-c15.
4. Run typecheck and website-writer-context (criteria 3, 4).
5. One commit, message `feat(area-facts): allocator follows page briefs, places and services`, no co-author line.

Advisory size: 2 files, under 15 turns.

## 7. Commands

- `akrogon run-check --name u1-af -- bun test ./.claude/hooks/tests/area-facts-allocation.test.ts`
- `akrogon run-check --name u1-ia-c15 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t ia-c15`
- `akrogon run-check --name u1-wwc -- bun test ./.claude/hooks/tests/website-writer-context.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

Done when all four commands exit 0 and the unit is one commit. Cite each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
