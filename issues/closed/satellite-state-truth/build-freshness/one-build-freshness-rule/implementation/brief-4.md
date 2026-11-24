# Brief 4 — remove the `building` exemption from both freshness loops (review round 2 F1)

Worktree: /home/ivan/.akrogon/worktrees/framework/one-build-freshness-rule-u1 (create commit: 57e91e46ab)

## 1. Goal

Review round 2 F1 (confirmed): the design's held set is "all configured sites except archived". Both loops still exempt `current_state === 'building'` before reading the site's existing build record, so an operator/operator-tool transition `audited -> building` preserves a stale record + payload that then passes the comparison, flips readiness to `pass`, and lets prep capture the stale peer. Remove the exemption so a `building` site with a record is freshness-checked like any other held site.

## 2. Numbered acceptance criteria

1. `verifyPayloadFreshness` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` ~L1940–1943): delete the `building` `continue`. Every site in `sites` runs the freshness read; a `building` site whose record is missing/invalid surfaces `BuildRecordHalt` → `AuditHalt` via the existing catch; a stale one joins the aggregate `BUILD_INPUTS_STALE`.
2. `prepareRenderedReview` (`.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` ~L476–481): drop `'building'` from `heldForFreshness`'s filter — keep only the `archived` skip — and update the comment above the loop (it currently says building sites "cannot be stale").
3. The stale-accumulation shape from the previous repair is unchanged (`<site>:<detail>` list, one halt, `route: re-enter network-build`).

## 3. Read-first list

- `audit-core.ts` `verifyPayloadFreshness` ~L1938–1970; `prepare-rendered-review.ts` freshness loop ~L466–510
- `.claude/workspaces/seo/satellite-network/lib/site-state.ts` — `audited -> building` is a legal transition (that's the bypass vector)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `audit-core.ts`: remove the two-line `building` skip (and its comment).
- `prepare-rendered-review.ts`: `heldForFreshness` filter becomes `state !== 'archived'`; rewrite the loop comment to name the rule (config minus archived; a building site's record is checked, not skipped).
- Nothing else. No signature changes.

## 5. Do-not, reasons and exceptions

- Do not touch the test file — the committed chain case `a stale held site blocks network-build` already covers the regression; if it fails for a reason other than the intended repair, return a mismatch with evidence.
- Do not remove or alter the `archived` skip — an archived site can never refresh its record and would block forever.
- Do not restructure the try/catch or the aggregate throw.
- Never run any `git stash` subcommand; WIP → commit then `git reset --soft 57e91e46ab` so one commit returns.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read both loops.
2. Remove the skips per criteria 1–2.
3. Run the targeted commands; all green.

Advisory: 2 files, under 8 turns.

## 7. Commands

- `akrogon run-check --name 'u4-chain' -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts`
- `akrogon run-check --name 'u4-build-inputs' -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'build inputs'`

## 8. Done-when, evidence and report

The chain case's `building`-transition leg passes (peer still refused, readiness stays blocked) and the build-inputs cases pass. Report the four fill-in lines plus the commit id you created.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
