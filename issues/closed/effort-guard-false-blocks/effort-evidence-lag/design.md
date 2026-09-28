# Design: effort-evidence-lag

## Binding decisions, verbatim

From `issues/chart/effort-guard-false-blocks/forks/evidence-timing.md`, Taken:

Operator 2026-09-27: "1a, 2a"

- Q1-A: remove `host-version-unknown` and `host-version-below-floor` from the pre-dispatch guard and the running-version transcript read from the dispatch path. Keep `HOST_VERSION_FLOOR` in post-run evidence classification. Remove the 3 s own-entry wait in the inline-interval close (`pretool-skill.ts:109-116`). Preflight reports the installed version only. Reason: the transcript entry for the gated call is not on disk at PreToolUse (hooks docs, C's measurement), and post-run evidence already catches a host below the floor. Replaces lock Y2-A. Foreclosed: undocumented env-var version source (B), latest-versioned-entry fallback.
- Q2-A: `unverified` evidence defers only its own dispatch's progression and writes no `effort_failures` entry. Only `mismatch` writes one and blocks later Skill spawns. Reconcile acts only on dispatches still pending and never recreates a failure for a settled or cleared dispatch. Reason: missing evidence is lag, not a contradiction. N3-A still holds: unverified is never a pass. Foreclosed: observational-only unverified (B), longer waits.
- Edge case carried to the leaf: a complete transcript whose assistant entries lack model, effort or version fields classifies as `mismatch` (`effort-guard.ts:153-165`). (B)

From `issues/chart/effort-guard-false-blocks/forks/report-scope.md`, Taken:

Operator 2026-09-28: "1a, 2a"

- Q1-A: split #85. Seed one new framework issue with #85's two effort-flag items (sync-fork `incomplete-transcript` flag, reconcile re-flag of a finished dispatch) and comment on #85 that those items moved there. This chart's leaf sources #67, #71 and the new issue. #85 stays whole for the future anonymizer chart. Reason: each report closes only on its own work. Foreclosed: shared epic (B), this chart owning #85.
- Q2-A: `logs/dev/` is off route. The validator is right, `development` stays canonical, no origin skill or doc writes `logs/dev/`. The operator owns correcting the consumer handoff. Foreclosed: `dev` alias.

Applied here: Q1-A and Q2-A of evidence-timing in full. From report-scope, only the sources (#67, #71, #86). Excluded: the #85 anonymizer items and the `logs/dev/` validator, which this leaf does not touch.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- No auth, backend mutation or secrets are involved.
- No vanity tests: every test named in the brief exercises a real hook entry point or CLI against fixture transcripts and hook state.
- Negative and edge cases are mandatory (see Edge cases below).
- The user-visible flow is framework Skill dispatch. Its end-to-end check is the existing live run (`run-effort-guard-live.ts` then `check-effort-guard-live.ts`), a real `claude -p` invocation. The report records the receipts path.
- No human-only prerequisite. The live run uses the operator's logged-in `claude` CLI.

## Leaf architecture

Code references are at origin/main fa6c347b1. Changed lines from the peer draft review are marked (B), (C) or (B,C).

Owned surfaces:
- `.claude/hooks/infrastructure/effort-guard.ts`
  - `EvaluateInput` loses `runningVersion`. `GuardReason` loses `host-version-below-floor` and `host-version-unknown`. `evaluateDispatch` loses the checks at 129-137. The header comment at 6 stops naming transcript-host.ts.
  - `HOST_VERSION_FLOOR` and `classifyEvidence` (versionsOk at 161-165) stay unchanged, and so does the evidence reason `host-version-below-floor` in `effort-evidence.ts:206-208`. (B,C)
- `.claude/hooks/infrastructure/transcript-host.ts` and `.claude/hooks/tests/transcript-host.test.ts`: delete.
- `.claude/hooks/pretool/pretool-skill.ts`
  - Drop the import at 35, the `GUARD_FIX_LINES` entries at 73-74 and the `findRunningVersion` call at 240.
  - `reconcileOneInline` (107-116): read `findInlineInterval` once. When `interval.end` is null, return and leave the entry pending. Delete `INLINE_RECONCILE_WAIT_MS` and `INLINE_RECONCILE_POLL_MS` (46-47).
  - At 149-156, write `setEffortFailure` only when `record.status === 'mismatch'`. (C)
- `.claude/hooks/posttool/skill-completion.ts`
  - At 253, write `setEffortFailure` only for `mismatch`.
  - The deferred progression at 144-146 stays as the hold for an unverified fork with a log. A killed or no-log run returns at 113-121 first and leaves only its evidence record. (B,C)
  - When a completion is verified, take (retire without applying) any older `deferred_progressions` entry with the same skill, phase and handoff path, next to the failure clear at 170-176. (B)
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`: filter `listEffortFailures()` entries to `status === 'mismatch'` before matching (49-56). Legacy `unverified` entries in existing hook state then stop blocking with no migration.
- `.claude/hooks/scripts/effort-evidence-reconcile.ts`
  - `main` (202-245): the target set is the dispatch ids in `pending_inline_completions` plus `deferred_progressions`, not every latest-`unverified` record.
  - `writeFailure` (133-142) returns early unless `record.status === 'mismatch'`.
  - A still-unverified target stays pending with no failure written and no evidence appended: drop the append at 170 for a still-open interval, so a second run is a no-op. (C)
- `.claude/hooks/scripts/effort-preflight.ts`: drop the `findRunningVersion` import (17), the running-version read (55-57), the `running_version` field (64) and the `--transcript`, `--session-id` and `--tool-use-id` arguments. Update the header (8-10).
- `.claude/hooks/checksums.json`: regenerate with `bun .claude/hooks/scripts/generate-checksums.ts`. (C)
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: add a helper only if retiring deferred entries by skill, phase and handoff path needs one next to `takeDeferredProgression` (511). (B)
- Tests: new `effort-preflight.test.ts` (C), `pretool-skill.test.ts`, `effort-guard.test.ts`, `effort-evidence.test.ts`, `posttool-skill.test.ts`, `subagent-stop-completion.test.ts`, the effort-failure enforcement coverage, a reconcile CLI test, and the `harness/fixtures/pretool-skill-baseline.json` cases that carried a running-version transcript.
- `.claude/workflow/scripts/run-effort-guard-live.ts`: may run the reconcile CLI in the scratch root before writing receipts, so a lagging verified run is reconciled, not failed. Neither script references the removed names today. (B,C) The unrelated-dispatch behavior is proven by deterministic fixture tests, not the live run.

Edge cases the tests cover:
- A transcript without the gated call's entry. A missing transcript file.
- A host version below the floor in a complete fork transcript (mismatch after the run). Assistant entries without model, effort or version (mismatch).
- An inline interval whose closing entry is absent, then present. Completion applies exactly once.
- A synchronously finished fork with an incomplete child transcript, followed by an unrelated dispatch.
- A legacy `unverified` entry already in hook state.
- A mismatch followed by an unrelated dispatch (blocked) and by a re-run of the same skill and phase (allowed).
- Reconcile on a cleared dispatch, on a deferred dispatch retired by a verified re-run (B), on an open deferred dispatch that is now complete, on one still incomplete, and a second reconcile run.
- A killed unverified fork with no log. (B,C)

Exclusions:
- `validate-spec-path.ts` and the `logs/dev/` item.
- `dev-anonymize-dom` and the #85 anonymizer items.
- Skill pins, slot pools, the satellite generator, session-lease and phase-advance.
- `waitForForkComplete` on the early-stop drain (`effort-evidence.ts:392-409`) stays as is. It shortens the unverified window, and with Q2-A an expired wait no longer blocks.

Dependencies: none. No credentials, keys or env values are needed.
