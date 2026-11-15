# Brief r2: page-records e2e live replan ownership rows (check.fix, merge red)

Worktree: `/home/ivan/.akrogon/worktrees/framework/theme-owned-research-plan-r2` (detached at fdf98fc2e0).

## 1. Goal

`page-records-e2e.test.ts` passes again under the not-live ownership requirement (plan D1, D9, brief What bullet 3: not-live test setups get explicit ownership). The rule from the dated plan note: test setups whose recorded peer pages conflict with their ownership rows get upkeep, and no expectation changes.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` exits 0 (2 tests pass).
2. No `expect(...)` line, fixture file or product code changes. Only setup code in that one test file changes.

## 3. Read first

- `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`: the test. Line ~213 `writeBoundOwnership(...)` before the first plan was already added in fdf98fc2e0, and that first plan now passes. `copyPeerFixtures` is at ~154, and the live update replan is at ~283.
- `.claude/skills/arch-discover-providers/test/ownership-helpers.ts`: `readFrozenStock`, `wholeKindRows`, `writeBoundOwnership(configPath, net00, rows?)`, `TopicOwnershipRow` type from `.claude/workspaces/seo/satellite-network/lib/topic-ownership.ts`.
- The pattern to copy: commit b039b11703 (`git show b039b11703`), `peerSwappedRows` in `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`. A staged peer gets the ownership rows that match the pages its fixture holds.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list

Owned path: `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` only.

The failure today (log `implementation/check-repair-page-records-1794612711800-1051931.log`): the live replan at line 283 throws `site-1: PAGE_RECORD_POOL_TOO_SMALL page_kind topic_hub need 3 have 2`.

Cause: the config has three `info_or_blog` sites (site-1, site-2, site-5). `wholeKindRows` splits the topic_hub groups across them in config order. The peer site-5 fixture sitemap (`fixtures/page-records/sites/site-5/03-ia/sitemap.json`) holds the groups "Water Pressure Care" and "Winterizing Plumbing". On a live network `runPlan` passes the present record, and the peer's recorded record ids are excluded from the affected sites' draws. So a site-1 row that holds a peer group loses it.

Change: after `copyPeerFixtures(artifactRoot)` and before the live `runPlan` at ~283, rewrite the ownership with `writeBoundOwnership(configPath, join(artifactRoot, '00-network'), rows)`. In `rows`, site-5 owns every record whose group is a group of a record its fixture sitemap holds. site-1 and site-2 split the remaining topic_hub/article groups, alternating in stock order (6 remaining groups, 3 each). Non-info rows (site-3 local_qa, site-4 review_or_comparison) stay as `wholeKindRows` gives them. Derive the peer groups from the fixture sitemap's `record_id`s and the frozen stock (`readFrozenStock`). Do not hard-code group names. Add one short comment saying why.

## 5. Do-not, reasons, exceptions

- Do not change any `expect`, fixture JSON, `ownership-helpers.ts` or product code. Reason: tests are locked after planning, and the product requirement is the criterion. Exception: none. If setup rows cannot make the test pass, return a mismatch with the output.
- Do not edit other test files. Reason: A owns the lane and the sibling repairs already landed. Exception: none.
- Do not run `akrogon verify` or the whole suite. Reason: A runs proof and checks. Exception: none.
- If site-1 or site-2 still comes up short (for example, articles per hub), return a mismatch with the halt line instead of widening the rows to peer groups.

Restated: setup-only change in one file, with no expectation, fixture, helper or product edit. Any blocker returns a mismatch with evidence.

## 6. Steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Edit the test as in section 4 (criterion 2).
3. Run the section 7 command (criterion 1).
4. Commit with the message below.

Advisory size: 1 file, under 8 turns.

Commit message (exact trailer required):

```
test(topic-ownership): page-records e2e live replan gives the peer its fixture groups

Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts brief What bullet 3 (not-live setups get explicit ownership): before the live replan the peer site-5 owns the groups its fixture sitemap holds and site-1/site-2 split the rest; no expectation changed
```

Do not add a Co-Authored-By line.

## 7. Commands

`akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/topic-theme-fit/theme-owned-research-plan/implementation --name r2-page-records -- bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`

## 8. Done-when and report

Done when criterion 1 is green and the commit exists. Return the commit id and the `check r2-page-records: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
