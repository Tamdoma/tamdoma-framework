# Implementation report: leftover-pairs-reach-gate

## Refresh

- Fetched origin at implement start; leaf branch rebased onto `origin/main` `c87d6f386f` clean. Prior head `9c7379bc6b`, rebased head `04217cad5a` (test commit, content unchanged).
- Implement-end refresh: `accepted-complaints-survive-edits` landed during the wave; branch rebased again onto `origin/main` `4582ea625b`, clean, no conflicts. Final head `6f0d43ef23`. `AKROGON_BASE`: `main` throughout.

## Delegation

- implement: `subagents`; wave 1 holds three units → delegated, one wave, three workers in parallel, worktrees detached at `04217cad5a` (`leftover-pairs-reach-gate-u1/u2/u3`).
- lpr-u1: brief-1.md — verify gate (D1, D2, D7). lpr-u2: brief-2.md — design-prep lane (D3, D4, D5). lpr-u3: brief-3.md — STATUS variety entries (D6). brief-3 was written after the worker's question arrived; it waited and implemented from the brief.
- All three worker worktrees removed after cherry-pick. All commits cherry-picked onto the lane without conflicts (disjoint paths).

## Worker returns

### lpr-u1 (verify gate) — complete

Commit `72a04c6d73` → lane `9458cf68c7` (rebased). `verify-rendered-review.ts` + `rendered-review-verify.md`. `mergeVarietyFindings` returns the requests map directly with an optional 6th halts parameter; blocked map/closure/branches/envelope-loop/file-write/written-line deleted; `BlockedVarietyRow`/`BLOCKED_VARIETY_ROWS_SCHEMA`/`mergeBlockedVarietyRows` exports deleted; `DESIGN_REPAIR_REQUIRED` halt push for spent finding-driven sites; doc rewritten per D7. Worker evidence logs (all exit 0): `check-u1-unit-all-kind-1796212309379-936116.log` (35/35), `check-u1-fixture-no-holder-1796212373153-968776.log`, `check-u1-fix-design-halt-1796212562727-1133908.log`, `check-u1-fix-rescue-1796212629166-1183262.log`, `check-u1-fix-gate-log-1796212772574-1216906.log`, `check-u1-fix-photo-conv-1796213456949-1387375.log`, `check-u1-spine-stage4-1796213474815-1782057.log` — each fixture invocation ran the whole harness, 298 PASS / 0 FAIL.
Worker mismatch 1 (accepted, corrected by A — see below): `verify-rendered-review.test.ts` and `second-design-verdict.test.ts` still pinned the deleted `{requests, blocked}` surface. Verified the claims against the files before accepting.
Worker mismatch 2 (cosmetic): brief said all-kind holds 36 cases; it runs 35.

### lpr-u2 (design-prep lane) — complete

Commit `39ba7589ea` → lane `49594b1d8f` (rebased). `design-prep.ts` (blocked machinery deleted, ignore line, `gate_reasons` live reasons only), `record-homepage-chain.ts` + `run-satellite-live-replay.ts` (`blocked` dropped from `DesignPrep` interfaces and validation clauses), `runbook.md` row. Worker evidence: design-prep.test.ts 89/89 (`check design-prep-test: 0`), repair-regressions 4/4, hooks:typecheck clean, run-render-sites `-t 'text gate'` 2/2, text-gate.test.ts full file 14/14 incl. the ignore-line assertion. Logs in `implementation/check-design-prep-test-*`, `check-repair-regressions-*`, `check-hooks-typecheck-*`, `check-run-render-sites-textgate-*`, `check-text-gate-full-*`.
Worker mismatch (accepted, no test impact): the brief's two `-t` filters (`rebind`, `ignores the repair request`) name no test; verified substance — the ignore-line assertion lives in text-gate.test.ts `the gate-written request blocks a spent carrier…` (passes in the full-file run) and run-render-sites' changed leg is inside `text gate: body and late-source refusals…` (passes with `-t 'text gate'`).

### lpr-u3 (STATUS variety entries) — complete

Commit `0bdf207a43` → lane `6d87a65c95` (rebased). `gather-network-state.ts` only: `readVarietySurface` — absent file zero-effect, unparsable exactly one `variety_findings_unparsable` attention risk never a partial, each `same_design: true` row one `same_design_pair` attention risk (label: both sites + page_kind/state; summary: four aspect reasons) plus one four-reason warning per member site. Worker log: `check-u3-status-variety-1796212310961-898482.log` (exit 0, 69/69 PASS).

## A's test correction (planner-owned, first exception)

Worker u1 returned two files still red against correct product code — the planning sweep missed them. A corrected them in commit `6f0d43ef23` with `Test-Change:` trailers citing the brief lines:

- `verify-rendered-review.test.ts`: `out.requests`→`out` (requests-only map per criterion 1's merge contract); the spent-finding case rewritten to expect the `DESIGN_REPAIR_REQUIRED` halt entry (criterion 4) replacing the deleted blocked-row expectation. Green after correction, 30/30 (`check-merge-units` log).
- `second-design-verdict.test.ts`: deleted — its single expectation (`result.blocked` holds site-2) pins the deleted surface, contradicting locked design decision 1a. The scenario's kept behavior (no death for a pair with a fresh member) is covered by all-kind-review's rescue test and the rewritten spent-finding case.

## Commands run and results (rebased head `6f0d43ef23`, base `4582ea625b`)

| Command | Result | Log |
|---|---|---|
| `bun test ./.claude/hooks/tests/no-design-blocked-surface.test.ts` (criterion 5 scan) | 1 pass, exit 0 | check-c5-blocked-surface-1796213807061-1818797.log |
| `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (criterion 5 prep record) | 89 pass / 0 fail, exit 0, ~42s | check-c5-prep-record-1796213856058-1819677.log |
| `bun test --isolate ./.claude/hooks/tests/satellite-review-spine.test.ts -t 'stage 4'` (regression net) | 2 pass, exit 0 | check-spine-stage4-1796214567433-1835286.log |
| `bun test all-kind-review.test.ts && bun test verify-rendered-review.test.ts` (merge contract + corrected units) | 35 + 30 pass, 0 fail | check-merge-units-1796214578640-2304539.log |
| `bun test --isolate cast-satellite-status-report/test/run-fixtures.ts` (criterion 2) | 69/69 PASS incl. all four VARIETY cases, exit 0 | check-c2-status-variety-1796214585613-2304849.log |
| `bun test --isolate test-audit-satellite-network/test/run-fixtures.ts` (criteria 1+4 fixture harness — the -t filter matches nothing in a case-runner, so the whole suite ran) | 298 PASS / 0 FAIL incl. `a leftover pair with no holder passes verify and approval` and `a design finding on a spent site halts DESIGN_REPAIR_REQUIRED`, exit 0, ~56s wall | check-c1-leftover-pairs-1796214664782-2305591.log |
| `bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts` (D9 re-proof) | RENDERED_PAIRS PASS artifacts=report+sample+repairs.json | check-rendered-pairs-1796214674342-2343124.log |
| run-render-sites `-t 'text gate'` + text-gate.test.ts + repair-regressions | 2 + 14 + 4 pass, 0 fail | check-rebind-ignore-1796214689798-2343348.log |
| `akrogon verify` | `verify leaf 6f0d43ef23751ff855ada6f821c38c2b27365b7f: green` (setup exit 0, cheap exit 0) | check-setup-1796214710638-2347639.log, check-cheap-1796214733836-2347639.log |

## Done-criteria linkage

1. Criterion 1: `a leftover pair with no holder passes verify and approval` PASS in check-c1-leftover-pairs log — verify passes, empty `repairs`, no blocked file in `00-network`, real `assertReviewedBuilds` passes. Was red at planning with all five assertions failing (`SATELLITE_APPROVAL_REPAIRS_PENDING` reproducer); green now.
2. Criterion 2: `VARIETY_PAIRS_LISTED` / `VARIETY_NO_SAME_DESIGN_NO_ENTRY` / `VARIETY_ABSENT_FILE` / `VARIETY_UNPARSABLE` all PASS in check-c2-status-variety log. Were red at planning; green now.
3. Criterion 3 (kept behavior): rescue case `verify routes a repeated verdict to the fresh member of the pair` PASS + `gate log stamp counts design repairs` PASS + all-kind-review holder-routing units 35/35.
4. Criterion 4: `a design finding on a spent site halts DESIGN_REPAIR_REQUIRED` PASS (both the alone and the combined pass) + the corrected unit test in verify-rendered-review.test.ts.
5. Criterion 5: scan test green; T3c (`no blocked surface…`) green inside the 89/89 design-prep run; dev-render-satellite ignore-line legs green.

## Load-timeout incident (resolved)

Mid-pass, while two workers' suites ran concurrently (load average 54–64), six heavy non-leaf cases in design-prep.test.ts timed out at bun's 5s ceiling on the lane even in isolation. They carry no leaf assertion. Rerun on the idle machine (load ~3): the full file passes 89/89 in 42s (check-c5-prep-record log). Load artifact, not a product or test defect. No test edits beyond the planner correction above.

## Changed files (product + docs)

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — requests-only merge, blocked machinery deleted, `DESIGN_REPAIR_REQUIRED` halt collection.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — D7 doc rewrite.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — blocked record deleted, ignore line, live-reasons-only `gate_reasons`.
- `.claude/workflow/scripts/record-homepage-chain.ts`, `.claude/workflow/scripts/run-satellite-live-replay.ts` — `blocked` dropped from `DesignPrep` interfaces/validations.
- `.claude/workspaces/seo/satellite-network/runbook.md` — design row rephrased.
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` — variety findings surface (D6).
- Test files: planner corrections in `verify-rendered-review.test.ts`; `second-design-verdict.test.ts` deleted (both cited in commit `6f0d43ef23`).

## Known limitations and unverified criteria

- Known limitation (from plan): verify halts `VARIETY_FINDINGS_MISSING`/`VARIETY_FINDINGS_INVALID` before STATUS on 2+-site networks, so the absent/unparsable STATUS states are exercised through the per-network runner only — as the brief requires.
- The dev-render-satellite rebind leg's substance is proven through `-t 'text gate'` and the text-gate full file (the brief's literal `-t rebind` filter matches no test name — mismatch recorded and verified).
- No unverified criteria. No live or paid runs (standing design). Wall times: fixture harness ~56s, design-prep suite ~42s, worker wave ~50 minutes total including test runs.
