# Intake: full-suite-load-flakes

## Scope

Destination: framework (registered). Item 3 of the operator decisions relayed by the watch session: tests that fail `framework:verify` merge runs under full-suite load and pass on retry with no code change. Scope is settled by fresh A's map.

## Provenance

- Operator: decisions relayed from the watch session w-framework (t1xw) and pasted into the door t1xr, 2026-11-19 (item 3 is this chart; items 1 and 2 amended review-copy-cost)

## Source: operator 2026-11-19 (watch-session relay pasted into the door t1xr)

<hc from="t1xw">Operator decisions (relayed from the watch session), please act on each:

1. review-cost-groundwork/reviewed-pages-stay-complete (failed blocked@check.fix, F1): operator picks option (3) from implementation/report.md: accept the in-window race. Narrow criterion 2 to edits made before the review records or after it completes; F1 becomes a documented limitation. Amend forks/writer-outcomes.md and the leaf, then tell me when it can resume with `akrogon phase reviewed-pages-stay-complete check.fix`.

2. review-cost-groundwork/undeclared-agent-refusal (failed blocked@plan.synthesis): operator approves the planner's proposal: the filter keeps background dispatches (a background fork is unbound under claude -p), and the chart restates criterion 2 to match. Amend the chart/leaf, then tell me when it can resume with `akrogon phase undeclared-agent-refusal plan.synthesis`.

3. New fix leaf, operator approved: flaky full-suite tests are failing framework:verify merge runs and then passing on retry with no code change (each flake costs ~12 min of serial merge time). Evidence from issues/verify-runs.jsonl, scope=merge, today:
 - ingest-spider-findings CLI > criterion 1 (test-audit-technical-seo) failed in 2 merge runs (resolver-keeps-output-path, one-mockup-layout), passed in isolation and on retry.
 - git-commit delivery tests: "forced git failure (.git removed)", "index.lock: bounded retries", "duplicate delivery: same commitKey commits once", "disabled config", "literal pathspecs" all failed once on underscore-deliverable-names, passed on retry with the same sha.
 - startLocalEmDash resolves after listen (test:emdash-kit): astro dev exited 1 before listen.
 - 5000 ms timeouts: site-design chain stages > broken fixture package (test:satellite-network), route-buckets legacy fixture hook timeout (test:emdash-routes), design-phase close survives pruned handoffs (test:homepage-design, failed on main 7556d9d9b itself), each split check is accepted only by its own empty-envelope run (hooks:selftest).
 Machine load during runs: load avg 19-25 on 32 cores with up to 8 agents active.
Please chart a leaf (or leaves) that makes these tests deterministic under full-suite load and hand it off.</hc>

## Agent findings

Old A at chart creation, 2026-11-19: earlier flake charts verify-flakes (handed off 2026-11-17), verify-load-flakes (2026-11-18) and unnamed-verify-reds (2026-11-11, C4 emdash-kit teardown) were handed off on other tests; fresh A checks whether any named test here was in their scope. `akrogon flaky` lists `site-design chain stages > a broken fixture package halts the chain at chain-per-site-design-check` (1, 2026-11-11) and `(unnamed) test:emdash-kit` (2, 2026-11-03).

Fresh A's map, 2026-11-19 (slots/map-A.md, map-B.md, map-C.md, map-merged.md): four mechanisms behind the named reds plus one owned elsewhere. step-commit: ENOTEMPTY restoring `.git` because a detached git maintenance child recreates it (archived log underscore-deliverable-names). ingest-spider, site-design-chain, design-prep: bun's 5000 ms default. route-buckets: 5 s `afterEach` hook deadline. startLocalEmDash: Astro 7.3.3's fixed 30 s background cap. foundation-split: coarse-clock mtime, owned by open leaf phase-stamp-fixtures. Earlier chart verify-flake-repairs/kit-fixture-dispose touched local-dev.test.ts teardown only; no earlier leaf covered these causes.
