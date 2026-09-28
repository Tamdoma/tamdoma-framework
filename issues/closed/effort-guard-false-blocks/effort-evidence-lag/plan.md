# Plan: effort-evidence-lag

Direct synthesis (`debate: no`) from `brief.md` plus the locked `design.md`, verified against the live checkout. No brief/design conflict found. No credentials named by the design; no env check required. No dependencies.

## Decisions

- **D1 — The pre-dispatch guard drops the running version end to end.** `EvaluateInput` loses `runningVersion`; `GuardReason` loses `host-version-below-floor` and `host-version-unknown`; `evaluateDispatch` loses the checks at `effort-guard.ts:129-137`; the header comment at `:6` stops naming `transcript-host.ts`. `buildGuardContext` drops the `transcriptPath` requirement and field (guard runs on `sessionId` + `toolUseId`; unattributable calls still skip it) and its stale comment is rewritten. `runAdmission` drops the `findRunningVersion` call at `pretool-skill.ts:240` and the `runningVersion` argument. `GUARD_FIX_LINES` drops the two removed entries; the type stays `Record<GuardReason, string>`.
- **D2 — `transcript-host.ts` and `transcript-host.test.ts` are deleted with no substitute version source.** No env-var fallback, no latest-versioned-entry fallback. The post-run evidence reason `host-version-below-floor` (`effort-evidence.ts:206-208`), `HOST_VERSION_FLOOR`, and `classifyEvidence` stay unchanged.
- **D3 — The inline close reads once and leaves open intervals pending.** `reconcileOneInline` calls `findInlineInterval` once and returns with the entry pending when `interval.end` is null. `INLINE_RECONCILE_WAIT_MS`, `INLINE_RECONCILE_POLL_MS`, and the now-unused `sleepSync` in `pretool-skill.ts` are deleted. The pruned-dispatch branch (`:149-156`) calls `setEffortFailure` only when `record.status === 'mismatch'`; an unverified record there persists evidence only, with no failure write and no pending re-open.
- **D4 — Only `mismatch` writes `effort_failures`; `unverified` holds only its own dispatch.** `recordEffortEvidence` narrows `mismatch || unverified` to `mismatch` only. The deferred progression at `skill-completion.ts:144-146` stays as the hold for an unverified fork with a log; the killed/no-log early return (`:113-121`) stays evidence-only. The `verification-gate-failure` rule filters `listEffortFailures()` to `status === 'mismatch'` before matching and before building the message, so legacy `unverified` entries stop blocking with no migration. The `EffortFailure` type keeps the `'unverified'` variant for that legacy state.
- **D5 — A verified completion retires older deferred progressions for the same skill, phase, and handoff path.** New helper `takeDeferredProgressionsForRerun(skill, phase, handoffPath, exceptDispatchId)` in `hook-state-tracking.ts` next to `takeDeferredProgression`, exported through `hook-state.ts`: case-insensitive skill match, phase resolved per deferred entry via `parseHandoffFile(handoff_path)?.phase ?? 'direct-mode'`, handoff-path equality via `normalizeRepoRelative`, current dispatch excluded. Called in `skill-completion.ts` next to `clearMatchingEffortFailures` on `verified` only. `no-model-request` behavior is unchanged (neither writes nor clears).
- **D6 — The reconcile CLI targets only open obligations and is a no-op on still-incomplete targets.** Target set is `pending_inline_completions` keys plus `deferred_progressions` keys; latest-`unverified` records without an open entry are not touched. `writeFailure` returns unless `record.status === 'mismatch'`. A still-unverified target appends no evidence, writes no failure, keeps its pending/deferred entry, and reports `still-unverified`, so a second run is a no-op. Verified/`no-model-request` targets append once, clear the failure, and apply the deferred progression or pending inline completion exactly once; `mismatch` targets append plus write the failure. Unclassifiable targets (empty expected pin) stay skipped.
- **D7 — Preflight reports the installed version only.** Drop the `findRunningVersion` import, the running-version read, the `running_version` field, and the `--transcript`, `--session-id`, `--tool-use-id` arguments; rewrite the header. Output shape is exactly `env_override`, `caps`, `available_models`, `unreadable_sources`, `installed_version`, `floor`. New `effort-preflight.test.ts` spawns the script, expects exit 0, and asserts that shape with `floor === HOST_VERSION_FLOOR` and no `running_version` key.
- **D8 — The two baseline slot cases drop their transcript fixtures.** `allowed_slot_dispatch_writes_record` and `blocked_occupied_slot` in `pretool-skill-baseline.json` lose the `transcript_path` input and the `repo_files` transcript entries, proving slot behavior is transcript-independent. No other baseline case changes.
- **D9 — Checksums regenerate last; the live runner reconciles the scratch root before receipts.** `bun .claude/hooks/scripts/generate-checksums.ts` runs after every other hook-tree write. `run-effort-guard-live.ts` spawns the scratch copy of `effort-evidence-reconcile.ts` with `cwd` set to the scratch root after the four runs and before writing receipts (exit logged, not fatal; the checker stays authoritative). `check-effort-guard-live.ts` is unchanged.

## Read-first

- `.claude/hooks/infrastructure/effort-guard.ts` — `GuardReason` (`:13-20`), `EvaluateInput` (`:34-41`), guard checks (`:129-137`), `classifyEvidence` (`:152-168`, unchanged).
- `.claude/hooks/pretool/pretool-skill.ts` — `GUARD_FIX_LINES` (`:72-80`), `reconcileOneInline` (`:98-164`), `buildGuardContext` (`:179-204`), guard call (`:238-265`).
- `.claude/hooks/posttool/skill-completion.ts` — killed branch (`:113-121`), deferral (`:144-146`), failure clear (`:170-176`), `recordEffortEvidence` (`:237-272`).
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` — failure match (`:49-90`).
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` — `writeFailure` (`:133-142`), pending entry (`:154-200`), `main` targets (`:202-245`).
- `.claude/hooks/scripts/effort-preflight.ts` — full file (70 lines).
- `.claude/hooks/infrastructure/effort-evidence.ts` — `mismatchReason` (`:199-212`, unchanged), `waitForForkComplete` (`:392-409`, unchanged).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — pending/failure/deferred helpers (`:463-521`).
- `.claude/hooks/tests/effort-failures.test.ts`, `posttool-skill.test.ts` (`:379-596` reconcile coverage), `pretool-skill.test.ts` (`:371-460` guard harness, `:736-830` guard cases), `subagent-stop-completion.test.ts` (`:1151-1210` unverified cases), `effort-evidence.test.ts` (`:218-290` mismatch cases).
- `.claude/hooks/AREA.md` — selftest/parity commands and the `./` test-path rule.
- `learnings/LESSONS.md` — `bun test` needs `./` prefix; checksums regenerate after the last hook-tree write; no `as unknown` fixture casts.

## Interfaces

```ts
// effort-guard.ts
type GuardReason =
  | 'effort-override-mismatch' | 'effort-cap-below-pin' | 'model-not-available'
  | 'slot-worker-pin-mismatch' | 'effort-pin-missing';
interface EvaluateInput {
  pin: EffortPin | null; slotPin?: EffortPin | null;
  envOverride: string | null; caps: EffortCap[];
  availableModels: AvailableModels; // runningVersion deleted
}
// pretool-skill.ts
interface GuardContext {
  sessionId: string; toolUseId: string; // transcriptPath deleted
  workerName: string | null; expectedPin: EffortPin | null; slotPin: EffortPin | null;
}
// hook-state-tracking.ts (new, re-exported via hook-state.ts)
takeDeferredProgressionsForRerun(skill: string, phase: string, handoffPath: string | null, exceptDispatchId: string): number
// effort-preflight.ts output (exact keys)
{ env_override, caps, available_models, unreadable_sources, installed_version, floor }
// reconcile summary tokens unchanged: verified | no-model-request | mismatch | still-unverified | skipped-*
```

## Checklist (ordered)

1. `infrastructure/effort-guard.ts` — per D1: drop the two reasons, the `runningVersion` field, the `:129-137` checks, and the `transcript-host.ts` header mention. → criteria 1, 3
2. Delete `infrastructure/transcript-host.ts` and `tests/transcript-host.test.ts`. → criterion 2
3. `pretool/pretool-skill.ts` — per D1/D3: drop the import, the two `GUARD_FIX_LINES` entries, the `findRunningVersion` call; drop `transcriptPath` from `GuardContext`; single-read `reconcileOneInline` with pending left in place; delete the wait constants and unused `sleepSync`; mismatch-only `setEffortFailure`. → criteria 1, 5, 6
4. `posttool/skill-completion.ts` + `infrastructure/hook-state-tracking.ts` (+ `hook-state.ts` re-export) — per D4/D5: mismatch-only failure write; new retire helper called on verified next to the failure clear. → criteria 6, 7, 9
5. `infrastructure/enforcement/rules/verification-gate-failure.ts` — per D4: filter to `mismatch` before match and message. → criteria 6, 7, 8
6. `scripts/effort-evidence-reconcile.ts` — per D6: pending-plus-deferred targets; mismatch-only `writeFailure`; no append/failure on still-incomplete; apply-once on cleared targets. → criterion 9
7. `scripts/effort-preflight.ts` + new `tests/effort-preflight.test.ts` — per D7. → criterion 4
8. Update `tests/effort-guard.test.ts` (drop `runningVersion` from the input helper; delete the three running-version block/allow tests; add effort-missing and version-missing `classifyEvidence` mismatch cases alongside the existing model-missing one). → criteria 1, 3
9. Update `tests/pretool-skill.test.ts` (replace the below-floor and unknown block tests with allow tests: transcript lacking the gated entry allows and records no block; missing transcript file allows; keep env/cap/slot block tests and the allow-decision record test). → criterion 1
10. Update `tests/effort-evidence.test.ts` (keep the `2.1.279` → `host-version-below-floor` test and the missing-effort mismatch test; add missing-model and missing-version fork mismatch tests; fix the stale `waitForForkComplete` comment that claims unverified blocks later Skills). → criterion 3
11. Update `tests/effort-failures.test.ts` (unverified defers progression and writes no failure; killed worker leaves only the evidence record; mismatch still writes and blocks; legacy `unverified` entry in hook state allows an unrelated dispatch; add the sync-finished-fork-then-unrelated-dispatch-allowed test driving `completeDispatch` plus the rule). → criteria 6, 7, 8
12. Update `tests/posttool-skill.test.ts` (never-closed interval stays pending with no evidence appended and no failure; pretool close with the entry absent leaves pending, then with the entry present completes exactly once; keep verified/`no-model-request` CLI cases; keep the repeat-reconcile no-op assertions). → criteria 5, 9
13. New `tests/effort-evidence-reconcile.test.ts` for fork/deferred CLI cases (cleared dispatch with latest `unverified` and truncated transcript untouched with no failure written; deferred entry retired by a verified re-run not replayed; open deferred with now-complete transcript upgraded to `verified` with progression applied exactly once; second run leaves evidence file and hook state unchanged). → criterion 9
14. Update `tests/subagent-stop-completion.test.ts` (`effort-d`/`effort-e`/`effort-j`: unverified records evidence, defers progression, writes no failure; add killed-unverified-fork-with-no-log leaves-only-evidence case). → criterion 6
15. Strip the transcript fixtures from the two baseline slot cases per D8. → criterion 2 support
16. `workflow/scripts/run-effort-guard-live.ts` — per D9: run the scratch reconcile before writing receipts. → criterion 11
17. Regenerate `.claude/hooks/checksums.json` last, then `bun run hooks:selftest`. → criterion 10
18. Full verification (see Verification) plus the live run; the implementation report names the receipts path. → all

No agent or human doc references the removed surfaces, so no doc file changes.

## Acceptance criteria (from brief)

1. `evaluateDispatch` has no `host-version-unknown`/`host-version-below-floor` reason and takes no running version; a pretool-skill test with a transcript lacking the current call's entry allows and records no block.
2. `transcript-host.ts` and its test are deleted; `git grep -n "findRunningVersion|transcript-host|host-version-unknown" -- .claude` returns nothing; the evidence reason `host-version-below-floor` stays.
3. `HOST_VERSION_FLOOR` still applies in `classifyEvidence`; `2.1.279` in a complete fork transcript classifies `mismatch`; assistant entries lacking `model`/`effort`/`version` classify `mismatch`.
4. `effort-preflight.ts` reports `installed_version` and `floor` without `running_version`; new `effort-preflight.test.ts` exits 0 with that shape.
5. The inline-interval close reads once with no wait; `INLINE_RECONCILE_WAIT_MS` is gone; absent closing entry leaves pending, later present entry completes exactly once.
6. `unverified` writes no `effort_failures` entry; fork-with-log defers, inline keeps pending, killed/no-log leaves only evidence; a sync-finished fork with incomplete child transcript is followed by an allowed unrelated dispatch.
7. `mismatch` still writes `effort_failures` and still blocks an unrelated dispatch until a same-skill-phase re-run.
8. `verification-gate-failure` counts only `status: 'mismatch'`; a pre-existing `unverified` entry allows an unrelated dispatch.
9. The reconcile CLI targets only open pending/deferred dispatches and appends nothing for still-incomplete targets; verified re-runs retire older deferred progressions; CLI-twice is a no-op the second time.
10. `checksums.json` regenerated; `bun run hooks:selftest` passes.
11. The live run plus check exit 0; the report names the receipts path; the runner may reconcile the scratch root first.

## Verification

- `bun test --isolate ./claude/hooks/tests/effort-guard.test.ts ./claude/hooks/tests/effort-evidence.test.ts ./claude/hooks/tests/effort-failures.test.ts ./claude/hooks/tests/effort-evidence-reconcile.test.ts ./claude/hooks/tests/effort-preflight.test.ts` (new/updated unit + CLI coverage; `./` prefix required)
- `bun test --isolate ./claude/hooks/tests/pretool-skill.test.ts ./claude/hooks/tests/posttool-skill.test.ts ./claude/hooks/tests/subagent-stop-completion.test.ts` (hook entry-point coverage)
- `git grep -n "findRunningVersion|transcript-host|host-version-unknown|INLINE_RECONCILE_WAIT_MS" -- .claude` returns nothing
- `bun run hooks:typecheck && bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify`
- `bun .claude/workflow/scripts/run-effort-guard-live.ts` then `bun .claude/workflow/scripts/check-effort-guard-live.ts --scratch-root <dir> --receipts .temp/effort-dispatch-guard/runs.json` exit 0

## Implementation notes (2026-09-28)

- Verification-path correction (refines Verification, changes no decision): the targeted test paths read `./claude/hooks/tests/...`; the correct prefix is `./.claude/hooks/tests/...` (leading dot). Workers run `bun test --isolate ./.claude/hooks/tests/<file>.test.ts`.
- Delegation split, six units in two waves: wave 1 = guard core (U1), completion plus enforcement (U3), preflight (U5); wave 2 = pretool (U2, needs U1), reconcile plus inline tests (U4), live runner (U6). U4's entry-absent inline test asserts pending behavior only, not the admission decision (criterion 5 needs no allow assertion; criterion 1 covers allow in U2), so its verification is independent of U2.
- Checksums regenerate is a B step after all waves land, not a worker step, to guarantee last-write order.

## Notes / limitations

- A host below the floor now wastes one dispatch before the post-run `mismatch` blocks the next; that is the accepted cost of removing the pre-dispatch read.
- `waitForForkComplete` (`effort-evidence.ts:392-409`) stays as is; with D4 an expired wait only defers, never blocks.
- Concrete lag scenario proving the fix: sync-finished fork with an incomplete child transcript records `unverified` with no failure, and an unrelated framework Skill dispatch in the same session is allowed.
- Exclusions per design: `validate-spec-path.ts` / `logs/dev/`, `dev-anonymize-dom` / #85 items, skill pins, slot pools, satellite generator, session-lease, phase-advance.
