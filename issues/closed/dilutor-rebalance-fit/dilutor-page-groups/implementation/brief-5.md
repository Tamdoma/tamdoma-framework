# Brief U5: group-rule wording in the three doc surfaces

Worktree: /home/ivan/.akrogon/worktrees/framework/dilutor-page-groups-u5 (detached HEAD at the leaf branch; run `bun install --frozen-lockfile --backend=copyfile` there first).

## 1. Goal

Implement plan decision D10: the dilutor-choice unit subroutine, the swap repair subroutine, and the two runbook entries state the page-group rule the code now applies, with the runbook limiting the fit-refresh remedy to a page-level shortage.

## 2. Acceptance criteria

`dilutor-page-groups-docs.test.ts` is the contract; all its literal pins must hold without breaking the surrounding prose:

- `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md` contains `slugs`, `judged_sources`, and names the group rule (case-insensitive "group").
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md` names the group rule and still contains `dilutor_swap_pending`.
- The `.claude/workspaces/seo/satellite-network/runbook.md` `rebalance_dilutors` entry names page groups, contains `eligible_on_citing_pages` and `REBALANCE_NO_CANDIDATES`, and recommends a fit refresh only for a page-level shortage (when `eligible_on_citing_pages` is 0 — not merely when capacity or reservations exhausted the list).
- The runbook `predeploy_dilutor_swap` entry names the group rule.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/dilutor-page-groups-docs.test.ts` — the binding assertions
- `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md`
- `.claude/workspaces/seo/satellite-network/runbook.md` — the two entries (~L47–49)
- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` and `predeploy-dilutor-swap.ts` on the branch — the behavior the docs must match (grouped ideas, `slugs`, halt detail `pages=` + four counts)
- `.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts` — scans the subroutine files; keep its pins intact
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Paths this unit owns:

- `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md`
- `.claude/workspaces/seo/satellite-network/runbook.md`

Must land first: U2–U4 (the code the wording describes is on the branch).

Required content (the code truth the docs must state):

- A `dilutor_refresh` idea now carries `slugs`: the citing-page group it covers. One `dilutor_choice` unit resolves one group's `candidate_urls`; its `judged_sources` must equal the idea's `slugs` (every member body is bound, swapped members included); a choice on a different membership is stale and re-judged; a null choice rejects only that group.
- Swap repairs (`dilutor_swap_pending` and the update block's `ideas` membership) scope to the group naming the page.
- `REBALANCE_NO_CANDIDATES`/`PREDEPLOY_NO_CANDIDATES` now name the group's `pages=` slugs plus the four counts; the runbook remedy recommends rerunning fit (`finalize/dilutor-fit` with citations first on recorded networks) only when `eligible_on_citing_pages=0`, i.e. a page-level shortage — an empty `after_cap`/`after_reserved` with positive eligibility is a capacity/reservation question, not a fit one.

Write minimal sentence-level edits inside the existing structure; do not restructure the documents.

## 5. Do-not, reasons and exceptions

- Do not touch scripts, tests, schema or other docs.
- Do not drop existing pins `topic-fact-docs.test.ts` or other doc tests assert (check the runbook entries and subroutine files keep every command name, finding code and phrase they pin — grep the test files for the surfaces you edit if unsure).
- Do not restate the whole design; one or two sentences per surface naming the group rule.
- Exception: none — wording that conflicts with the code truth returns a mismatch.

Reasons restated: docs are the operator-facing contract; literal pins exist so wording cannot silently drift from code, and other tests pin unrelated content in the same files.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` (only if needed — these are prose edits).
2. Edit the three files.
3. Run §7 until green.

Advisory size: about 3 files and under 8 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/skills/write-satellite-content/test/dilutor-page-groups-docs.test.ts`
- `bun test ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts`

## 8. Done-when, evidence and report

Both test files pass. Commit your chunk (`docs(dilutor-page-groups): group rule in subroutines and runbook` or similar; no test files change, no `Test-Change:` trailer). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit ID: <sha>
