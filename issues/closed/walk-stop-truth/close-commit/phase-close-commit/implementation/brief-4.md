# U4: repair tests pinning the deleted close-time root holds

## 1. Goal

Plan wave 3: update three existing test files whose assertions pinned the deleted mechanism. The phase close no longer stages `held_files` entries (`'commit pending at phase close'`, root holds, file evidence holds); it commits every changed blocklist-filtered path under the swept records' declared roots instead. Real step-commit holds (`content drift`, `changed since baseline`, etc.) are unchanged and still land in raw `held_files` until the liveness reader prunes them.

## 2. Acceptance criteria

- Every test in the three files reflects current behavior: files under closing roots are COMMITTED at the close (assert `git show HEAD:<path>` bytes and clean `git status`), `held_files` gains no close-staged entries, `step_commits` gains a `phase-close:<blueprint>:<phase>:<enteredAt>` key where asserted.
- No assertion is weakened to vague truthiness; each replaced assertion pins the new behavior concretely.
- The `held:` print tests (`held-print-summary` C1/C3, `checkpoint-skip` lines ~827) are UNTOUCHED — seeded holds still print; nothing produces them at close anymore but the seeded fixtures still exercise the printer.
- `bun test --isolate` on all three files passes.

## 3. Read-first

- `.claude/hooks/tests/step-commit-baseline.test.ts` — C2 (~line 280), C3a (~312), C3b (~340), held-print-summary (~380+), C3c (~490), C2b (~700)
- `.claude/hooks/tests/held-files.test.ts` — C2 sweep test (~378) and C2 auto-advance (~405)
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — C2 sweep test (~3953, asserts 'commit pending at phase close' entries on `held`)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `collectClosingRoots` + `deleteBlueprintPhaseRecords` new return (~1030–1150)
- `.claude/hooks/infrastructure/step-commit.ts` — `commitPhaseClose` (~600)
- `plan.md` U4 paragraph and the F5/D6 sections at the leaf folder root

## 4. Change list — own ONLY these three test files

`.claude/hooks/tests/step-commit-baseline.test.ts`:

- **C2** (auto-phase close, `deliverableDir: 'out-c2'`): `out-c2/pre.txt` and `out-c2/stale.txt` (held at step commit as 'changed since baseline') are now committed by the close sweep. Replace `expect(held['out-c2/new.txt']?.reason).toBe('commit pending at phase close')` with `git show` assertions: `HEAD:out-c2/pre.txt` = 'pre-existing edited by step', `HEAD:out-c2/stale.txt` = 'stale edited by step'. KEEP the existing `changed since baseline` held-entry assertions (step commit still stages them) and the phase-progressed assertion. Add `gitStatus('out-c2')` clean.
- **C3a** (checkpoint approve, `out-c3a`): `f.txt` (drifted) and `late.txt` (post-completion) now commit at approval. Change `git show HEAD:out-c3a/f.txt` expectation from 'step f' to 'drifted after completion'; `git status` under `out-c3a` now clean — drop the `?? out-c3a/late.txt` and ` M out-c3a/f.txt` assertions, assert `''`. KEEP the 'content drift' held-entry assertion (the step commit still staged it before the sweep committed the file) and the phase-advanced + `phase:` key-unmarked assertions. Add: `stepCommits()` contains `phase-close:test-baseline-bp:gate-phase:1` (enteredAt is 1 in this fixture — verify by reading `writeBlueprintState`).
- **C3b** (spawned advance-phase, `out-c3b` via `output_dir`): `extra.md` drift + `late.md` now commit. Replace the stdout `'out-c3b/extra.md'` held-line assertion — the file commits, so the old held line may still appear only if the step commit staged a drift hold first (it does: `extra.md` drifts after freeze → step commit holds it → it stays in raw held_files → prints). Verify empirically: run the test and read actual stdout before writing assertions. Set `git show` = 'drifted after completion'; status clean; phase advanced stays.
- **C3c** (checkpoint skip, `out-c3c`): same repairs as C3a (skip path uses the same resolve site).
- **C2b** (two completed records, `out-c2b-a` unfrozen + `out-c2b-b` drift): at approve, sweep commits `out-c2b-a/held.txt` ('earlier held') and `out-c2b-b/held.txt` ('later drifted'). Drop the `'commit pending at phase close'` evidence assertions AND the `'held-out/stale'`-style root-entry assertion; assert `git show` bytes for both files, `held_files` has NO entry under `out-c2b-a` (no root hold ever staged), `held['out-c2b-b/held.txt']` still 'content drift', records deleted stays.
- Run the whole file after edits; also scan for other assertions referencing `'commit pending at phase close'` and update each.

`.claude/hooks/tests/held-files.test.ts`:

- **C2 sweep test** (~378): `deleteBlueprintPhaseRecords` now returns swept roots. Replace the `held` assertions: capture the return (`const roots = mutateHookStateStrict(...)`), `expect(roots.sort()).toEqual(['held-out/auto', 'held-out/stale'])` — the seeded `baseline.roots` — `expect(heldFiles()).toEqual({})` (no close staging), records-deleted stays.
- **C2 auto-advance** (~405): `out-hold/pre.txt` (held 'changed since baseline: untracked' at completion) is committed by the close sweep; `out-hold/new.txt` already committed at step time. Drop `held['out-hold/new.txt']?.reason === 'commit pending at phase close'`; assert `git show HEAD:out-hold/pre.txt` = 'edited after admission', `git show HEAD:out-hold/new.txt` = 'new output'. KEEP `held['out-hold/pre.txt']` 'changed since baseline: untracked' (staged by the step commit, untouched) and the record-swept assertion.

`.claude/hooks/tests/phase-advance-decisions.test.ts`:

- **C2 sweep test** (~3953): `runDecide` returns `closingRoots` on the advanced decision. Both seeded records carry `baseline.roots` (`held-out/a1`, `held-out/a3`) — `collectClosingRoots`/delete-return reads `record.baseline.roots`, no handoff `deliverable_dir` needed. Replace the `held` assertions: `expect(close.closingRoots.sort()).toEqual(['held-out/a1', 'held-out/a3'])`, `expect(held, 'close stages no hold entries').toEqual({})` (check what the test's `held` variable reads — it reads `held_files` from state; now nothing is added), records-deleted stays.
- Grep this file and the other two for `'commit pending at phase close'` — every remaining occurrence must either be a seeded-hold fixture (print tests, checkpoint-skip) or be repaired.

Prerequisite: U1–U3 landed (creation commit ab2ac1c229 — all product code in place).
Shared test resource: none (you own the whole file set).
Creation commit: ab2ac1c229.

## 5. Do-not, reasons and exceptions

- Do NOT edit product code or `phase-close-commit.test.ts` — P1–P5 are green and lock the new behavior.
- Do NOT delete assertions wholesale — each replaced line must be substituted with the concrete new-behavior assertion above.
- Do NOT run `git stash`. WIP commit + `git reset --soft ab2ac1c229` then one final commit.
- Mismatch if a test can't pass with the documented semantics — report actual vs expected verbatim; exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` if needed; run the three files once to see exact current failures.
2. Repair `step-commit-baseline.test.ts` per section 4; run it.
3. Repair `held-files.test.ts`; run it.
4. Repair `phase-advance-decisions.test.ts`; run it.
5. Grep all three files for `'commit pending at phase close'` — only seeded-print fixtures may remain.
6. `bun run hooks:typecheck` for safety, then commit once: `test(phase-close-commit): update close-time assertions to the sweep-commit semantics` with `Test-Change:` trailers — ONE PER FILE, format `Test-Change: <path> phase-close-commit: close no longer stages 'commit pending at phase close' holds; assertions now verify the sweep commits`.

Advisory: 3 files, ~35 turns.

## 7. Commands

- `akrogon run-check --name u4-tests -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/step-commit-baseline.test.ts ./.claude/hooks/tests/held-files.test.ts ./.claude/hooks/tests/phase-advance-decisions.test.ts`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

Done when: all three files pass; no stray `'commit pending at phase close'` assertions remain outside seeded-print fixtures; commit has three `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
