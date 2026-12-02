# Implementation report: schema-host-placeholder-flags

Delegated run: plan wave 1 holds two independent units, so two workers ran in parallel under the subagents config; no serial-solo. Logs are relative to the leaf folder.

## Refresh

- Pass start: base `62a67b1670` (AKROGON_BASE), branch already on origin/main tip; no rebase needed. Mid-pass refresh: origin/main moved to `15ff5c808d`; rebase clean, no conflicts. Final base `15ff5c808d1f9a94c70761a7dccebdf3c403e31f`, final head `f5ce45ce5afa2e7d4897d28d3cedc4e00c19a1ef`.

## Changed files and reasons

- `5c462809ee` `test(schema-host-placeholder-flags): foreign-host and placeholder-value criterion tests, red on base` (committed at plan.synthesis as `d521784a06`, rebased)
  - `.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` — six foreign-host/placeholder-value cases plus the rule-file invariant replacing the sha256 pin.
  - `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` — the extract→ingest chain case over a hand-written core-tier bundle.
- `f5ce45ce5a` `feat(schema-host-placeholder-flags): foreign-host and placeholder-value checks in extract-schema-values` (U1, worker commit `b1afa38eef` cherry-picked, rebased)
  - `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml` — stale verbatim-copy header replaced; `foreign_host.site_types` (16 schema.org release-30.1 types); `placeholder_value` family as prose scalar.
  - `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts` — `hostKey` copying ingest's `manifest.site` normalization; one entity-tree walk collecting foreign-host occurrences (top-level `.identifier`, nested `properties.identifier`/`url` at site-owned types, `ListItem.item` in all three forms) and whole-value placeholder tokens in every scalar property; grouping and flag assembly in `applyFlags`; `Flag`/`RuleFile` type extensions.
- `353bc3e688` `docs(schema-host-placeholder-flags): schema-review triage row names foreign-host and placeholder-value` (U2, worker commit `a1402a2369` cherry-picked, rebased)
  - `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — the `schema-review` warning row's pattern cell only, one line.

## Wave and worker evidence

Wave 1, two workers in parallel, each in a detached worktree at `d521784a06`:

- U1 (`shp-u1`, worktree `schema-host-placeholder-flags-u1`): returned green. `check schema-values-tests: 0` (implementation/check-schema-values-tests-1796138585660-2048432.log, 23 pass), `check ingest-chain-extract: 0` (implementation/check-ingest-chain-extract — worker-cited in its report), schema-required 38/38. No test edits, only the two owned paths in its diff.
- U2 (`shp-u2`, worktree `schema-host-placeholder-flags-u2`): returned the one-cell row edit; diff verified as exactly one line before cherry-pick.
- Both worker worktrees removed after their picks landed. One sequencing error by A: the u1 worktree was removed in the same command block before its cherry-pick ran; the commit object persisted in the shared object store and the pick succeeded unmodified. No work lost; process note only.

## Commands run (A, on the lane)

| Command | Commit | Result | Evidence |
|---|---|---|---|
| `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` | `d9b08a2631` | 23 pass, 0 fail | `check schema-values-lane: 0` (implementation/check-schema-values-lane-1796138666296-2063083.log) |
| `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` | `d9b08a2631` | 13 pass, 0 fail | `check ingest-tests-lane: 0` (implementation/check-ingest-tests-lane-1796138675535-2063806.log) |
| `bun run test:schema-required` | `d9b08a2631` | 38 passed, 0 failed | `check schema-required-lane: 0` (implementation/check-schema-required-lane-1796138680020-2065132.log) |
| same three, rerun after rebase | `f5ce45ce5a` | all green, same counts | `check schema-values-rebased: 0`, `check ingest-tests-rebased: 0`, `check schema-required-rebased: 0` (implementation/check-*-rebased-*.log) |
| `akrogon verify` | `f5ce45ce5a` | green: setup exit 0, cheap exit 0 | `verify leaf f5ce45ce5afa2e7d4897d28d3cedc4e00c19a1ef: green` (implementation/check-setup-1796138712530-2071235.log, check-cheap-1796138739643-2071235.log) |

## Criterion → proof

1. Foreign-host flags per foreign host, own-host (with/without `www.`) ignored, one `schema-review` finding each: extract case `foreign-host flags site-owned positions per foreign host…` + chain case `extract then ingest emits one schema-review finding per foreign-host and placeholder-value flag` — green on `f5ce45ce5a` (ingest-tests-rebased log). Deliberate-break evidence from planning: `check-flip-v1-www-strip2`, `check-flip-v6-host-grouping` exit 1 each.
2. One `placeholder-value` flag per token, brackets inside other text none: the three placeholder cases + chain case — green. Flips: `check-flip-v4-anchor-regex`, `check-flip-v5-token-grouping` exit 1 each.
3. Non-http(s) and non-site-owned positions ignored: `foreign-host ignores non-http(s) values`, `foreign-host ignores positions outside the listed site-owned types` — green. Flips: `check-flip-v2-scheme-gate`, `check-flip-v3-positions-types` exit 1 each.
4. Rule families without a digest pin, existing behavior unchanged: the invariant case green; all 19 pre-existing schema-values cases pass unchanged; `test:schema-required` green both on base (`check-schema-required-base-1796137425486`, 38/38) and on the leaf head (`check-schema-required-rebased`, 38/38) — same result over the same fixture trees.
5. Triage row names both flags (model-choice form): no test by the brief's own instruction; the reviewing seat reads the row. The edited row in `353bc3e688`: ``a `self-rating`, `hours-conflict`, `incomplete-entity`, `ambiguous-main-entity`, `foreign-host`, or `placeholder-value` flag from `schema-values.json` | `warning` | `review-needed` `` — severity/fixability and guidance cell byte-identical.

## Known limitations / unverified

- The triage model's handling of the two new flags on a run is unproven per the brief; its re-record waits on needs row N8. Committed recordings (`sd-controlled/replay`) untouched.
- `foreign-host` compares exact host keys after `www.` removal, not eTLD+1 (locked design; standing dissent recorded in the fork).
- Host keys keep ports: `localhost:18765` compares port-exactly.
- The placeholder rule takes the no-trimming reading of "whole value" (a trailing space disqualifies), recorded in plan D5.

## Grants / blockers

None consumed, none encountered. No `Missing:` env inputs; no paid run; no live crawl.

## check.fix handoff notes

No open issues. All worker returns complete on first pass; no mismatches, no red criterion proofs after landing.
