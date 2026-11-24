# Brief 1 — restore the dist leg and aggregate stale sites in the two build-freshness loops (review F1)

Worktree: /home/ivan/.akrogon/worktrees/framework/one-build-freshness-rule-u1 (create commit: 8f943a0f9c)

## 1. Goal

Review F1 (confirmed `repair`): `buildFreshness` computes `distHash`, but both freshness loops discard it, so post-build dist drift is invisible at the network-build comparison and at review-prep. Add the `!distMatches` leg to both loops and halt once naming every stale site (plan D12's partial-rebuild scenario leaves multiple siblings stale; a first-stale throw hides the rest). Plan D3/D4 contract: `BUILD_INPUTS_STALE` names `site:dist` on dist-only mismatch, `site:dist,<keys>` combined, and `route: re-enter network-build`.

## 2. Numbered acceptance criteria

1. `verifyPayloadFreshness` (audit-core.ts ~L1938–1954): collect per-site stale detail across the whole loop; after the loop, if any site stale, throw `AuditHalt('BUILD_INPUTS_STALE', '<site>:<detail>; <site2>:<detail2> route: re-enter network-build')` where detail is `'dist'` when `distHash !== record.dist_tree_hash` only, `'dist,' + changedInputs.join(',')` when both, else `changedInputs.join(',')`. `AuditHalt`/`BuildRecordHalt`/`DomainPurchaseHalt` conversions inside the per-site try stay as they are (they still throw immediately inside the loop — only the stale verdict defers).
2. `prepareRenderedReview` (prepare-rendered-review.ts ~L476–500): same shape — collect `<siteId>:<detail>` over `heldForFreshness`, then one `PrepHalt('BUILD_INPUTS_STALE', <same message>)` after the loop.
3. `site:dist` naming: a dist mismatch contributes the literal `dist` to that site's detail.
4. Existing messages still contain what committed tests assert: `site-1`, the changed key names, `re-enter network-build` — the three `build inputs stale:` cases in run-fixtures.ts and the chain test `a stale held site blocks network-build` must pass unchanged.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `verifyPayloadFreshness` L1938–1954, `HeldSite`, `AuditHalt`
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — freshness loop L466–500, `PrepHalt`
- `.claude/skills/_shared/libraries/build-record.ts` — `buildFreshness` returns `{record, distHash, changedInputs}`; `record.dist_tree_hash` is the compare
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `audit-core.ts`: destructure `distHash` beside `changedInputs`; accumulate `stale: string[]` of `site.siteId + ':' + detail`; after the `for` loop, `if (stale.length > 0) throw new AuditHalt('BUILD_INPUTS_STALE', stale.join('; ') + ' route: re-enter network-build')`. The `building` skip and the halt-class conversion are unchanged.
- `prepare-rendered-review.ts`: identical pattern with `PrepHalt` and `siteId`.
- No other files. `buildFreshness` signature unchanged.

## 5. Do-not, reasons and exceptions

- Do not change `buildFreshness`, the halt classes, or the `STALE_PAYLOAD_DETECTED` loop — the payload leg stays after freshness as today.
- Do not touch any test file — a planned test that is wrong or red returns a mismatch to A with evidence, never a test fix.
- Do not reformat or reflow the surrounding try/catch structure beyond the accumulation — minimal diff.
- Never run any `git stash` subcommand (shared stash across worktrees); to set work aside commit it as a WIP commit and before returning run `git reset --soft <creation commit>` so the returned commit is one.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the two loops and `buildFreshness`. (~15 min)
2. Edit audit-core.ts per criterion 1.
3. Edit prepare-rendered-review.ts per criterion 2.
4. Run the targeted commands; all green.

Advisory: 2 files, under 12 turns.

## 7. Commands

- `akrogon run-check --name 'u1-build-inputs' -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'build inputs'`
- `akrogon run-check --name 'u1-spine' -- bun test --isolate ./.claude/hooks/tests/satellite-review-spine.test.ts`

## 8. Done-when, evidence and report

Both stale cases still halt `BUILD_INPUTS_STALE`; code shows the dist leg and aggregate collection. Report the four fill-in lines plus the commit id you created in the worker worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
