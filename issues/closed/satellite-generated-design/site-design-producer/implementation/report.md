# Report — site-design-producer (implement, slot A)

Base: `9a1a71726` (fetched + rebased at pass start; branch already current, refresh no-op — AKROGON_BASE unchanged).
Head: `1143706d8` (verification ran on `4a0425998`; the tip is the trailer-citation commit `1143706d8`, empty tree diff).

Delegated run (implement=subagents, W1 held 2 units): W1 = {U1 scripts/library/consumers, U2 subroutines+vendored tree}, W2 = {U3 fixture spine + design-facts extraction}. Sub-briefs: `implementation/brief-1.md`, `brief-2.md`, `brief-3.md`. Worker transcripts: u1 `…/2026-10-26T19-18-33-917Z_01a179a6-….jsonl`, u2 `…T19-18-33-957Z_01a179b3-….jsonl`, u3 `…T19-33-15-636Z_01a179b3-….jsonl` (paths under `~/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-site-design-producer-u{1,2,3}--/`).

## Commits

- `10c877d41` + `3e7b55add` — planned criterion tests + Test-Change citations (planning pass).
- `b0d2f8ed4` — U1: producer scripts, `SITE_PACKAGE_RULES`, allowance bound, consumer reads. Cherry-picked from `a7f0e54d` (u1).
- `1a45d72e1` — U2: vendored `frontend-design/` + `PROVENANCE.json`, three rewritten/updated subroutines. Cherry-picked from `a5b8816e` (u2).
- `4b12091f1` — A's two-line repair: photo-gate completion stamp moved to `site-design/binding-repair.json` (worker R1 finding; F4's end-to-end release needed it).
- `4a0425998` — U3: fixture design-plan stage, s2/r4 deletions, `design-facts.ts` extraction, READMEs. Cherry-picked from `181719869` (u3).

Plan refinements recorded in `plan.md` `## Implementation notes` (N1–N6): photo-gate stamp path, `spec.repair` triple, repo-relative `site_root`, dropped semantic-carrier/renderer-owned scans in favor of the rule-block agreement, key-shaped forbidden tokens, `repair` absent on creates.

## Proof results (all on head `4a0425998` unless noted)

| Criterion | Command | Log | Result |
|---|---|---|---|
| 1 vendored skill + provenance + instruction load | `bun test ./.claude/skills/design-satellite-homepage/test/vendored-skill.test.ts` | `check vendored-skill-test: 0 …-2626948.log` (u2 run, identical tree state) | green (4/4) |
| 2 directions refusals | `bun test …/homepage-directions.test.ts` | `check homepage-directions: 0` (u1 log, w1-tests confirms on lane) | green (11/11) |
| 3 instruction/validator agreement | `bun test …/design-instructions.test.ts` + `bun …/check-design-instructions.ts --check-subroutines` | `check w1-tests: 0 …-3006460.log` (77 tests green incl. design-instructions) + `check agreement: 0 …-3009221.log` | green |
| 4 one repair per cycle | `bun test …/design-prep.test.ts …/repair-regressions.test.ts …/verify-rendered-review.test.ts` | `check w1-tests: 0` (12+4+34 green) | green |
| 5 selection (new-unbuilt/operator/package only) | `bun test …/design-prep.test.ts …/replay-no-design.test.ts` | `check w1-tests: 0` | green |
| 6 fixture spine stage | `bun test …/homepage-chain-spine.test.ts …/phases-run-fixture-network.test.ts` | `check spine: 0` (u3) + `check lane-spine: 0 …-3087810.log` (lane rerun, 18 tests) | green |
| photo-gate F4 (producer surface) | `bun test …/photo-gate.test.ts` | `check photo-gate-f4r: 0 …-3018361.log` (F4 green after 4b12091f1); `check photo-gate-full: 1` has one unrelated base-red below | green (22/23) |

## Checks

- `akrogon verify` on committed head `4a0425998`: `verify cheap: 0 …-3088864.log` → `verify leaf 4a0425998: green`. The `cheap` suite (install + guard + `framework:verify:cheap`) covers typecheck; u3's own `check typecheck: 0` also green.

## Known-red / inconsistent

- `photo-gate.test.ts` "favicon pins > a recordless site pinned to 1.9.1…": `RENDERER_RUNTIME_UNTESTED` — `renderers/1.9.1/runtimes.json` lists Bun 1.4.3, host runs 1.4.4. Reproduces on base `9a1a71726` with no leaf involvement (`check photo-gate-base: 1 …-3015188.log` on base). Leaf diff touches only the stamp path in `photo-gate.ts` + the F4 fixture. Judgment: causal fit holds (env runtime floor, not the leaf's diff). `akrogon verify --known-red` → exit 0, receipt `833883fb-…` reused.
- `record-homepage-chain.test.ts` `palettePairFindings` ×2: reads `recordings/s3-site-1-design/`, deleted by `ac808bebb` (site-design-contract U4, ancestor of the merge-base — base-red before this leaf's planning). `check record-chain-lane: 1 …-3085211.log` on head; u3's log shows the same on its head. Judgment: causal fit holds (the sibling leaf removed the fixture its own scope owned; the surviving recorder tests read other stages). `verify --known-red` exit 0.

## Known limitations / unverified criteria

- No unverified criteria. The `--check-subroutines` agreement proved green only after both W1 picks landed (`check agreement: 0`), matching the wave note.
- `execChainVarietyReview` keeps skipping under the package model (its `homepage-design/manifest.json` preconditions can never be met) — by design per D11 until all-kind-design-review migrates review routing.
- `verify-rendered-review.ts` keeps reading `homepage-design` manifests for `repairs_used` — all-kind-design-review owns that migration; only the allowance arithmetic moved here.

No slow runs, no env gaps, no operator blockers.

## check.repair F3 — 2026-10-26, slot B

Base: `9a1a71726e53a89bb27b356143702338fcde0011`.
Rejected/reviewed head: `02f5edfeef9a4219798654894cd111aa32a2ef15`.
Repaired and verified head: `5a765f148bee9fc5c254e43645324c2fdbd9ccf7`.

F1 (individual package outputs) and F2 (shared validator rule facts) remain repaired. F3 was the only open finding at this pass's entry.

### Changes

- `b7614d398`: one reproduction added to `design-instructions.test.ts`, committed red before the fix. It extracts the published binding tokens, copies them into a committed sample package for generic, list and chrome contexts, and runs the real save CLI. Existing expectations are unchanged. The Test-Change trailer cites F3's real source.
- `5a765f148`: formats each text/HTML binding with its complete delimiters before joining the examples, then regenerates both routed rule blocks. No validator condition changed.

The earlier repair compared generated prose with identical copies but did not exercise the published tokens as template syntax. The shared formatter now closes every token independently. Search found one formatter, used for generic/list/chrome sets, plus its two routed copies; all affected output is corrected.

### Proof results

All paths below are relative to this leaf. Logs were read back with `akrogon log`. Commands ran on the final source tree, with no later code or test changes.

| Ref | Command | Kept result |
|---|---|---|
| P9 | `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` before fix, test committed as b7614d398 | `check repair3-red-confirm: 1 implementation/check-repair3-red-confirm-1793045932322-4154.log`, real CLI rejects published token for stray braces |
| P10 | Same command after fix | `check repair3-green: 0 implementation/check-repair3-green-1793045951944-15534.log`, 7 pass, including all three binding contexts |
| P11 | `bun test ./.claude/skills/design-satellite-homepage/test/vendored-skill.test.ts` | `check repair3-vendor: 0 implementation/check-repair3-vendor-1793046006929-42918.log`, 4 pass |
| P12 | `bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines` | `check repair3-agreement: 0 implementation/check-repair3-agreement-1793046006963-42920.log`, all three subroutines pass |
| P13 | `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts ./.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts ./.claude/skills/design-satellite-homepage/test/replay-no-design.test.ts ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` | `check repair3-prep-proofs: 0 implementation/check-repair3-prep-proofs-1793046018842-42928.log`, 52 pass |
| P14 | `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts ./.claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts` | `check repair3-spine: 0 implementation/check-repair3-spine-1793046007590-42944.log`, 9 pass |
| P15 | `bun test ./.claude/skills/_shared/libraries/site-design.test.ts ./.claude/skills/design-satellite-homepage/test/fetch-font.test.ts ./.claude/skills/design-satellite-homepage/test/package-log.test.ts` | `check repair3-package-validation: 0 implementation/check-repair3-package-validation-1793046010906-42942.log`, 21 pass |
| P16 | `akrogon verify` on committed head 5a765f148 | `verify cheap: 0 implementation/check-cheap-1793046076134-67283.log`; `verify leaf 5a765f148bee9fc5c254e43645324c2fdbd9ccf7: green` |

The planned proof commands for criteria 1, 3, 4, 5 and 6 were rerun, including the consumers of the changed shared library. The unmodified vendored-skill proof and agreement CLI were written by A. Criterion 2 retains its prior 11-case green proof because neither its checker, directions shape nor inputs changed. No proof command was filtered or weakened. The first P9 launch's exit line was not retained in the tool response, so P9 was repeated unchanged to retain its completed red status before committing.

Locked setup: `check repair3-setup: 0 implementation/check-repair3-setup-1793045819456-4137352.log`. Source search, before/after diff and whitespace check: `check repair3-diff: 0 implementation/check-repair3-diff-1793045999023-39147.log`. The reproduction removes its scratch directory in finally. No dependencies, live permissions or locked decisions changed. No paid model or external mutation ran.

All 93 targeted tests pass. No new unexplained red occurred. The known K1/K2 supplemental failures remain described in review-B.md and were not rerun because their causes did not change. No merge_checks command ran.

No unverified criterion, open Fix, reusable Nit, operator action or handoff remains. This pass requests merge.

## Merge recovery and F4 report repair — 2026-10-26

Current base: `92702840eeb64e09b7a9e495794c41f131d338ed`.
Recovered and reviewed head: `2b0267848469bfb36f844179a52787d5b369d87e`.
Prior merge-reviewed/rejected base: `92702840eeb64e09b7a9e495794c41f131d338ed`.
Prior merge-reviewed/rejected head: `6ab49f82f66af7f49b8e8c27806f83feb0d608de`.

The merge command rebased the previously reviewed 5a765f148 from base 9a1a71726 onto base 92702840, producing 66429889. B's recorded range-diff found all 13 patches unchanged. B then committed the required/optional manifest repair as 6ab49f82f. The current recovery adds only commit 2b0267848, one generated frontend-design inventory row in .claude/hooks/tests/context-loading-coverage.md. Git ancestry and reflog show a direct descendant without a further refresh or conflict resolution. No validator, test assertion, fixture or proof command changed during recovery.

### Rejected run and actual failure

Attempt: `70ce7d84-7cb8-4e0b-83f7-c279b57090a9`.
Rejected run: `9b286167-87ce-43cc-84c1-2f5ed5e333cc`.
Invocation: `akrogon verify --attempt 70ce7d84-7cb8-4e0b-83f7-c279b57090a9`.
Configured command: `bun run framework:verify`, exit 1 on rejected head 6ab49f82f, base 92702840.
Kept output: implementation/check-verify-1793047360858-493548.log.

M1's schema test and M2's earlier deploy test pass in this run. Its actual remaining failure, M3, is the child command `bun .claude/hooks/tests/scan-context-loading.ts --check`:

```text
FAIL [coverage-drift] .claude/hooks/tests/context-loading-coverage.md -> regenerate with bun .claude/hooks/tests/scan-context-loading.ts
Found 1 context-loading failures
```

The scanner discovers the vendored frontend-design SKILL.md. Its missing inventory row caused the drift. B's earlier attribution to the optional network_root deletion was incorrect.

### Exact recovery commands and results

Commands ran in /home/ivan/.akrogon/worktrees/framework/site-design-producer. Both heads use base 92702840eeb64e09b7a9e495794c41f131d338ed.

| Evidence | Command including arguments | Tested head | Result |
|---|---|---|---|
| A's red reproduction | `akrogon run-check --name merge-coverage-red -- bun .claude/hooks/tests/scan-context-loading.ts --check` | 6ab49f82f66af7f49b8e8c27806f83feb0d608de | exit 1, coverage-drift; implementation/check-merge-coverage-red-1793047721738-915350.log |
| A's M4 classification | `akrogon run-check --name merge-remote-image -- bun run test:remote-image` | 6ab49f82f66af7f49b8e8c27806f83feb0d608de | exit 0; implementation/check-merge-remote-image-1793047730244-919890.log |
| Regeneration | `bun .claude/hooks/tests/scan-context-loading.ts` | 6ab49f82f with the resulting one-row working-tree update | committed as 2b0267848; no scanner or expectation changed |
| A's green reproduction | `akrogon run-check --name merge-coverage-green -- bun .claude/hooks/tests/scan-context-loading.ts --check` | 2b0267848469bfb36f844179a52787d5b369d87e | exit 0, 99 skills classified; implementation/check-merge-coverage-green-1793047835274-961081.log |
| B's current-head scanner confirmation | `akrogon run-check --name recheck-coverage -- bun .claude/hooks/tests/scan-context-loading.ts --check` | 2b0267848469bfb36f844179a52787d5b369d87e | exit 0, 99 skills classified; implementation/check-recheck-coverage-1793047995057-1001665.log |
| B's current-head image confirmation | `akrogon run-check --name recheck-remote-image -- bun run test:remote-image` | 2b0267848469bfb36f844179a52787d5b369d87e | exit 0, negative control and real build pass; implementation/check-recheck-remote-image-1793047956066-981088.log |

A's terminal commands piped reporting through tail. The exits above are the actual run-check statuses from issues/timings.jsonl, not the pipeline status: runs 0702c305-b542-456e-bd89-cb7e69f228b9 = 1, a11a0fb9-7bf4-49e2-850b-dc9b9f258bae = 0, df3dce79-6e15-4b52-9344-d6e672b0f87c = 0. The retained A transcript supplies exact argv and timestamps. Git reflog binds the red commands at 20:48 UTC to 6ab49f82f and the green command at 20:50:35 UTC to 2b0267848, committed at 20:50:31 UTC. Provenance: `check repair4-historical-commands: 0 implementation/check-repair4-historical-commands-1793048146625-1162486.log`, `check repair4-timing-source: 0 implementation/check-repair4-timing-source-1793048126695-1156941.log`, `check repair4-reflog: 0 implementation/check-repair4-reflog-1793048139948-1161154.log`. Logs were read with akrogon log.

### M4 correction

M4 was B's mistaken interpretation of negative-control stderr. The original rejected merge run already logs "remote-image proxy control: attempted fetch rejected", "remote-image: all assertions passed", successful test:remote-image completion and successful rest-c completion. proxy-control.js intentionally injects a fetch and requires its child to fail before the normal image test runs. Its printed [FAIL] does not mean the enclosing command failed. Both A's rejected-head run and B's current-head run exit 0. M4 is withdrawn, with no product repair, known-red waiver or inconsistent-check claim. Source: implementation/check-recheck-proxy-control-1793047971874-983129.log.

### Verification and disposition

A's `akrogon verify` on committed head 2b0267848 passed setup and cheap, receipt ad8e300f-5d7b-41f0-81d0-e692ff639988, tree 9f8de281838b90ec7a6d7a27bc7cc0ad515ac9f9. Kept output: implementation/check-cheap-1793047855571-962084.log. The receipt is captured in implementation/check-recheck-evidence-index-1793047910945-976377.log.

This F4 repair changes only this authoritative report outside the worktree. It supplies the missing recovery provenance and corrects the stale open-failure claim. The code head remains 2b0267848. Earlier criterion proofs remain valid because their executable inputs, helpers, fixtures, config and lockfile are unchanged. F1/F2/F3 and M1 are closed, M3 is repaired and M4 is withdrawn. No open operator action or handoff remains. Full merge verification remains the next merge turn's responsibility.


F4 acceptance on the unchanged committed head: planned proof `bun test ./.claude/skills/design-satellite-homepage/test/vendored-skill.test.ts` passes all four tests (written by A), `check repair4-planned-proof: 0 implementation/check-repair4-planned-proof-1793048193762-1179530.log`, after locked setup `check repair4-setup: 0 implementation/check-repair4-setup-1793048193516-1179415.log`. `akrogon verify` returned exit 0 and reused receipt ad8e300f-5d7b-41f0-81d0-e692ff639988 for unchanged tree 9f8de281838b90ec7a6d7a27bc7cc0ad515ac9f9. No new code commit is needed for this external lifecycle artifact. F4 is closed.
