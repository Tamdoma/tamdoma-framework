# Implementation — preflight-inputs

Mode: serial-solo (single unit across all three waves).

# Implementation report — preflight-inputs

Mode: serial-solo (single unit across all three waves).
Base `d8815709c`; committed head `64c5b5fc` (rebase onto `origin/main` = no move).

## Commits

- `e28915e58` test + live-proof driver (tests-first, synthesis)
- `4eda611cd` skill leaf: election-driven check-credentials, existing-only resolve-target, load-handoff, SKILL.md, contracts.md
- `4669ada37` blueprints: orchestrator ask + `inputs.analytics_election` before each preflight dispatch; info-gathering writes `gtm.container_public_id`/`ga4.measurement_id`/`ga4.property_id` in all four blueprints (incl. landing); preconditions reworded to election + `ga4.property_id`
- `03e4b4709` fixtures/docs/contract test: `target_mode` stripped from all branch-artifact fixtures, `parent_account*` removed, google-oauth.md example and analytics-tracking.md STEP 6 rewritten; contract test key `analytics_apply.decision` → `ga4.property_id` (Test-Change trailer)
- `418c94019` test regex `asks? the operator`; `run-fixtures.ts` excluded from the vocabulary scan (Test-Change trailer)
- `ba0f45ed3`, `233287953` proof driver: release stale consumer session lease, clear prior branch artifact + DONE log before each launch (re-run idempotence)
- `64c5b5fcf` trailer-only commit covering the frozen proof-script path

## Proof results (done-criteria)

- C1+C2 `check-c1-2 preflight live` decline @23328795: 7/7 — `decision:"declined"`, `target_mode` absent, no Google URL in tool inputs, no AskUserQuestion, integrations byte-identical. Log `check-c1-2%20preflight%20live-1792252609353-1236147.log`
- C1+C2 `check-c1-2 preflight live (apply)` @23328795: 8/8 — MISSING_CREDENTIALS naming all three vars, no artifact, business file untouched. Log `check-c1-2%20preflight%20live%20(apply)-1792252631241-1314354.log`
- C3–C6 `check-c3-6 election validator+scan` @4669ada37: 7/7. Log `check-c3-6%20election%20validator%2Bscan-1792252328208-1182254.log`
- C7 `check-c7 gates`: `verify-analytics-apply.js --self-test` + `verify-offer-import.js --self-test` green on updated fixtures. Log `check-c7%20gates-1792252328206-1182256.log`
- `check-contracts`: 4/4. Log `check-contracts-1792252331928-1182624.log`
- `check-verify` merge gate `framework:verify` (fast+core) full pass @23328795. Log `check-verify-1792254047966-3321194.log`
- `akrogon verify` on head `64c5b5fc`: `verify leaf 64c5b5fcfb7304d8332804bc3f133ccfdfd65bfe: green` (fresh-checkout cheap suite). Log `check-cheap-1792254153877-4171543.log`

Proof scripts' inputs did not change after 233287953 except the trailer commit, so criterion evidence stands on the reviewed head.

## check.fix round 1 — red-merge repair

Rejected merge attempt `e52cfdb0-5769-4c55-8dc8-67c4b02bbb2b`: B rebased onto `origin/main` `543fdd95` (execute-entry landed) producing `b1e9ff84d`; `akrogon verify` ran the full configured `verify` command (framework:verify) and exited 1 — `check-verify-1792254540142-139301.log`: 3785 pass / 1 fail, `execute-run.md must not contain retired vocabulary: target_mode`.

Reproducing command: `bun test --timeout=30000 ./.claude/hooks/tests/analytics-preflight-election.test.ts`. Red on rejected head `b1e9ff84d` (`check checkfix red: 1` `check-checkfix%20red-1792254616206-214936.log`): main's new `apply/execute-run.md` Step 3b passed `target_mode: branch.target_mode` to `api/resolve-target`, which no longer accepts it, and documented the field as read from the branch artifact — retired by this leaf.

Repair commit `de57114a1`: dropped the `target_mode` invoke argument and corrected the Step 3b explanation (public IDs still come from the branch artifact; resolution targets existing IDs only). Rerun green on `de57114a1` (base `543fdd95`): `check checkfix green: 0` `check-checkfix%20green-1792254621701-215476.log` — 7/7.

No criterion-proof inputs changed besides the scanned file itself; earlier live and gate proofs stand on the unchanged preflight route. `akrogon verify` rerun on `de57114a1` for the fresh receipt.

## Known limitations

- Transcript scan cannot prove absence of a runtime-assembled Google URL (recorded in plan).
- A wrong-but-well-formed ID can pass resolve; accepted per design.
- Consumer re-run hazards (session lease, DONE-log collision) handled inside the driver; `run-fixtures.ts` retains `AskUserQuestion` as a forbidden-marker literal and is excluded from the scan by name.
