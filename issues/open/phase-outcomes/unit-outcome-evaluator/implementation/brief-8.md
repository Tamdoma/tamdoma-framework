# Brief U8: outcome-chain spine test

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u8`

## 1. Goal

Plan.md D5 + brief criterion 10: `.claude/hooks/tests/unit-outcome-spine.test.ts` — the outcome chain spine, first stage-owning leaf so you create it. Stages 1–4 run real; stages 5–8 are marked stand-ins for the leaves that own them (residue-triage, excluded-worker-stop, phase-close-obligations).

## 2. Numbered acceptance criteria

1. The test file documents the 8-stage table from `design.md` "Outcome chain spine" in a header comment and names each owner leaf.
2. Stage 1 — worker logs: for each of the three existing-file kinds, replay the committed recording fixture `.claude/hooks/tests/fixtures/unit-outcome/<kind>/` (`evidence.json`, `handoff.json`, `log.md`, `seeded-files.json`, `files/` mirror): materialize the snapshot into a temp root (copy the proven `check-unit-outcome-proof.test.ts` materialization, or import a shared helper if one already exists there — do not duplicate a 200-line block; extract it into `.claude/workflow/scripts/lib/` only if both files need it, otherwise import directly). For the ordinary-generation leg, a hand-written log fixture in log-facts format stands in, clearly labelled `// hand-written stand-in until log-facts-reader's criterion-7 recording lands` (log-facts-reader merged without an ordinary-batch fixture we can reuse — verify by checking `.claude/workflow/scripts/fixtures/log-facts-proof/` first; if it fits, use it instead of writing a new stand-in).
3. Stage 2 — `readLogFacts`/`parseLogFacts` runs real on each staged log with a context built from the recorded handoff (same shape as `evaluateAttempt`'s internal context or the checker's).
4. Stage 3 — `evaluateAttempt` runs real into the temp store: one disposition per unit matching `evidence.json`'s recorded dispositions.
5. Stage 4 — `unfinishedUnits` + `unitStatus` run real against the produced store: the recorded `done` units are complete; a `failed`/`not_run` unit is returned unfinished. Extend the scenario inside the temp store (write a second log fixture or synthesize a second attempt through `evaluateAttempt` on the same handoff with an edited log) so one `done`, one `failed`, one `not_run` coexist — the stage-4 assertion is "next round carries only failed and unresolved".
6. Stages 5–8: `test.todo` or labelled `it.skip` entries — `triage report` (residue-triage), `acceptance + disposition` (residue-triage), `retirement + termination` (excluded-worker-stop), `close + admission + reconciliation` (phase-close-obligations) — so `bun run hooks:selftest` stays green with them pending.
7. `bun run hooks:selftest` passes; the new file is picked up by `--isolate ./.claude/hooks/tests`.

## 3. Read-first list

- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` — materialization + replay machinery to reuse/copy.
- `.claude/hooks/tests/fixtures/unit-outcome/*/evidence.json` — recorded dispositions.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `evaluateAttempt`, `unfinishedUnits`, `unitStatus`.
- `.claude/hooks/infrastructure/log-facts.ts` — reader.
- `.claude/hooks/tests/composition-spine.test.ts` — the existing "spine" test naming/format convention.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned: `.claude/hooks/tests/unit-outcome-spine.test.ts` (+ a small shared fixture dir only if the ordinary-batch stand-in needs one — put it under `fixtures/unit-outcome/ordinary-batch/` with a `README.md` labelling it hand-written).

Interfaces: `evaluateAttempt(handoffPath, logPath)`, `unfinishedUnits(manifestDir, manifest)`, `unitStatus`, `parseLogFacts(content, context)`.

## 5. Do-not, reasons and exceptions

- Do not edit the recorded evidence files — replay only; a mismatch between fixture and evaluator output is a defect to report, not patch.
- Do not create the stages 5–8 implementations or import nonexistent modules — stand-ins are text/todo only.
- Do not add package.json scripts — `hooks:selftest` already globs the tests dir.
- A conflicting requirement returns a mismatch with evidence; exception: revised brief from A.

## 6. Ordered steps

1. `bun install`.
2. Write the test file; run it; iterate to green.
3. Deliberate-break: flip one expected disposition, confirm red, revert.
4. `bun run hooks:selftest` tail.
5. Commit.

Advisory size: 1-2 files, under 50 turns.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u8 && AKROGON_BASE=90b1701f7b0f3c46e2dcb9b060424bf42c877716 bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts && bun run hooks:parity`

## 8. Done-when, evidence and report

Green spine + selftest tail pasted; commit `test: outcome chain spine stages 1-4 real (U8)`; report below.

Commit: `c3ac7cfc8f36b9cad7d45556b476c5a8668fc3a1` (13 files, +550)

Changed files and reasons:
- `.claude/hooks/tests/unit-outcome-spine.test.ts` — the spine test. Header documents the 8-stage table + owner leaves. Stages 1-4 real: snapshot materialization (copied from check-unit-outcome-proof.test.ts, sha256+bytes per entry), CLAUDE_PROJECT_DIR pinned at the temp root, `readLogFacts`/`parseLogFacts` against the recorded handoff context, `evaluateAttempt` replayed into the temp store asserting deep-equal dispositions (recorded_at stripped), `unfinishedUnits`/`unitStatus`/`readOutcomes` asserted against the produced store. Stages 5-8 as `test.todo` labelled with their owner leaves.
- `.claude/hooks/tests/fixtures/unit-outcome/ordinary-batch/` — hand-written ordinary-batch stand-in (README-labelled): manifest (3 units), round-1 handoff, seeded mirror with both round logs in log-facts frontmatter format. Round-2 handoff is synthesized in-test (new attempt id, carried units only) per criterion 5. Needed because log-facts-proof's fixture carries no manifest (verified), so it cannot feed the evaluator.

Tests run:
- `AKROGON_BASE=90b1701f7b0f3c46e2dcb9b060424bf42c877716 bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts` — 14 pass, 2 skip, 4 todo, 0 fail (48 expect calls).
- Deliberate-break: flipped expected disposition to 'failed' → red as expected; reverted.
- `bun run hooks:selftest` tail: 2340 pass, 2 skip, 4 todo, 0 fail; 2346 tests across 159 files in 112s.
- `bun run hooks:parity` — 23 pass, 0 fail. `bun run hooks:typecheck` — clean.

Known limitations:
- Fixture defect found (reported, not patched per section 5): .gitignore excludes .spec/ and .temp/, so every seeded entry under those prefixes is absent from the committed snapshots — for satellite-update and rendered-review only .spec/** (orchestrator state + worker log) is missing; the log is restored verbatim from the fixture's byte-identical log.md (sha-verified), the rest are unreferenced by the evaluator. For extraction-review the ENTIRE snapshot is uncommittable (.temp/ + .spec/), so its stages 3-4 are it.skip and a test.failing tripwire asserts the missing mirror — it flips fail when a re-record lands. This defect also currently fails check-unit-outcome-proof.test.ts (pre-existing: 4 fails on this base).
- Criterion 5's "the recorded done units are complete" is asserted on the two replayable kinds (extraction-review blocked above); the done/failed/not_run coexistence is exercised on the ordinary stand-in store, the only scenario where multiple units share one store.
- Ordinary leg is a hand-written stand-in (log-facts-reader criterion-7 recording still absent).

Unverified criteria: none — all seven run; extraction-review stages 3-4 are covered by the labelled defect path rather than a silent gap.
