# Territory Map: outcome-dir-output (slot C)

## Root Cause & Systems Diagnosis

Three defects form one deadlock: a failure blocks close while the same record locks both recovery routes.

1. **Uncaught `EISDIR` aborts outcome recording.** `unit-outcomes.ts:224-231` (`fileBytes`) maps only `ENOENT` to `null` and rethrows `EISDIR`. When `evaluateUnits` passes log `units[].outputs` into `domainCheck` (`:583` → `artifactRevisionFor` `:371`) and `:589`, a font directory throws inside `withOutcomeLock` (`:690-695`) before `recordOutcomes` runs. No entry lands in `unit-outcomes.json` (and multi-unit batches drop sibling units too).
2. **Why completion read `passed` despite the eval error.** `skill-completion.ts:283-289` catches `evaluateAttempt` and calls `recordDispatchSkillFailure(dispatch, 'unit-outcomes eval error: ...', true)`, writing `dispatch.failure_evidence`, an `execution` hard-break, and a triage problem (`hook-state-tracking.ts:1026-1042`). **It never feeds that error into `failureEvidence` (`:382-386`) or `verdict` (`:424-448`).** At `:396`, `recordDispatchSkillFailure(dispatch, null, ...)` is a no-op (`:599`), keeping the failure. `deliverable-verification.ts:259-270` accepts any existing path when `obligation.directory` is false (no trailing `/`), so `evaluateSkillCompletion` passes, `verdict` is `{ outcome: 'passed' }` (`:448`), and `finalizeDispatchRecord` (`:474,834-858`) stamps `completion_outcome = 'passed'` (`hook-state-tracking.ts:960`). Contrast `supersedeReviewedPages` (`:449-454,486-506`), which blocks the pass on store errors.
3. **Why `recheck-completion` reads "passed" while `advance-phase` reads failed.** Split truth on one `SkillDispatch` record (signpost 1a):
   - `recheck-completion.ts:699-700` (`eligibility`) and `:183` check `completion_outcome === 'passed'` → refuses `completion already passed`. `pretool-skill.ts:406` (`log-collision`) exempts DONE logs only when `completion_outcome === 'blocked'` → blocks re-dispatch too.
   - `advance-phase.ts:731` (`checkManifestRule`) scans `completed_at === undefined || failure_evidence !== undefined`: refuses missing coverage (`:728`), then `failed record ... is not superseded` (`:761`) even after hand-running `evaluateAttempt`, because `failure_evidence` and the live `execution` hard-break fail `attemptEvidenceClear` (`residue-triage.ts:743-749`) and `dispatchBreakBlocking` (`advance-phase.ts:601-606,621-622`).
4. **Producer constraint.** `site-design.md:101` and `site-design-repair.md:48` ask the model to hand-copy ~20 files from `manifest.json` into `units[].outputs`, duplicating `site-design.ts:387` (`declaredFiles`). `log-facts.ts:146,501` permits any string in `outputs`, and `design-prep.ts:133` writes logs to `design-logs/`, which `validate-log-route.ts:41-42` (`/logs/<skill>/`) never matches.

## Material Forks

**F1. How `skill-completion.ts` handles `evaluateAttempt` errors**
- *1a (Pick)*: Feed `evaluateAttempt` errors into `failureEvidence` and `verdict` as `blocked` (`completion_outcome = 'blocked'`, `hardBreak = false`; leftover at `:398` clears via `clearLogLeftovers` `:663` on clean replay). *Reason*: one truth per dispatch, `recheck-completion.ts` untouched, unlocks `log-collision` retry and same-attempt replay. *Risk*: confirm nothing requires an `execution` hard-break for eval throws.
- *1b*: Block with `hardBreak = true` (like `supersedeReviewedPages:503`). *Breaks later*: unlocks re-dispatch, but **breaks same-attempt `recheck-completion` permanently** — `attemptEvidenceClear` (`residue-triage.ts:743-749`) and `hardBreakReplaced` (`:854`) never clear a same-`opened_at` hard-break.
- *1c*: Keep non-blocking and teach `recheck-completion` to inspect `failure_evidence`. *Breaks later*: keeps split truth, `log-collision` block, and false `passed` notices.

**F2. Where directory entries in `units[].outputs` are rejected**
- *2a (Pick)*: Reject existing directories in `units[].outputs` in shared `log-facts.ts` (`UnresolvedLogFacts`, stated in `renderLogFactsContract:501`); keep `fileBytes` strict (`ENOENT → null`, else throw). *Reason*: signpost 3a (one contract across `writeLogFacts`, completion, `validate-log-route`); `skill-completion.ts:347-352` already maps `UnresolvedLogFacts` to `LOG_FACTS_UNRESOLVED` (`blocked`, `hardBreak = false`, replayable). *Risk*: verify no batch skill legitimately lists directories in `units[].outputs`.
- *2b*: `unit-outcomes.ts` catches `EISDIR` and records `unresolved`. *Breaks later*: `skill-completion.ts:285` discards `evaluateAttempt`'s return value, so a DONE log with `unresolved` outcomes **still stamps `passed`** unless completion blocks on `unresolved` (breaking partial-batch skills).
- *2c*: Ignore or expand directories in `unit-outcomes.ts`. *Breaks later*: reverses #413, hides producer bugs (signpost 4a), and hashes sidecars like `.fontsource.json` (`fetch-font.ts:53`).

**F3. Producer fix for `design-satellite-homepage` (signpost 4a)**
- *3a (Pick)*: Remove model transcription of `declaredFiles(pkg)`: either (i) list only `manifest.json` in `outputs` (re-deciding K16; `site-design.ts:1193` `sitePackageHash` hashes every declared file for build/review) or (ii) have `check-site-design.ts` print `declaredFiles` or write the log via `writeLogFacts`. *Reason*: removes duplicated file-list stock. *Risk*: (i) drops mid-phase `unit-outcomes` hashing of non-manifest edits; (ii) keeps it without hand-copying.
- *3b*: Strengthen `site-design-repair.md:48` prose. *Breaks later*: prose already bans directory outputs and failed.

## Practitioner Questions

1. Does any batch skill legitimately list directories in `units[].outputs` (vs `inventory` or `deliverable_dir`)?
2. After blocking with `hardBreak = false`, does `recheck-completion` on an edited log let `advance-phase` close cleanly?
3. Does anything beyond `revisionsMatch` read per-file keys from `unit-outcomes.json` `artifact_revision` for design units?
4. Should `deliverable-verification.ts:265` reject directories when `obligation.directory` is false?

## Lifetime Pitfalls & Removals

- **Unrepayable hard-break**: `hardBreak = true` stops `recheck-completion` from clearing `advance-phase` (`residue-triage.ts:747,854`). *Remove*: F1a + F2a.
- **Silent `unresolved` trap**: returning `unresolved` without blocking completion recreates `passed` + `log-collision`. *Remove*: F1a + F2a.
- **Wrong-layer hook**: a `validate-log-route.ts` rule violates signpost 4a and misses `design-logs/` (`:41-42`). *Remove*: fix in `log-facts.ts` + producer.
- **Open-leaf overlap**: `issues/open/walk-stop-truth/step-halts/halt-record` edits `log-facts.ts`, `skill-completion.ts`, `recheck-completion.ts`; `issues/open/lost-stop-hook/close-lost-stop` edits `recheck-completion.ts` and relies on `unit-outcomes.ts` `combineDisposition`/`artifactRevisionFor` (`design.md:39`). *Remove*: leave `recheck-completion.ts` untouched; coordinate merge order with `halt-record`.

## Earlier Decisions & Lessons Touched

- `issues/chart/satellite-generated-design/forks/package-contract.md` (K16) & `issues/closed/satellite-generated-design/site-design-contract/design.md` (#413): strict `fileBytes` (`unit-outcomes-declared.test.ts:86-90`) + every package file in `outputs`. **New evidence (#875)**: strict `fileBytes` without a blocking caller deadlocks worse than #413, and manual per-file listing regenerates directory entries. Keep `fileBytes` strict; revisit K16's manual listing (F3a).
- `learnings/LESSONS.md:240` (`history/2026-10-29-veto-recovery-illegal-after-advance.md`): blocking verdict with illegal recovery; confirmed.
- `learnings/LESSONS.md:28-29` (`history/2026-10-18-outcome-store-attempt-idempotent.md`): DONE `log-collision`; `unit-outcomes.ts:659` now keys on `log_fingerprint`, so edited-log replay records a new attempt.
- `learnings/LESSONS.md:101` (`history/2026-09-23-cli-dir-arg-existssync-passes-file.md`): `existsSync` blurs files/dirs (`deliverable-verification.ts:262-267`).

## Smallest Free Observations

1. Grep `.claude/` skills/fixtures for directory paths in `units[].outputs` (confirms F2a breaks zero valid skills).
2. Run `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/unit-outcomes-declared.test.ts` and grep `unit-outcomes eval error` in `*.test.ts` (confirms no test pins `passed` on an eval throw).
3. Probe `LOG_FACTS_UNRESOLVED` → edited log → `recheck-completion` → `advance-phase` (`residue-triage.ts:733-758`) to prove `hardBreak = false` + `clearLogLeftovers` clears `advance-phase:731`.
4. Grep `artifact_revision` readers to see if anything beyond `revisionsMatch` reads per-file design keys (decides F3a(i) vs (ii)).
