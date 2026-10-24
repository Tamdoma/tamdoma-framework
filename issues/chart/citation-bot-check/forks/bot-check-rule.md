# Bot-check rule

## Question

Q1. Which fetched-title tokens should the citation gate add: only the observed "checking your browser", or a wider set of known interstitial titles?

Q2. Where does the one bot-check rule live so the worker instructions and the build cannot drift: two copies plus an agreement test, or one code definition the worker reaches through the probe output or the build halt?

### Carries

- Map lock (A,B): add the observed token and keep title-substring semantics; one rule definition for code and worker doc; proof through the real build CLI with an observations fixture plus a false-positive boundary case; no outside calls (`issues/chart/satellite-audit-blockers/slots/map-merged.md` section C3).
- X2 (map): a change to model-facing instructions needs a recorded real consumer run only where a criterion is proven through the model stage.
- Standing design: writer and checker share one rule definition; a kept second copy says why and has an agreement test.
- Prior plan D4 comment at `build-pools.ts` `BOT_CHECK_TOKENS`: case-insensitive substring match reporting the constant token.

## Findings

Merged A/B notes: [slots/bot-check-rule-merged.md](../slots/bot-check-rule-merged.md); B notes [slots/bot-check-rule-B.md](../slots/bot-check-rule-B.md); B rebuttal: no disagreement.

- Research Q1: better-than-training · `.claude/skills/arch-discover-providers/scripts/build-pools.ts` `citationRejection` (read 2026-10-20, a77ee12d5) lowercases `probe.fetched_title` and uses `includes`; omits the observed phrase. Operator-tier intake #310: four 2xx candidates titled "Checking your browser - reCAPTCHA". Web search 2026-10-20 ("bot challenge interstitial page titles ...") found no published title list, only Fastly docs on challenge mechanics (https://www.fastly.com/documentation/guides/security/bot-management/client-challenges/serving-challenges-with-interstitial-pages). Changed: no wider list is evidenced, so only the observed token is offered as recommended (A,B).
- Research Q2: better-than-training · discovery `search-pools-citations.md` step 7 copies both token lists; `probe-source.ts` returns facts without classification; `assertCitationsAccepted` halts before any write naming URL and reason; finalize `build-pools-file.md` step 4 already documents drop-or-replace and rebuild (A,B).
- Proof: build tests (`test/build-pools.test.ts`, run by `test:provider-discovery`) spawn the real CLI through `runBuild`/`expectHalt`. No external operation, no model stage under proof.

## Round (autopilot, written by A)

### 1 · Which page titles should count as a bot check?
Today the build rejects titles containing "attention required", "just a moment" or "verify you are human". The reported pages were titled "Checking your browser - reCAPTCHA" and passed.
- **1a (recommended)** Add only "checking your browser". Fixes the seen case, adds no guesses. Cost: other unseen 2xx interstitial titles still pass.
- **1b** Add a wider vendor list. No evidence for which titles, more false rejects.
Pitfalls avoided: an over-broad token is caught by a done-criterion that keeps a "Browser compatibility guide | reCAPTCHA" citation.

### 2 · Where should the rule live?
- **2a (recommended)** Only in `build-pools.ts`; the worker doc stops listing tokens and relies on the build halt to name rejected citations. Removes the second copy.
- **2b** Keep both lists plus a test that they agree. Keeps duplication and upkeep.
- **2c** Probe prints a verdict from a shared function. New output contract for no gain.
Pitfalls avoided: the doc must name the halt and recovery explicitly, a done-criterion of the leaf.

Challenge check: B had no disagreement. A practitioner could say substring matching rejects an article containing the phrase; accepted as the cost of the locked title semantics.

## Taken


A's picks under autopilot, 2026-10-20: `1a 2a`.

- Q1 1a: add only `checking your browser` to `BOT_CHECK_TOKENS`, case-insensitive substring, existing precedence. Reason: the only evidenced 2xx interstitial; removing guesswork over adding a list. Rejected: 1b wider list (no evidence, false rejects); exact-title match (loses suffix). Binding avoidance: a boundary citation titled `Browser compatibility guide | reCAPTCHA` must still build. No consultant dissent.
- Q2 2a: token lists and predicate live only in `build-pools.ts`; discovery step 7 drops its copied lists and its own title classification, keeps transport-failure handling, and tells the worker to run the build and drop or replace citations named by `POOLS_SOURCE_REJECTED`, then rebuild. Reason: removes the drift-prone copy instead of guarding it. Rejected: 2b agreement test (keeps duplication), 2c probe verdict (new contract). Binding avoidance: step 7 names the halt and recovery explicitly. No consultant dissent.
