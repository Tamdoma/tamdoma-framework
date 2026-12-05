# Implementation report: flatten-variant-optional

Seat A, implement pass, 2026-12-02. Delegated run (config `implement: subagents`, wave 2 holds 2 units). No paid launches, no grants used, no credentials involved (`akrogon status` showed no `Missing:` lines). No live or model-facing stage exists in this leaf; every proof is a local deterministic run on the committed head.

## Base and head

- Opening base `AKROGON_BASE`: c87d6f386f. Refresh 1: rebased onto origin/main 21dea5891b2028e30947190091b64d052b462669 (prior head 168fa5aa0a → e2fa7b453a, replayed red-test commit, no conflicts).
- Closing refresh: rebased onto origin/main e757c9db5dbe6e5aac562433537029f949d71e31 (prior head 100180a610 → ad1cfa6383, no conflicts; main had moved during implementation).
- Final committed head: **ad1cfa63833730282940eec7ca0a193807eab26d**.

## Waves and worker returns

- Wave 1, U1 (worker, worktree flatten-variant-optional-u1, commit ce7f80483d cherry-picked as ca95f491e0): flattened `variants[].optional` in all 15 manifests. Moved verbatim: `deploy_at_planned` (dev-cf-pages-deploy/SKILL.md), `zone_id` (dev-cf-workers-deploy SKILL.md + resolve-deploy-target/emit-deploy-config/preflight), `old_origin`/`url_lists_root`/`approved_redirect_map_path` (test-audit-technical-seo/SKILL.md). Deleted duplicates with merges: `target_url` merged as planned (setup scope wording everywhere, redirect-inventory scope wording additionally in test-audit-technical-seo/SKILL.md), `business_schema_type` deleted with no wording change (top level already covers it). Removed variants left with no `required`: `scope: setup` in 9 test-audit files, `scope: setup` and `scope: redirect-inventory` in test-audit-technical-seo/SKILL.md. Worker evidence: parse check `clean`; `check u1-routeless-overlay: 0` (criterion-4 test green immediately after flatten); `check u1-skills-scan: 0` compliant=100 failures=0.
- Wave 2, U2 (worker, commit 784d452950 cherry-picked as 003839da0a): validator refusal in `validateManifestStructure` — one error per variant key other than `when`/`required`, naming skill, variant index and key — plus the plan-D4 deletions in the test file (JSON cast, `variants.optional` collection, union member, conflict arms, build-env clauses). `check u2-variant-key-tests: 0`, `check u2-typecheck: 0`. The worker's whole-file run was red with two failures it correctly returned as mismatches (below).
- Wave 2, U3 (worker, commit 8ba2d5c318 cherry-picked as a5c4cf9c5b): scan refusal in `checkSubroutineInputShape` — dropped the `variants[i].optional` section walk, one blocking `subroutine_input_shape` finding per stray variant key naming `variants[<index>]` and the key. `check u3-scan-tests: 0` (46 pass), `check u3-skills-scan: 0`, `check u3-typecheck: 0`.
- U2 and U3 ran in parallel in disjoint worktrees; no conflicting picks. All worker worktrees removed.

## Mismatch corrections by A (test-expectation corrections, first exception)

U2's whole-file run surfaced two expectations the flatten contradicts. Both judged real corrections, not worker errors:

1. `dev-cf-workers-deploy prep declares zone_id optional…` read `zone_id` through the prep variant's `optional` with its own JSON cast. After the flatten the key lives in top-level `inputs.optional`. Corrected to read top-level `optional` of the SKILL.md and the three subroutine manifests, dropping the variant-required negative assertions (variants can no longer hold `optional`, and the refusal tests now cover the surface). Cited source: brief item 1 (the flatten itself).
2. `manifest inputs reject type: object …` fixture carried `optional: [{key: 'hints', type: 'object'}]` inside a variant and expected `fixture-skill:hints` in the defect list. After D4 no code reads `variants[].optional` and the declaration surface no longer exists anywhere, so the case is a false expectation (unreachable). Deleted the fixture entry and expectation; required/optional/variant.required object rejection coverage survives in the same test. Cited source: brief item 1/plan D4.

Both in commit ad1cfa6383 with `Test-Change:` trailer. No other test was touched by A; the three red-proof test files from plan.synthesis are unchanged.

## Changed files and reasons

- `.claude/hooks/validation/validate-handoff-schema.ts` — D1 variant-key refusal (criterion 1).
- `.claude/hooks/scripts/scan-skill-shape.ts` — D2 scan refusal (criterion 2).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — D4 cast/branch removal + the two A corrections above.
- 15 manifests (3 SKILL.md, 12 subroutines) — D3 flatten (criteria 3, 4).
- No other file changed. `handoff-resolver.ts` untouched per plan D6: `allManifestEntries` already reads top-level `optional` and `applyRemainingOverlayInputs` already checks each key in that map; the flatten alone closes criterion 4.

## Proof results (all on final head ad1cfa6383 unless noted)

| Criterion | Command | Result |
|---|---|---|
| 1 | `bun test --isolate -t "variant holding" ./.claude/hooks/tests/validate-handoff-schema.test.ts` | green inside whole-file run (`check u2-variant-key-tests: 0` on 0ccd7bd8bc, replayed content identical at head; final whole-file green covers it) |
| 2 | `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts` | `check final-scan-tests: 0` — 46 pass 0 fail, includes flipped T50 and T-LIVE |
| 3 | `bun run skills:scan` | `check final-skills-scan: 0` — compliant=100 failures=0 |
| 3 grep | `grep -rn -E "^      optional:" <three SKILL.md>` | `check c3-skillmd-grep: 0` — grep exit 1 (no match), no variant-level `optional` in the three SKILL.md files |
| 3 YAML comparison | base-vs-head parse of the 15 files | `check c3-yaml-compare: 0` — 8 moved keys verified verbatim (key, type, description); all surviving variants' `when`/`required` unchanged; no top-level key dropped or retyped; target_url merge wording present |
| 4 | `bun test --isolate -t "route-less handoff refuses" ./.claude/hooks/tests/handoff-resolver.test.ts` | `check lane-u1-verify: 0` on the lane after U1 (2 pass); green again inside `check final-resolver: 0` at final head |
| 5 | three whole files | `check final-handoff-schema: 0` (322 pass), `check final-resolver: 0` (150 pass), `check final-scan-tests: 0` (46 pass) |
| hygiene | `bun run hooks:typecheck` | `check final-typecheck: 0` |
| checks | `akrogon verify` on ad1cfa6383 | **green** — `verify setup: 0`, `verify cheap: 0`, `verify leaf ad1cfa63833730282940eec7ca0a193807eab26d: green` |

Red-first evidence (recorded in plan.md at planning): c1 red `errors: []` (check-c1-variant-key-refusal-red), c2 red exit 0 (check-c2-scan-variant-opt-red), c4 red `MISSING` (check-c4-routeless-overlay-red). All three flipped green by the implementation, each by the mechanism its criterion names: C1/C2 only pass once the refusals exist (validator and scan), C4 passed at the flatten commit before any validator/scan change, proving the resolver mechanism.

Wall times (commands sized minutes): all criterion proof runs measured seconds-to-minutes in plan; observed whole-file runs 1.5-2.5 s (schema/scan), 2.5 s (resolver); worker wall times ~5 min (U1), ~7 min (U2/U3 in parallel). `akrogon verify` setup+cheap ~40 s. No command hit a minutes-scale budget.

## Commands run

All kept output cited above lives under this folder (`implementation/check-*.log`, readable with `akrogon log <path>`). The grep command was re-run verbatim as recorded in the proof table (lesson 2026-09-28 honored: plain literal grep, no alternation). The YAML comparison script compared `git show e2fa7b453a:<file>` (pre-flatten head) against `HEAD` for all 15 files; its full output (`moved keys verified: 8` … `YAML comparison clean`) is in the cited log.

## Known limitations and unverified criteria

- None. All five done-criteria proven green on the final head.
- Open limitation preserved per plan: `activeVariantInputs`/`activeManifestEntries` remain without production callers (untouched, per design); top-level `required_in_production_mode`/`embed_as` under-modeling (lesson 2026-09-13's surviving pattern) untouched as the design instructs.
- No doc edits needed: plan D9 verified no agent or human doc describes `variants[].optional` as a declaration surface; `input-manifest.md` already documents variants as `when`+`required` only.

## Refreshes

- Refresh 1 (opening): base c87d6f386f → origin/main 21dea5891b; head 168fa5aa0a → e2fa7b453a; no conflicts.
- Refresh 2 (closing): origin/main 21dea5891b → e757c9db5d; head 100180a610 → ad1cfa6383; no conflicts. All proofs rerun on the final head after this refresh.
