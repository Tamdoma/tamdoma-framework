# Implementation report: derived-criterion-label

Slot A, implement, 2026-11-04. Delegated run: plan wave 1 held two units, both delegated in one wave.

## Base and head

- Pass-start AKROGON_BASE: `f1e713afee933317098c3cc25ae49815dcc7286c`
- Refresh 1 (pre-wave): base `f1e713afee` → `c87e8e806e` (origin/main), head rebased cleanly onto it
- Refresh 2 (post-landing): base `c87e8e806e` → `eb9831cc73` (origin/main), head rebased cleanly
- Committed head: `8ab7ee804085b2530fa00ffa85e6434aec6d95fd`
- `akrogon verify` on committed head: green (verify receipt printed `verify leaf 8ab7ee8040...: green`)

## Units and commits

- U1 `contract-and-derivation` (worker, brief-1.md): commit `934f7bbea2` → rebased `661b1b4eb9`, `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`. Exported `deriveRankingLabel` consumed by `parseRanking` and `validateDossierRanking` per D1/D2.
- U2 `lane-note` (worker, brief-2.md): commit `a0f8ef7ecf`, `.claude/skills/write-review-copy/subroutines/lanes/satellite.md`. `## Re-entry` section naming `content-review` per D4.
- A repairs on the lane:
  - `2856542c09` test corrections: C4 repair-draft body now writes `[[BODY_LINK_HOST]]` and hashes the post-injection body (the repair brief keeps a body-position client_link, so the literal-link draft refused `no_natural_host`; correction under the planned-test expectation rule — the draft contract requires the sentinel); the pre-fix assemble fixture's coincidental byte-equal `criterion`/`label` changed to `response_time_score`/`Response Time Score` since byte-equal labels now derive under criterion 2.
  - `2b9a538ad` → rebased `c8d14b1685`: dropped U1's out-of-scope `sourcedProperNouns` stored-label union; the fixture correction made it unnecessary and the change was outside the leaf's owned surfaces.
  - `8ab7ee8040`: `prepare-briefs.test.ts` ranking-label criterion-1 case moved to criterion `'42 response categories'` — it asserted the pre-leaf halt on label-less `response_time_minutes`, stale under the leaf's criteria; comment updated, assertions unchanged.

## Worker returns folded

- U1 commit `16d52543dc` (picked as `934f7bbea2`): four of five brief commands green; one mismatch on the C4 test's corrected body, resolved by A's expectation correction above (test-side, not product). U1's `sourcedProperNouns` addition judged out of scope and dropped by A.
- U2 commit `b96420cf` (picked as `a0f8ef7ecf`): green, report complete.
- Worker worktrees removed; all worker commits landed on the lane.

## Proof results

Every done-criterion proof run on the committed head (`c8d14b1685`):

- C1/C2/C3 + contract regression: `akrogon run-check --name tests-all-r2 -- bun test --isolate ranking-label-contract.test.ts assemble-page.test.ts verify-network.test.ts direction-instructions.test.ts content-weaver-contract.test.ts review-page-contracts.test.ts build-providers.test.ts` → `check tests-all-r2: 0` (382 pass, 0 fail), log `implementation/check-tests-all-r2-1793800576976-2794500.log`. Same command green pre-refresh as `check tests-all: 0`.
- C4: the verify-network criterion-4 case inside that run (raw-criterion topn → review repair → repair brief carries `treatment menu breadth` → corrected sentinel draft assembles → `repairs: []`; `client-co-review` provider_review silent; dossier file untouched after seeding).
- C3 buildProviders clause: `build-providers.test.ts` inside the same run, unchanged code path.
- Configured checks: `akrogon verify` → green (covers `checks.cheap`).

## Commands kept

All run-check logs under `implementation/`: `check-tests-all-r2-1793800576976-2794500.log`, `check-tests-all-1793800544990-2792121.log`, plus worker-cited `check-ranking-label-contract-1793800329215`, `check-assemble-page-1793800330568`, `check-verify-network-1793800332592` (the mismatch red), `check-content-weaver-contract-1793800332911`, `check-review-page-contracts-1793800333113`, `check-derived-criterion-label-u2-1793799674122`.

## Known limitations

- A body printing both the derived label and the raw criterion passes the methodology check (design 2b's accepted residual).
- A stored label byte-equal to a headless criterion halts at load (nothing readable exists to print).

## Unverified criteria

None. All four done-criteria have passing observations on the committed head.
