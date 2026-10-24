# Design: citation-bot-check

## Binding decisions, verbatim

### Shared opening map (A,B), 2026-10-19

Source: `issues/chart/satellite-audit-blockers/slots/map-merged.md` `## C3 citation-bot-check`. "Confirmed (A,B). Settled: add the observed token, keep title semantics (A,B); one rule definition for code and worker doc (A,B). Proof through the real build CLI with an observations fixture, plus a false-positive boundary case (B). No outside calls."

### bot-check-rule Q1 (A's pick under autopilot, 2026-10-20): 1a

Add only `checking your browser` to `BOT_CHECK_TOKENS`, case-insensitive substring, existing precedence. Reason: the only evidenced 2xx interstitial; removing guesswork over adding a list. Rejected: 1b wider list (no evidence, false rejects); exact-title match (loses suffix). Binding avoidance: a boundary citation titled `Browser compatibility guide | reCAPTCHA` must still build. No consultant dissent. Accepted limit: an article whose title contains the exact phrase is rejected. Record: `issues/chart/citation-bot-check/forks/bot-check-rule.md`.

### bot-check-rule Q2 (A's pick under autopilot, 2026-10-20): 2a

Token lists and predicate live only in `build-pools.ts`; discovery step 7 drops its copied lists and its own title classification, keeps transport-failure handling, and tells the worker to run the build and drop or replace citations named by `POOLS_SOURCE_REJECTED`, then rebuild. Reason: removes the drift-prone copy instead of guarding it. Rejected: 2b two copies plus agreement test (keeps duplication), 2c probe prints a shared verdict (new output contract). Binding avoidance: step 7 names the halt and recovery explicitly. No consultant dissent.

### Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf: criterion 1 is a bug fix, so its test fails before and passes after. The real boundary is the `build-pools.ts` CLI, which the existing `test/build-pools.test.ts` helpers (`runBuild`, `expectHalt`) already spawn; no new machinery. Expected reasons are written independently in the test, never read back from `BOT_CHECK_TOKENS`. Writer and checker share one rule: the worker doc no longer carries a copy, so no agreement test is needed. The doc change is model-facing, but no criterion claims model behavior, so no recorded model run or paid call applies. No outside calls, no secrets.

## Leaf architecture

Owned surfaces:
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`: `BOT_CHECK_TOKENS` gains `checking your browser`; `citationRejection` and `assertCitationsAccepted` keep their order and contracts.
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` Procedure step 7.
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` describe "probe-gated citation rejection".

Consumers of changed state: the `POOLS_SOURCE_REJECTED` halt detail format `url -> bot-check:<token>` documented in finalize `build-pools-file.md` step 4 is unchanged, so that doc needs no edit. `probe-source.ts` output is unchanged.

Exclusions: `probe-source.ts` (no verdict field, per Q2), other interstitial titles (Q1), body or URL matching. No `issues/` paths.
