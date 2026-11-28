# Sub-brief U1: ia-plan and stamp code (leaf geo-reads-leave-ia-plan)

## 1. Goal

Implement plan decisions D1, D2, D3 in the `arch-create-ia` scripts so the criterion tests committed on this leaf's HEAD pass. The leaf removes `reads` from `geo_area` and `geo_service` page plan entries: the stamp drops them, the planner stops deriving them, the check refuses them.

## 2. Numbered acceptance criteria

1. `stamp-page-plan.ts` drops the `reads` key from entries whose `page_role` is `geo_area` or `geo_service` (as it already drops `borrows` from every entry); `reads` of every other entry survive verbatim.
2. `ia-plan.ts` `geoPages` emits geo rows as `{office, area, facts}` with no `read` key and never halts on a missing home read: `GEO_READ_MISSING` leaves `IaPlanCode`, `homeReads` is deleted, and `plan-pages.ts` plus `check-page-plan.ts` header comments drop `GEO_READ_MISSING`.
3. `checkPagePlan` refuses any `geo_area`/`geo_service` entry carrying a `reads` key (including `reads: []`) as `READS_MISMATCH` naming the route; non-geo `READS_MISMATCH` behavior is byte-unchanged. `GEO_AREA_SHARED`, the facts/local.md join, geo-refused reasons, geo-pages order and `SERVICES_MISMATCH` behavior are untouched.
4. The planned tests pass (section 7 commands), and you change no test file.

## 3. Read-first list

- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts` — `STAMPED_KEYS`, `stampPlan` entry mapping, header comment.
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` — `homeReads` (~L230), `geoPages` (~L283), `entryProblems` reads computation (~L470-520), `GeoPage` type, `IaPlanCode`.
- `.claude/skills/arch-create-ia/scripts/plan-pages.ts`, `.claude/skills/arch-create-ia/scripts/check-page-plan.ts` — header comments.
- The planned tests already encode the target behavior: `.claude/hooks/tests/page-identity.test.ts` `[pci-c1]` "the stamp drops reads" cases (~L185-243), `.claude/hooks/tests/ia-spine.test.ts` `[ia-c5]` (~L3053), `[gsp-c1]` (~L3695-3830). Read them as the spec.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths this unit owns (edit nothing else):

- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts`
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts`
- `.claude/skills/arch-create-ia/scripts/plan-pages.ts` (header comment only)
- `.claude/skills/arch-create-ia/scripts/check-page-plan.ts` (header comment only)

Chunks that must land first: none. No shared test resource. Creation commit: `acf889795e` (leaf HEAD at wave 1).

Concrete shape of the change (D3 detail): in `entryProblems`, the expected `reads` of a geo entry is no longer computed. For `geo_area`/`geo_service` entries the refusal fires iff `entry.reads !== undefined`; the problem line keeps the `READS_MISMATCH <route>` form. Detail wording is yours within that shape; the tests pin only the code and the route. The `geoKey`/`holder` computation stays because `SERVICES_MISMATCH` uses it; only its use in the `reads` computation goes. In `stamp-page-plan.ts` the drop keys on the entry's `page_role` value inside `stampPlan`'s map; update the header comment to say `reads` is dropped from geo entries. Delete `homeReads` entirely — it has no other caller.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file. A planned test that is wrong or stays red once your code is correct is a mismatch returned to A with evidence (the failing output and the smallest brief correction), never a test fix. Exception: a revised brief from A authorizing the change.
- Do not touch fixtures (`fixtures/ia-spine/**`), prose (`kit/contracts.md`, `subroutines/`), or `cut-scope.ts` — other units own them; overlapping edits break cherry-picks.
- Do not change non-geo `reads` behavior, `GEO_AREA_SHARED`, services validation or the geo join — the brief's unchanged behavior; regression cases in the planned tests pin them.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behavior on the base, use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick carries all the work.
- Do not widen scope or interfaces; return a mismatch instead. Exception: a revised brief from A.

## 6. Ordered steps

1. Read the planned test cases named in section 3 as the exact target behavior (criterion 4).
2. Edit `ia-plan.ts` (D2, D3), `stamp-page-plan.ts` (D1), the two header comments (criteria 1-3).
3. Run the section 7 commands; all must pass. Red/green evidence: the stamp and check commands were red before your change (they fail on today's code) and must go green.
4. Commit as one commit on the leaf branch head in your worktree (see section 8 message requirements).

Advisory size: about 4 files and under 20 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run these in your worktree after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

```bash
akrogon run-check --name u1-stamp -- bun test --isolate ./.claude/hooks/tests/page-identity.test.ts -t 'pci-c1'
akrogon run-check --name u1-check -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'gsp-c1'
akrogon run-check --name u1-planpages -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'geo pages join area and office'
akrogon run-check --name u1-ia-c5 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'all 25 geo areas'
akrogon run-check --name u1-c13a -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'ia-c13a'
akrogon run-check --name u1-ipd1b -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'ipd-c1b'
akrogon run-check --name u1-gso -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'gso'
```

## 8. Done-when, evidence and report

Done when all section 7 commands exit 0 and the four owned files carry the D1-D3 changes. Keep command output through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` lines; paste at most short excerpts.

The commit message carries no `Test-Change:` trailer — this unit changes no test file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
