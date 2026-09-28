# Leaf draft review C: effort-evidence-lag

Disagreements only. Code at origin/main d0e9191a4.

1. Criterion 2 contradicts criterion 3. The grep for `host-version-below-floor` over `.claude` cannot return nothing while the floor stays in evidence: `effort-evidence.ts:208` returns the string `host-version-below-floor` as the mismatch reason, and `effort-evidence.test.ts:226` asserts it. Scope the grep to `findRunningVersion`, `transcript-host` and `host-version-unknown`, or state that the evidence reason string stays.

2. Criterion 9, "running the CLI twice changes nothing the second time", is not met by the design as written for a still-open inline entry. `effort-evidence-reconcile.ts:168-172` appends a probe evidence record on every run for an unverified pending entry; the design only removes the `writeFailure` call. Either say the criterion covers hook state only, or drop the append at `:170` for still-open intervals so a rerun is a true no-op. The second is simpler.

3. Design line 42, second sentence, describes an unreachable state. In `reconcileOneInline` the record is built only after `interval.end !== null` (`pretool-skill.ts:111-116`), and `buildInlineEvidence` sets `complete = scanned.end !== null` (`effort-evidence.ts:349`), so `record.status` there is never `unverified`. Delete the sentence; keep only "write `setEffortFailure` at 149-156 only for `mismatch`".

4. Criterion 6 overstates the inline case. An inline record is `unverified` only while its interval is open, and then it stays in `pending_inline_completions`; nothing writes a deferred progression for it (`putDeferredProgression` has one caller, `skill-completion.ts:145`, which runs only with a dispatch record and a log). Reword criterion 6 to: unverified fork → deferred progression; unverified inline → entry stays pending. Same for criterion 9's target set, which is then correct.

5. Criterion 4 has no home in the test list. No test references `effort-preflight` on origin (`git grep effort-preflight -- .claude/hooks/tests` is empty), and the design's test list (line 51) does not name one. Add the file, or drop the test sentence from criterion 4.

6. Design line 43: the deferred-progression hold is `skill-completion.ts:144-146`, and it requires `logPath`. An unverified fork with no log on disk gets no deferred entry (the killed-run return at `:113-121` exits before it). State that a killed unverified fork leaves only an evidence record, so criterion 9's reconcile has nothing to target for it. Otherwise fine.

7. Design line 50: name the script. It is `.claude/hooks/scripts/generate-checksums.ts`.

Everything else, including the line numbers at `pretool-skill.ts:35,46-47,73-74,107-116,149-156,240`, `effort-guard.ts:129-137`, `effort-preflight.ts:17,55-57,64`, `effort-evidence-reconcile.ts:133-142,202-245`, `verification-gate-failure.ts:49-56`, and the exclusions, matches origin/main. `run-effort-guard-live.ts` and `check-effort-guard-live.ts` reference none of the removed names, so criterion 11 needs no script change.
