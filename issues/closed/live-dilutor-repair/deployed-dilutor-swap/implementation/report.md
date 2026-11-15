# Implementation report: deployed-dilutor-swap

## Base and head

- Base at implement start: `1ad01e58c0` (rebased to `15b0555a5b`, then `25067ae595` before end-phase refresh).
- Final committed head: `77f55009baafbf5a85d9a85ab6b33a8ccb5bf1d6` (rebased onto `25067ae595`).
- Refresh: fetch+rebase run before first unit and before implement-end verify; both clean, no conflicts.

## Changed files and reasons

- `.claude/skills/admin-satellite-republish/scripts/republish.ts` — `deployedEntryPlacement` exported (plan D3/D4): the shared REFUSED→append→MISSING→MISMATCH→BUSY→add/open/new check; `republishSite` delegates pre-lock and in-lock.
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — `SwapContext.openEntrySites`; `collectPendingSwapIdeas`/`needsSwapWrite`/`recordSwapIdeas` take `pendingSites`; `livePlacements`/`liveSnapshots` opts drive the locked recheck (C1) and live row writes; drain scoped to `pendingSites`; `unreplanned` gains `slugs`/`cadence`; `affected_sites` on the receipt.
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` — D2 order: read-only load → citing scan on all configured sites → bound/fit refusals → live placement checks → withdrawal write → reload → plan/group/select → record; receipt gains `withdrawn_url`, `withdrawal_effect`, `affected_sites`; `not_covered` per C2; header rewritten.
- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` — passes `pendingSites = neverDeployed`, no live opts.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — deployed withdrawn remedy names the swap command (D10); 'publish cadence' removed.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `DrainedIdea.slugs`.
- `.claude/workspaces/seo/satellite-network/runbook.md` — swap paragraph rewritten (live coverage, resume order); verify paragraph updated by U3.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` — halt bullet names the command for live networks.
- Tests: see the three test commits.

## Workers

- U1 `deployedEntryPlacement` extraction — brief-1.md, worktree `deployed-dilutor-swap-u1`, commit `bd4a1d7a76` (cherry-picked as `eb69c70c7f`). Reported one test-fixture contradiction (busy arm unreachable); A corrected the fixture.
- U3 verify-network remedy + runbook verify paragraph — brief-2.md, worktree `deployed-dilutor-swap-u3`, commit `2c2dae36d3` (cherry-picked as `dcabade635`). Clean.
- U2 opener/main/rebalance/docs — brief-3.md, worktree `deployed-dilutor-swap-u2`, commit `6b631833a9` (cherry-picked as `3929c009b1`). Two test-contract mismatches (seed schema, `entry.site` shape) corrected by A; one design carve-out (snapshot-only non-live citers into `not_covered`) removed by A as `2752c4a0e` because design Q8/C1 refuses every deployed non-live citer.
- Worktrees removed; no leftover worker worktrees.

## Test corrections (A)

- `437011bd73` republish.test.ts — busy-arm fixture made deploy hash match the snapshot so BUSY is reachable.
- `932640fe6` predeploy-dilutor-swap.test.ts — stale-fit seed `'f'.repeat(64)` (schema-valid hex), `entry.site.baseline_*` shape, and criterion 7 rewritten to the Q8 refusal contract (old `not_covered` expectation contradicted design Q8/C1; verified live: `HALT: SATELLITE_REPUBLISH_REFUSED: [approved] site_id=site-2`, ledger byte-identical).

## Commands run and results (post-rebase head `77f55009`, all through `akrogon run-check`)

- `check swap-final: 0` — `bun test ...predeploy-dilutor-swap.test.ts` 40/40 green. Covers brief done-criteria 1–4 and 7 (live citing repair, placement arms, read-only refusals byte-identical, pending rules, drained-to-empty endings, receipt + doc reads).
- `check rebalance-final: 0` — 25/25, including the live-entries byte-identical test (criterion 6).
- `check republish-final: 0` — 17/17, `deployedEntryPlacement` arms green.
- `check prep-live-final: 0` — planRun dilutor_choice unit on a live republish-and-swap ledger (criterion 5, planRun arm).
- `check verify-net-final: 0` — 185/185, deployed remedy names the command.
- `check typecheck-head: 0` — `bun run hooks:typecheck` clean.
- `akrogon verify` on head `77f55009`: **green** (receipt printed `verify leaf 77f55009...: green`); runs the configured `cheap` check on a fresh checkout.
- Earlier greens on `437011bd73`/`932640fe6` heads: `check swap-full-head2: 0`, `check rebalance-head: 0`, `check prep-live-head: 0`, `check republish-head2: 0`, `check u1-republish: 0`; red runs recorded at planning under `check-plan-red-*`.

Logs under `implementation/check-*.log`; worker reports at `deployed-dilutor-swap-u{1,2,3}/report.md` paths now removed with their worktrees (reports were uncommitted); U1's mismatch content is preserved in `437011bd73`, U2's in `932640fe6` + `2752c4a0e`.

## Done-criteria mapping

1. Live citing site gets deployed-baseline entry + grouped idea; withdrawal once — 'criterion 1' test green (`swap-final`).
2. Placement arms + read-only refusals byte-identical — 'placement:' and 'refusals' tests green.
3. Pending rules on live open entries (drain, re-share, fixed, cadence-never-reshared, unreplanned cadence flag) — 'live pendings', 'drained to empty' tests green.
4. Deploy acceptance inputs + `dilutor_choice` unit — 'deploy acceptance' + `prep-live-final` green.
5. Rebalance leaves live entries byte-identical — `rebalance-final` live-entries test green.
6. Receipt fields + named docs + verify remedy — 'receipt'/'docs' tests + `verify-net-final` green.

## Known limitations / unverified criteria

- None unverified. Preflight freshness half (build record) is outside this leaf per proof P1 — deploy-acceptance test asserts the entry-side inputs only, as planned.
- `deploy acceptance` (T11a) is a read-back of produced ledger state, not a preflight invocation — by design (proof P1).
