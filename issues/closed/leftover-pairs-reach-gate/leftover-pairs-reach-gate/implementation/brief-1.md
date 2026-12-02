# Brief 1 — Unit 1: verify gate (verify-rendered-review.ts + rendered-review-verify.md)

Worktree: `/home/ivan/.akrogon/worktrees/framework/leftover-pairs-reach-gate-u1`
Worker worktree creation commit: `04217cad5a` (detached HEAD).

## 1. Goal

Implement plan decisions D1, D2 and D7 of leaf `leftover-pairs-reach-gate` in the network-review-verify gate script and its doc. Outcome: `mergeVarietyFindings` returns requests only; every blocked surface in verify is deleted; a `same_design` pair with no holding member, a pair wholly outside scope, or a pair touching a photo-halting site writes nothing; a pair with a fresh in-scope holding member routes its one `design-repair` request to that member even when the other member's allowance is spent; a spent site whose own failed review carries a `design` finding adds a `DESIGN_REPAIR_REQUIRED` entry to the collected halts, so the halt names the site, the finding texts and the `operator_named_sites` route, alone keeping the `DESIGN_REPAIR_REQUIRED` code, combined rising as `REPAIR_REQUIRED` naming every class, with no envelope written on either.

## 2. Numbered acceptance criteria

1. Function contract: `mergeVarietyFindings(findings, mergeSites, designFindings, haltingGroupSites, affected)` returns `ReadonlyMap<string, { reasons: string[]; pairs: Array<{ left: string; right: string; page_kind: string; state: string }>; spec_path: string }>` — the requests map directly, no object wrapper. The exports `BlockedVarietyRow`, `BLOCKED_VARIETY_ROWS_SCHEMA` and `mergeBlockedVarietyRows` no longer exist anywhere in the repo.
2. Pair writes nothing and stays only in `08-review/variety-findings.json` (no request file, no envelope entry, no `00-network/homepage-design-blocked.json`) when: no member holds the design-repair allowance; or every member lies outside the walk's affected scope; or any member touches a photo-convergence halting group. This does not mean the pair dies when one member is spent: a fresh in-scope holding member still takes the pair's one request.
3. The per-pair fold/pick rules that do not involve the blocked path are unchanged: fold preferring an open member's existing request, fallback otherwise, first in-scope open holder picked first, count-only fallback applying only when the scope covers the full network, and fold/pick ordering over the strict final-request checks.
4. For every site in `designFindings` that ends with no request entry covering it after the merge, the merge pushes one halt entry `{ code: 'DESIGN_REPAIR_REQUIRED', detail: 'site=<siteId> ' + reasons.join('; ') + '; write 00-network/homepage-design-request.json with operator_named_sites' }` (reasons are that site's design-finding texts, each `url_path: failure` as already composed).
5. In the main flow, one halt rises after the design-merge writes: a lone collected class keeps its own code (e.g. `DESIGN_REPAIR_REQUIRED` alone, detail naming site, finding texts and the `operator_named_sites` route); several collapse to `REPAIR_REQUIRED` with every class named. The written-lines tail still prints `design-review-request.json written for <sites>` when requests were written; no `blocked rows for` line exists. No `repairs.json` envelope is written on any halt.
6. `rendered-review-verify.md` is rewritten: process step 4 drops the `blocked rows for <sites>` mention; `## Network variety` checks 5 and 6 drop every blocked-row clause (outside-scope pairs write nothing, convergence-touched pairs write nothing, no-member-holds writes nothing, requests-only gate hold) and gain the `DESIGN_REPAIR_REQUIRED` spent-finding halt rule; check 4 drops `and no blocked row`; the halts list gains `DESIGN_REPAIR_REQUIRED` beside the other repair classes.

Planned tests proving this unit (already in the branch, red before your change — you write no test):

- `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — all 36 cases, including: requests-only merge return shape (`merged.size`, no `.blocked`), the dropped blocked halves, holder rescue `a fresh member of the walk takes the pair even when the other member is spent`, no-holder pair writes nothing, halting-site pair writes nothing, outside-only pair writes nothing, and the open-cycle stamp routing rules.
- `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts -t 'a leftover pair with no holder passes verify and approval'` — fixture pair with no holder: verify passes, `repairs.json` holds an empty `repairs` list, no `00-network/homepage-design-blocked.json` exists anywhere in the network artifact root (asserted via `readdirSync` of `00-network`), and the real `assertReviewedBuilds` (imported from `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`) passes on the envelope.
- `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts -t 'a design finding on a spent site halts DESIGN_REPAIR_REQUIRED'` — two-pass shape: spent site-1 with a `design` finding alone halts `DESIGN_REPAIR_REQUIRED` naming `site-1`, both finding texts and `operator_named_sites`; combined with a `page_content` finding on site-2 it halts `REPAIR_REQUIRED` with both classes in the detail. Both passes leave no envelope.
- `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts -t 'verify routes a repeated verdict to the fresh member of the pair'` — rescue: the request lands on the fresh member, the spent member has no request file.
- `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts -t 'gate log stamp counts design repairs'` — one request entry through a fresh holder pair.
- `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts -t 'photo convergence'` — halting-group suppression: no design envelope entries for either site, `repairs` empty.

If a planned test is wrong or stays red once your product code is correct, return it as a mismatch — never edit a test.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — the whole design-request merge region: `mergeVarietyFindings` (roughly lines 700–875), the main flow's design-merge block (roughly lines 1070–1310: request writes, blocked envelope loop, blocked file write, collected-halt throw, envelope assembly).
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — the exact new expectations.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the fixture-level expectations (`a leftover pair with no holder passes verify and approval`, `a design finding on a spent site halts DESIGN_REPAIR_REQUIRED`, `verify routes a repeated verdict to the fresh member of the pair`, `gate log stamp counts design repairs`, photo-convergence case).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — the doc you rewrite, sections: process steps 4–6, `## Network variety` checks 4–6, `## Halts`.
- Pattern to copy for the halt detail: the existing `PHOTO_REPAIR_REQUIRED` collection in the main flow (convergence halts at roughly line 1195) — same shape `{ code, detail }` pushed into `collectedHalts`.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` for `DesignReviewRequest`, `varietyFindingsPath` (unchanged consumers).
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`

Chunks that must land first: none (wave 1). Shared test resources: none — unit 2 edits `design-prep.ts` and the replay readers, unit 3 edits `gather-network-state.ts`; neither touches your files.

Changes in `verify-rendered-review.ts`:

1. In `mergeVarietyFindings`: delete the `blocked` local map and the `blockSite` closure; delete all three blocked branches (pair outside affected scope, pair with no holder, halting-site pair) leaving nothing written in those cases. Keep the holder computation (`inScope`, `countHolder`, `holder`) and every fold/pick rule exactly as-is. In the `designFindings` loop, delete the non-holder branch that blocked the site; replace it with the halt push of criterion 4 — the halt fires for a non-holder finding-site with no request covering it. Because `foldAt` is unknown outside the pair loop, implement it as: the finding merges into `requests.get(siteId)` when a request already exists for the site; otherwise the halt entry is pushed (a holder branch keeps creating the standalone request as today). Pass the halt entries out through an optional 6th parameter `halts?: Array<{ code: string; detail: string }>` — existing test calls pass three or five arguments and see no behavior change; the main flow passes its `collectedHalts` array. Change the return type to the map itself (`return requests`) and delete `mergeBlockedVarietyRows`, `BLOCKED_VARIETY_ROWS_SCHEMA`, `BlockedVarietyRow` and their exports.
2. In the main flow: `const merged = mergeVarietyFindings(findings, mergeSites, designFindings, haltingGroupSites, affected, collectedHalts)`; the request-write loop iterates `merged` (now the map). Delete the `for (const row of merged.blocked)` envelope loop, the `if (merged.blocked.length > 0)` blocked-file read/merge/write block, and the `blocked rows for` written line; the written-lines tail keeps only the request line. Delete `readJsonFile` if it ends unused (check other uses first — if used elsewhere, keep it).
3. Order check: the collected-halt throw already happens after the request writes and before the envelope write. `merge.halts` (page_content etc.) and photo convergence halts are already pushed before the design merge runs, so a combined halt names every class — this is the existing mechanism, you only add the design entries.
4. Stale comments: update the comment above `mergeVarietyFindings`, the all-kind-design-review comment block in the main flow (the "request/blocked writes" phrasing), and any other comment naming blocked rows in this file.

Changes in `rendered-review-verify.md`:

- Process step 4: delete the ` / `blocked rows for <sites>` part of the written-lines sentence.
- Network variety check 4: delete `and no blocked row` from the convergence-suppression sentence.
- Network variety check 5: delete the outside-scope blocked-row clause (an outside-scope pair now writes nothing — say so), the pooled-site blocked clause, the `packaged member with a spent allowance blocks the pair` sentence (replace: a spent member never takes the request; a fresh holding member does), the whole final blocked-file merge description (`When no member holds allowance ...` through `Blocked pairs produce no design request.`), and add the halt rule: a spent in-scope site whose own failed review carries a `design` finding and whose finding is not covered by a request collects `DESIGN_REPAIR_REQUIRED` naming the site, the finding texts and the `operator_named_sites` redesign route (`00-network/homepage-design-request.json`), rising with the other collected classes.
- Network variety check 6: delete the blocked-row envelope entry clause, keep the request entry rule unchanged.
- `## Halts`: add `DESIGN_REPAIR_REQUIRED` to the repair-class halt line.
- Delete every other `design-blocked`/`blocked rows` mention in the doc, including in the variety writer description if present.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file. Planned tests red or wrong once your code is correct are a mismatch returned to A — the exception is a revised brief from A authorizing the change. Reason: tests are the planner's locked proof of the done-criteria.
- Do not touch `design-prep.ts`, `record-homepage-chain.ts`, `run-satellite-live-replay.ts`, `gather-network-state.ts` or any other file outside your two owned paths — they belong to parallel workers; edits there corrupt their diffs. Exception: none.
- Do not change `mergeReviewFindings` (the page_content/photo/chrome repair merge) or the envelope's `p2_coverage` synthesis. Exception: none — outside scope.
- Do not weaken the request routing: a pair with one fresh holding member must still write that member's request and envelope entry. The whole point of the leaf is that pass-through pairs stop blocking while repairable pairs keep holding the gate.
- Do not run `git stash` in any form — every worktree of this repo shares one stash and a pop can lift a sibling worker's edit. To check base behavior, create a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 04217cad5a` and make the unit's single returned commit, so the cherry-pick carries all the work.
- Run commands unattended: write no command that waits on a human, write no poll or sleep loop, run a slow command once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity (simpler single command, configured runner, your own read/edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; an undeclared value you need is a mismatch, not a workaround. No human answers a seat's command and you read only your brief, so this rule reaches you only here; there is no exception.
- Stop no process by command-line pattern (`pkill -f`, `killall`); the pattern matches sibling workers' runs. Use `akrogon stop-run <run-id>` with the id the run line printed; report a run you cannot stop as stuck.

## 6. Ordered steps

1. Read `verify-rendered-review.ts` merge region and main-flow design-merge block fully (criteria 1–5).
2. Read the planned tests in `all-kind-review.test.ts` and the named cases in `run-fixtures.ts` so the target behavior is exact before editing (all criteria).
3. Rewrite `mergeVarietyFindings` (criteria 1–4), then the main flow (criterion 5).
4. Install dependencies in your worktree (`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`), then run the unit tests: `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts`. Green evidence required.
5. Run the fixture tests: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts -t 'a leftover pair with no holder passes verify and approval'`, then the `DESIGN_REPAIR_REQUIRED` case, the rescue case, the gate-log case, the photo-convergence case. Note: fixture cases can take several minutes each (they build sites); set timeouts accordingly and run them in the foreground. Cases you did not break and which do not exercise the merge (e.g. content-verify cases) need no run.
6. Run the spine regression: `bun test --isolate ./.claude/hooks/tests/satellite-review-spine.test.ts -t 'stage 4'`.
7. Rewrite the doc (criterion 6).
8. Commit once on the detached HEAD with message naming the unit, e.g. `feat(leftover-pairs-reach-gate): verify passes leftover pairs, halts DESIGN_REPAIR_REQUIRED and drops the blocked surface`. You change no test file, so no `Test-Change:` trailer is needed — and must not appear, since you edited no test.

Advisory size: about 2 files and under 40 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```
bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts
bun test --isolate ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts -t 'a leftover pair with no holder passes verify and approval'
bun test --isolate ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts -t 'a design finding on a spent site halts DESIGN_REPAIR_REQUIRED'
bun test --isolate ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts -t 'verify routes a repeated verdict to the fresh member of the pair'
bun test --isolate ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts -t 'gate log stamp counts design repairs'
bun test --isolate ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts -t 'photo convergence'
bun test --isolate ./.claude/hooks/tests/satellite-review-spine.test.ts -t 'stage 4'
```

Run them as written from your worktree root. You never run `akrogon verify` or the full changed-tests command — those belong to A.

## 8. Done-when, evidence and report

Done when: every acceptance criterion is met in the code and docs, the commands of section 7 pass (paste exit codes and the pass/fail summary lines), and one commit exists on the detached HEAD containing the whole unit. Report through `hc send t4qy` with your worker name in the subject, including: the commit id, the report contents below, and any mismatch. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>` citing the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log. At most a short excerpt is pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
