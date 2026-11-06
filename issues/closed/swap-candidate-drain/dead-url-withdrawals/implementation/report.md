---
mode: subagents
waves: 1 (U1 code+schema | U2 tests landed at plan.synthesis | U3 docs)
base: 5f400c0e5fd073fc3c6d6df19f184eb585939779
head: ab78be53ad70004dbb9661ed01df378f51965191
---

# Implementation report — dead-url-withdrawals

## Commits

- `09e0c91898` (U2, landed in plan.synthesis): criterion tests — withdrawal record, eligibility subtraction, taint drain, unreplaned drain halts, `eligible_on_citing_pages` raw-count pin.
- `20307efd87` (U1, worker commit `9607a2ea68`): `withdrawn_dilutors` ledger field + schema, `appendWithdrawal`/`drainPendingIdeaUrls`, `loadSwapContext` subtraction (`boundUrls`/`withdrawn`/`withdrawnByKey`), `pendingIdeas`/`coveredCitingSlugs` withdrawn parameter, `recordSwapIdeas` in-place drain + `drained`/`unreplanned` receipt, predeploy withdrawal write + bound check + taint-gated early return + unreplaned halt + `withdrawn=` detail, `admitDilutorUrls` loops deleted, rebalance same minus the write.
- `ab78be53ad` (U3, worker commit `7e47f22f3a`): runbook paragraphs, check-dilutor-liveness swap step, README ledger line.

## Commands and results

- `check final-targeted: 0` — 54 pass / 0 fail across the three planned test files on `ab78be53ad`. `implementation/check-final-targeted-1793870783045-2122646.log`
- `check final-satellite: 0` — `bun run test:satellite-content` 675 pass / 0 fail on `ab78be53ad`. `implementation/check-final-satellite-1793870806331-2123700.log`
- `akrogon verify` — green on `ab78be53ad70004dbb9661ed01df378f51965191` (fresh checkout; `cheap` install passed clean this run).

Worker logs: `check u1-predeploy: 0` (17/17), `check u1-rebalance: 0` (23/23), `check u1-update-units: 0` (14/14); `u1-tsc` exits non-zero on pre-existing base errors only (verified identical at base by the worker).

## Worker return interpretations (test-pinned, recorded for review)

1. Taint gate fires only for ideas keeping ≥1 candidate after draining: the rebalance empty-drain test pins `predeploy(W)` to exit 0 with `[W]` still pending; the full drain lands on the next ledger write and halts unreplaned there.
2. `PREDEPLOY_URL_NOT_BOUND` halts only when `failed_url` is absent from the raw eligibility union AND cited on no never-deployed page — F1 cites a nowhere-eligible URL and expects exit 0.
3. `eligible_on_citing_pages` reports the pre-subtraction count (committed assertions kept base values); `withdrawn=` appended only when non-empty.
4. On a site whose idea drained to empty, same-run ideas append only when they replan that `replace_url`; other planned ideas for the site are withheld — pinned by the test expecting the drained idea to stay the site's only idea before the unreplaned halt.

## Known limitations

- Partial taint defers the drain by one write boundary for drained-to-empty ideas outside the caller's URL scope (item 1 above). The ledger stays consistent because drained-empty ideas never persist as drained — the next write performs the drain and halt atomically.
- `run-check` capture: all runs printed their `check <label>:` lines; no abandoned captures.

## Unverified criteria

None. Every design done-criterion maps to a green planned test (see plan.md done-criterion→observation table); `akrogon verify` ran the full `checks` set green on a fresh checkout.

---

## 2026-11-05 check.fix — F1 repair (slot A)

B's review: F2 (recorded withdrawal unbound after fit refresh) repaired by B in `6466145a3a` (repro test) + `eb56bc4fac` (fix); F1 handed to A — the partial-only taint gate let a fully drained `dilutor_refresh` survive a no-idea run still choosable (brief criterion 4, design 3a).

- Plan correction: dated `## Implementation notes` line appended to plan.md (D8's "taint exists" covers full drains).
- Test correction commit `538a5b65d`: the rebalance drained-to-empty case now expects `predeploy(W)` to persist `[]` and halt `PREDEPLOY_NO_CANDIDATES`, plus a seeded-ledger rebalance caller case proving `REBALANCE_NO_CANDIDATES` on a no-new-idea run. `Test-Change:` trailer cites review-B F1 evidence.
- Red before: `check fix-a-f1-red: 1` — corrected case failed with `predeploy(W)` exiting 0 leaving `[W]` pending. `implementation/check-fix-a-f1-red-1793871346024-2206247.log`
- Fix commit `482655ad9`: drops the survivor clause from both callers' taint gates (2 files, +8/−10).
- Green after: `check fix-a-f1-green: 0` — 41/41 in the two opener test files. `implementation/check-fix-a-f1-green-1793871375086-2209845.log`
- Whole suite: `check fix-a-satellite: 0` — 676/676. `implementation/check-fix-a-satellite-1793871401780-2210359.log`
- `akrogon verify` green on `482655ad9575fe6a20184003808b763d82abe605` (fresh checkout).

### Report corrections

- The earlier "known limitation" and worker interpretation 1 (partial-only taint) are superseded: full drains now reach the write in the same run; the interpretation that remains is that a fully drained idea halts `*_NO_CANDIDATES` naming `lost=` URLs unless a same-`replace_url` idea replans it in that write.
- Head: `482655ad9575fe6a20184003808b763d82abe605` (base `5f400c0e5f`).
