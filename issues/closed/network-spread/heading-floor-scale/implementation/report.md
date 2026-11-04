# Implementation report: heading-floor-scale

## Summary

Serial-solo run (plan: every wave has ≤ 1 unit). The leaf's product is the network-scale proof itself: the deterministic `cross_site_heading_repeat` floor fires correctly on the #530 heading table at 10 affected sites — no defect was reproduced, so `verify-network.ts` received no product change (design: "if criteria 1-2 pass unchanged, the leaf's product is the network-scale proof and the stated historical limit").

Historical cause recorded: the dr-v-wellness-2026-q4 run records were never available to this leaf; whether the floor ran on that network stays unverified.

## Changed files

- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (commit `03f333f5f`): new `describe('heading floor at network scale')` with 4 tests (T1/T3/T4/T5); `headingSite` hoisted to file scope so both describes share it; `CARRIERS` built with plain `if (!(h in CARRIERS))` after `lint/suspicious/noAssignInExpressions` flagged the `??` form.
- No product-code changes. No docs affected (no behavior changed).

## Base / head

- Base (`AKROGON_BASE`): `77206757568c265027fca044f970fc0e40d700df`
- Head: `03f333f5fd79118bc02529d236e84e2f9cf0b0c6`
- Refresh: `git fetch` + base already current; no rebase needed.

## Proof results

| Criterion | Command | Commit | Result | Log |
|---|---|---|---|---|
| 1 — #530 table, 10 affected sites | `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "the #530 heading table"` | `03f333f5fd` | pass (real CLI; 24 items, `also on` verified per row) | `check-heading-scale-t1b-1793714163997-3698411.log` |
| 2 — peers count / only affected flagged (existing test) | `… -t "peers and exemptions hold"` | `a3b0f46091` | pass | `check-heading-scale-peers-1793713887612-3633548.log` |
| 2 — empty affected set stands down | `… -t "all-deployed cycle"` | `a3b0f46091` | pass | `check-heading-scale-t3-1793713885355-3633259.log` |
| 2 — affected carrier missing body → `page_unreadable` | `… -t "page_unreadable, which emit reports"` | `a3b0f46091` | pass (exit 1 `UNMAPPABLE_FINDING`, findings.json names the page) | `check-heading-scale-t4-1793713885379-3633262.log` |
| 2 — peer missing content: no headings, no repair | `… -t "peer with missing content"` | `a3b0f46091` | pass | `check-heading-scale-t5-1793713885381-3633264.log` |
| 3 — defect fix on red | — | — | discharged vacuously: all cases green on HEAD | — |

Mutation red proofs ran at plan-time (all reverted): M1 floor call removed → `check heading-scale-m1: 1`; M2 `affectedSites` ignores state → `m2: 1`; M3 silent drop → `m3: 1`; M4 peer read propagates → `m4: 1`. Logs in this folder.

Whole heading sweep on committed head: `check heading-scale-final: 0` — 9 tests pass (`check-heading-scale-final-1793713915776-3636054.log`).

## Checks

- `akrogon verify` on `03f333f5fd`: **green** (`verify leaf …: green`; logs `check-setup-…` / `check-cheap-…` in this folder).
- First verify attempt went red on `lint` (`noAssignInExpressions` in the new `CARRIERS` loop — the leaf's own code): rewritten to `if (!(h in CARRIERS))`, T1 re-verified green (`check-heading-scale-t1b`), commit amended.

## Wall times

- T1 real CLI run: ~0.7 s inside bun test (single test file, `-t` filter).
- `akrogon verify` (setup + cheap suite): ~2.5 min per pass.

## Limitations / unverified

- Paraphrase headings stay out of scope (sameness-contracts lock); the single-site "…in this section/topic" rows are planted as non-flagging controls.
- Proof covers the deterministic floor at real scale on a fixture network; the dr-v-wellness production artifacts were never obtained, so the historical cause is recorded as unverified, not explained.
- Criterion 2's "(B)" arms that had existing coverage were not re-written; new tests cover only the uncovered arms.
