# Implementation report: landing-copy-verify

Delegated run, waves [U1, U2] then [U3]. Base `b8d61283a` (origin/main after refresh; prior base `1715eedf9`). Committed head `e0afd09e5`.

## Changed files and reasons

- `.claude/skills/test-verify/scripts/check-writing-pages.ts` (U1, `51844c30f`): landing input branch — `readWritingPagesInput` detects the bound producer (`write.skill === 'write-draft-landing-copy'`) and returns `{deliverableDir, producer, evidencePaths}`; `checkWritingPages` landing branch runs per-file missing findings, census sections, first-token heading mapping, blank/placeholder pass, render-ready pass and the multi-source proper-noun allowlist. `WritingPagesInput`/`WritingPageFinding` are unions; manifest shape untouched.
- `.claude/workflow/scripts/run-batch-lane-trace.ts` (A, `4b0a49df5`): one-line type narrowing — its gate consumer only builds the manifest input shape, so findings carry `unit_id`. Fixed the typecheck error the union exposed.
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`, `proper-noun-consistency.md` (U2, `3b67b95c2`): landing route-selection line, landing finding shape (`page`/`section`/`producer`, no `unit_id`), skip-unit-resolution clause, landing evidence-source list, missing-native-evidence-is-a-finding clause.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts` (U3, `ddb048fe2`): `verify` case — `CASES`/`CASE_PIN` (`opus-5-5-medium`), `stageSpecs` arm staging happy deliverables + handoffs + research, `CONSUMED_RECORDING` in `writeMeta`.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/operator-values/verify/copy-verify.json` (U3, `ddb048fe2`): overlay clone of happy's (`{date}`/`{case}` expand).
- `.claude/hooks/tests/fixtures/client-voice-spine/landing/verify/` (U3, `e0afd09e5`): fresh real copy-verify recording — one test-verify session (wall 55 s, $0.41) PASS on the staged happy copy, `meta.json` `consumed_copy_recording: 'landing/happy'`.
- `.claude/hooks/tests/check-writing-pages.test.ts`, `client-voice-spine.test.ts` (A, `7649a8e7f`, planning commit): the planned tests — landed red, unchanged since.

## Commands run (kept via akrogon run-check)

- `check landing-writing-red: 1` — `check-landing-writing-red-1792294287625-588946.log` (planned red: landing handoff unresolvable to a manifest input).
- `check spine-landing-verify-red: 1` — `check-spine-landing-verify-red-1792294290042-589719.log` (planned red: no `landing/verify` recording).
- `check u1-landing-writing: 0`, `check u1-typecheck-fix: 0`, `check u1-tests-final: 0` — u1 worktree.
- `check wave1-landing-tests: 0` (35 pass), `check wave1-typecheck: 0` — `check-wave1-landing-tests-1792294633356-698959.log`, `check-wave1-typecheck-1792294636092-699228.log`.
- `check capture-verify: 0` — `check-capture-verify-1792294776732-716037.log` (live ~55 s session, wall under 1 min as the recording's case_wall_ms 55247).
- `check landing-verify-replay: 0`, `check spine-full: 0` (141 pass), `check hooks-typecheck: 0` — u3 worktree logs.
- `check all-criteria: 0` — `check-all-criteria-1792294808529-728703.log` (35 + 141 pass, pre-rebase head).
- `check criteria-rebased: 0` — `check-criteria-rebased-1792294814354-731411.log` (35 pass + 20 landing-filtered pass on rebased head `e0afd09e5`).
- `akrogon verify`: `verify cheap: 0`, `verify leaf e0afd09e5...: green` — `check-cheap-1792294844501-731776.log`.

## Done-criteria → proof

1. Recorded happy deliverables pass both checks with the checker run: `checkWritingPages` returns `[]` on the committed `landing/happy` artifacts (`landing copy-verify input > the recorded happy landing deliverable returns no findings`, green). Phase completes with no residue: fresh `landing/verify` session recorded `return.txt` PASS, `draft-report` RESOLVED — `check criteria-rebased: 0`, commit `e0afd09e5`.
2. Missing sequence / blank section / missing legal page each fail naming page and section, no unchecked pass or manifest switch: the three synthetic-defect cases green (each a `section-missing` finding naming the file/section; exit 1 shape, never input-error) — same `check criteria-rebased: 0`.
3. Landing findings name page, section and `write-draft-landing-copy`, no write-content repair unit: field-shape case asserts `section` + `producer: 'write-draft-landing-copy'` present and `unit_id` absent on every landing finding; `copy-verify` absent from `ROUTE_KINDS` (unchanged). Docs state the same — same `check criteria-rebased: 0`.
4. Website manifest cases keep their results: all 13 pre-existing cases unchanged and green inside the 35-pass file run — `check all-criteria: 0`, `check criteria-rebased: 0`.
5. Fresh real copy-verify on the fresh copy from landing-copy-sequence through phase-capture, recording names the consumed recording: `check capture-verify: 0` (real `claude -p` session, 55 s, one `test-verify` dispatch at `claude-opus-5-5`/`medium`), committed `landing/verify/`; `meta.json` `consumed_copy_recording: 'landing/happy'`; replay assertions green — `check criteria-rebased: 0`.

## Refresh record

- `git rebase origin/main`: `1715eedf9` → `b8d61283a`, 6 commits replayed cleanly, no conflicts. Rebased-head proofs rerun green (`criteria-rebased`), `akrogon verify` green on `e0afd09e5`.
- check.fix refresh: branch already at `origin/main` (`b8d61283a`), no move.

## check.fix repair (review-B F1, F2; prior reviewed head `b53a9a83b`)

- **B-F1 — fresh recording skips `verify/proper-noun-consistency`, and the fresh two-check run FAILed on native evidence.** Repaired at the root: the native-evidence surface now includes the shared `/.spec/shared/business/brand/approved-copy.md` and `/.spec/shared/business/brand/voice.md` when present (`check-writing-pages.ts` `LANDING_SHARED_EVIDENCE`, `proper-noun-consistency.md` landing branch). The writer's contract (`SKILL.md:174`) reads `approved_copy_path`/`voice_path` "when present in the handoff or prep context"; the recorded prep packet cites `approved-copy.md`, so the declared-inputs-only surface rejected evidence the writer itself used — B's run FAILed on the `owner` attribution. The verify overlay objective now names both checks, and the replay test asserts the recorded log names both `verify/content-writing-coverage` and `verify/proper-noun-consistency`. Fresh run: `check cf-capture-verify: 0` (`check-cf-capture-verify-1792295362090-1001278.log`, wall 67 s, $0.50) — PASS, both subroutines executed, `approved-copy.md` accepted and `voice.md` skipped. Commits `778933371` (fix + test + overlay), `868826dd0` (recording, Test-Change trailers per file).
- **B-F2 — recorded before-fix red failed at the wrong boundary.** New before/after proof: `check landing-writing-before: 1` (`check-landing-writing-before-1792295369766-1028912.log`) — the current committed landing tests against the pre-branch `check-writing-pages.ts` (b8d61283a) fail all 8 cases with `WritingPagesInputError: inputs.output_path: missing field`, the real manifest-contract boundary; `check landing-writing-after: 0` (`check-landing-writing-after-1792295371483-1029532.log`), 36 pass on the repaired script. `plan.md` red-evidence line corrected to describe the true earlier cause (`phase_handoff_path` path-not-found on the pre-amend `/.spec/` fixture paths) and this valid pair.
- `plan.md` gains a dated `## Implementation notes` entry refining D5 (the shared brand files), per the check.fix plan-correction rule.

## Worker notes folded in

- U1's deviation from "reuse `readLandingCensus`" is correct and matches plan D3: the census reports only the first missing file, so per-file presence is checked first; `readLandingCensus` still owns section parsing, with a same-rules fallback when `MISSING_LANDING_FILE` fired on another file. The one accepted cross-file fix (`run-batch-lane-trace.ts` narrowing) is recorded above.
- U3 limitation kept: the recorded verify log filename embeds the machine date; a later recapture writes a different filename — cosmetic, matches driver convention.

## Known limitations / unverified criteria

- Section→heading mapping is first-token match (plan D4): a sequence with two names sharing a first token could collide — not reachable on the recorded deliverable.
- `landing/happy/04-copy-verify` recording still shows the pre-fix HALT by design (criterion 5 reads the fresh `landing/verify` recording; the spine's happy-HALT assertions are unchanged).
- Unverified criteria: none.
