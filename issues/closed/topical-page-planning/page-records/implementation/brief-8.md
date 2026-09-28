# Brief U8: repair round 1 (F1 plus swept nits)

## 1. Goal

Repair the recorded check.review findings without weakening criteria: review-B F1 (wrong halt-code claim) plus swept nits N1/N2 (B) and N1-N4 (A). No plan change: the plan is correct; the implementation and docs deviate from it.

## 2. Numbered acceptance criteria

1. `search-pools-citations.md` step 7 no longer claims every surviving ban violation halts `POOL_SMELL_FAILED`; it scopes `page_records` value failures to `POOLS_SCHEMA_INVALID` naming the record and rule.
2. `PeerPlanState.recordIds` and its population line are gone from `network-plan.ts`; exclusion behavior unchanged (peer pre-pass untouched).
3. `process.md` failure table plus `kit/quickref.md` failure list each carry a `PAGE_RECORD_POOL_TOO_SMALL` row matching the code's detail (`site_id`, `page_kind`, `pool_size`, `required`, raw pool below need).
4. Anatomy `SKILL.md` Step 1.2 niche-resolution line also requires `data/page-records/<niche>.json`.
5. `PageRecordObservation` is retyped so observations do not imply `record_id`: `Omit<PageRecord,'record_id'> & { source_url: string; observed_at: string }`; all call sites still compile and pass.
6. The three touched suites plus both gates are green.

## 3. Read-first list

- `review-B.md` F1 plus `review-A.md` N1-N4 at `issues/open/topical-page-planning/page-records/`
- The five files named in section 4 (read each target hunk before editing)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` `jointSelection` pre-checks (for the N2 row wording)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `arch-discover-providers/subroutines/discovery/search-pools-citations.md` (1 sentence), `arch-plan-satellite-network/scripts/network-plan.ts` (delete field at :238 plus population at :286 plus its comment), `arch-differentiate-satellite-anatomy/process.md` (1 table row), `arch-differentiate-satellite-anatomy/kit/quickref.md` (1 failure-list line), `arch-differentiate-satellite-anatomy/SKILL.md` (Step 1.2 line), `seo/satellite-network/lib/page-records.ts` (1 type line). Prerequisites: none. No shared test resource.

Binding texts:

- F1: replace step 7's trailing "...halts the build with `POOL_SMELL_FAILED`." with "...halts the build with `POOL_SMELL_FAILED`, except `page_records` value failures (empty, shape, reserved, or ban), which halt `POOLS_SCHEMA_INVALID` naming the record and rule." Keep the remedy sentence.
- N1: delete `recordIds: Set<string>;` from the interface and the `recordIds: new Set(...)` line plus its `// old peer pages...` comment in `peerState`. Touch nothing else in the file.
- N2: row: `| PAGE_RECORD_POOL_TOO_SMALL | The record or QA pool is smaller than the drawn count; detail carries site_id, page_kind, pool_size, required. |` (adjust only to match file style).
- N4: extend the Step 1.2 line to require both `data/slug-pools/<niche>/` and `data/page-records/<niche>.json`.
- A-N2: one-line retype; `build-pools.ts` already mints `record_id: entry.slug` explicitly, so no call-site change is expected (verify by running the suites).

## 5. Do-not, reasons and exceptions

- Do not change behavior, halt codes, or test expectations: doc-plus-type repair only.
- Do not touch any other file: minimal repair.
- Do not weaken any criterion or failing test: repair strictly improves alignment.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict, return a mismatch with file, line, and smallest fix; the exception is a revised brief from B.
- Restated: behavior stays fixed because this is a doc/type repair; scope stays minimal because repair must not wander; criteria stay strict because repair never weakens; `issues/` stays out because the gate rejects it; mismatches return to B.

## 6. Ordered steps

1. Apply the F1 sentence fix (criterion 1).
2. Delete the dead field and line (criterion 2).
3. Add the two failure-list rows plus the Step 1.2 line (criteria 3-4).
4. Apply the retype (criterion 5).
5. Run section 7; repair only this unit's files. Under 10 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root:

```sh
export AKROGON_BASE=ce0e1b6550c7b1f96a034209234c829cf349d4f5
bun test ./.claude/workspaces/seo/satellite-network/test/page-records.test.ts ./.claude/skills/arch-discover-providers/test/build-pools.test.ts ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted results, quoting each edited line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
