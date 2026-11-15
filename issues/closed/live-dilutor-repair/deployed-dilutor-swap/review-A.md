# Review A — check.review, deployed-dilutor-swap

- Base: `25067ae595` (origin/main at review)
- Reviewed head: `77f55009ba` — 7 commits, 13 files, +1300/−185.
- Verification evidence: `akrogon verify` green on head (receipt in implement pass); run-check logs `check-swap-final`, `check-rebalance-final`, `check-republish-final`, `check-prep-live-final`, `check-verify-net-final`, `check-typecheck-head` all 0 under `implementation/`. All planned criterion tests run under plan.md's named commands on the final head.
- AREA.md files in diff: none. Docs touched: runbook swap + verify paragraphs, `check-dilutor-liveness.md` halt bullet, opener header — read against the changed behavior, all accurate (rebalance paragraph's "deployed carriers... publish cadence" line is scoped to the over-cap problem and stays true: the swap repairs dead URLs, not over-cap rebalancing).

## Findings

### F1 (Fix) — live citers gated by raw eligibility-row membership: unrepairable permanent halt

Source: a real content path. On a live site, a page links `failed_url` but the URL is absent from that page's `dilutor-eligibility.json` row — realistically reached when the link was written after `finalize/dilutor-fit` ran, or when the URL was never a fit candidate on that page. `verify-network` (now per this leaf) names `predeploy-dilutor-swap.ts <network_id> <url>` as the remedy for deployed withdrawn rows.

Defect: `citingSlugsFor` in `predeploy-dilutor-swap.ts` (~line 101) applies `if (live) { ... if (!raw.has(url)) continue; }` — live citing pages are dropped unless `failed_url` is in the page's raw eligibility row. Never-deployed citers keep the plain body-link rule.

Consequence today: the operator runs the command verify names; the withdrawal records (permanent), but the page gets no group and no idea — silent skip, not even a refusal. The withdrawn link stays; `VERIFY_WITHDRAWN_DILUTOR_LINK` halts again forever. One real page on one live site makes the remedy self-defeating. The comment's rationale ("repairs a recorded fit, not a stray link") is not in the design: the brief plans "the same grouped dilutor_refresh idea it plans today for never-deployed sites" on each live citing site, and the never-deployed definition of citing is a body link. `PREDEPLOY_FIT_PAGE_MISSING` already refuses pages with no row at all; row-nonmembership is a candidate-pool fact (the intersection still covers the page's replacement options), not a citing gate. Hits brief criterion 1 ("a run for a URL ... sites cite ... one grouped dilutor_refresh idea per citing-page group").

Repair: delete the `if (live)` block (keep the `live` variable removed or unused); live and never-deployed citers share the body-link rule.

### N1 (Nit) — `republishSite` pre-lock pass sniffs the MISSING message

`republishSite` calls `deployedEntryPlacement(ledger, networkId, siteId, null)` inside `try/catch` and treats a `HALT: REPUBLISH_BASELINE_MISSING:` message prefix as "a new entry is needed". Works today and all 17 republish tests pass, but it couples control flow to error text: a detail-string change to that code (e.g. extra context) silently turns a normal `already_open`/`republished` run into a crash — the crash is loud, and the 17-test file exercises the happy paths, so it would surface on the first run after such an edit. Reproduction concern only; deferred because the alternative (duplicating the site/open-entry checks or reading the snapshot before `already_open`) either re-forks the shared checks or changes observable read order. Would promote to a Fix if a change to `REPUBLISH_BASELINE_MISSING`'s detail text is ever needed, or if a caller needs to distinguish MISSING from other refusal outcomes programmatically.

## Verdict

`fix` — F1 is a live contract defect (the verify remedy names a command that cannot complete the repair for a realistic live-site state).

## check.fix — 2026-11-14

Starting head: `3b762ce61f` (B's F3 repair applied). Repaired head: `25c08d16b8`.

### F1 repaired (A F1 = B F1)

- Test commit `f90ec01470`: `liveFixture` overwrites site-2's page-b with a non-citing body (the seed body made it a body citer whose fit row lacks the URL); new test keeps a live body citer absent from its refreshed fit row (site-3 page-c) and asserts it gets a deployed-baseline entry with a grouped idea.
- Product commit `25c08d16b8`: `citingSlugsFor` drops the live-only raw-eligibility gate; live and never-deployed citers share the body-link rule. `PREDEPLOY_FIT_PAGE_MISSING` still refuses pages with no row at all.
- Red on reviewed head, before fix: `check fix-a-f12-red2: 1 .../check-fix-a-f12-red2-1794615108975-2169528.log` — site-3 silently skipped (sites ['site-1']). Green after: `check fix-a-f12-green: 0 .../check-fix-a-f12-green-1794615136573-2182401.log`.

### F2 repaired

- Test commit `f90ec01470`: the grouped drained-empty test rewritten to true selector exhaustion (group row offers only the withdrawn URL; halt names site/replace/pages; stored list kept — drain is not persisted on a pre-write halt), reconciling criterion 4 with the selector rule; new test covers B's two-swap recovery (first swap plans grouped pending [NEW_A], fit refresh adds NEW_C, second swap withdraws NEW_A, pending rewritten to [NEW_C]).
- Product commit `25c08d16b8`: `collectPendingSwapIdeas` drops `subtracted.length === 0` from the live fixed rule; only slugs-less (cadence) pendings are always fixed. A mutable grouped pending with an empty list re-enters the selector and is excluded from `unreplanned` via `replannedPairs` on rewrite.
- Red before fix: same log — unreplanned-path halt `site-2/pend-halt ... lost=` instead of selector-exhaustion detail; recovery run halted `PREDEPLOY_NO_CANDIDATES` instead of rewriting to NEW_C. Green after: same green log.

### Proof reruns on `25c08d16b8`

| Command after `akrogon run-check --name <label> --` | Kept check line | Result |
| --- | --- | --- |
| `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` | `check fix-a-swap: 0 .../check-fix-a-swap-1794615139666-2183580.log` | 43 pass |
| `bun test ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts` | `check fix-a-rebalance: 0 .../check-fix-a-rebalance-1794615142344-2185455.log` | 25 pass |
| `bun test ./.claude/hooks/tests/republish.test.ts` | `check fix-a-republish: 0 .../check-fix-a-republish-1794615143176-2185881.log` | 17 pass |
| `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'live republish-and-swap'` | `check fix-a-prep: 0 .../check-fix-a-prep-1794615143862-2186491.log` | 1 pass |
| `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | `check fix-a-verify: 0 .../check-fix-a-verify-1794615150269-2187452.log` | 185 pass |
| `bun run hooks:typecheck` | `check fix-a-typecheck: 0 .../check-fix-a-typecheck-1794615158216-2192191.log` | clean |
| `akrogon verify` | `verify leaf 25c08d16b8...: green` | green |

No operator actions. Product worktree clean. Move requested: `check.review`, slot B, to re-check A's repair diff.

## check.fix round 2 — F4 — 2026-11-14

Starting head: `25c08d16b8`. Repaired head: `e3e7eb571a`.

### F4 repaired

- Test commit `eadc2b9522`: the grouped-live drained-empty exhaustion test corrected to criterion 3 — persisted `[]`, post-write `unreplanned` halt naming `site-2/pend-halt`; new producer-made case: real swap creates the grouped pending `[NEW_A]`, real second swap withdraws `NEW_A` and persists `[]` before `PREDEPLOY_NO_CANDIDATES`, both withdrawals recorded.
- Product commit `e3e7eb571a`: an exhausted *existing live* pending now goes through the write path — `recordSwapIdeas` persists the drained list, then the `unreplanned` halt names `site/idea/lost`. Fresh groups and never-deployed pendings keep the withdrawal-only pre-write halt; a fresh exhaustion beside a live pending exhaustion is appended with its counts in the post-write halt. Selector output for exhausted indexes is skipped in the plan/rewrite loop.
- Red on `25c08d16` with product revert only: `check fix-a-f4-red: 1 .../check-fix-a-f4-red-1794615644703-2370549.log` — ledger kept `["https://new.example/a"]`. Green after: `check fix-a-swap2: 0` (44 pass incl. B's two-swap trace) and `check fix-a-f4-green: 0` (9 drain-related cases).
- Plan D13 reconciliation: the pre-write exhaustion reading survives for fresh groups and never-deployed pendings; criterion 3's persisted drain wins for existing live pendings because the ledger write is the only place drains persist.

### Proof reruns on `e3e7eb571a`

| Command after `akrogon run-check --name <label> --` | Kept check line | Result |
| --- | --- | --- |
| `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` | `check fix-a-swap2: 0 .../check-fix-a-swap2-1794615650933-2373455.log` | 44 pass |
| `bun test ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts` | `check fix-a-rebalance2: 0 .../check-fix-a-rebalance2-1794615658842-2385412.log` | 25 pass |
| `bun test ./.claude/hooks/tests/republish.test.ts` | `check fix-a-republish2: 0 .../check-fix-a-republish2-1794615676657-2400212.log` | 17 pass |
| `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'live republish-and-swap'` | `check fix-a-prep2: 0 .../check-fix-a-prep2-1794615677794-2401019.log` | 1 pass |
| `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | `check fix-a-verify2: 0 .../check-fix-a-verify2-1794615668120-2386925.log` | 185 pass |
| `bun run hooks:typecheck` | `check fix-a-typecheck2: 0 .../check-fix-a-typecheck2-1794615674030-2395135.log` | clean |
| `akrogon verify` | `verify leaf e3e7eb571a...: green` | green |

No operator actions. Worktree clean. Move requested: `check.review`, slot B re-check.
