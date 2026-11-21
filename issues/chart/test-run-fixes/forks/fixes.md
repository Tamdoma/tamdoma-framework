# Fixes for #723 and #740

## Question

Q1. #723: where does the fix for bare dot-directory `bun test` paths belong: no framework leaf with the remaining cause routed to akrogon, no change anywhere, or a prose rule?

Q2. #740: where does the fix for the phase-entry stamp racing the handoff's file mtime sit: the test fixture's stamp, or the product compare in `currentPhaseDoneLogPath`?

Q3. #740: which fixtures does the fix cover, and how is it proven?

### Carries

- Signposts (forks/signposts.md `## Taken`): 3a fix at the point the wrong state is created, no new script gate unless it checks text with one right answer; 4a recordings and synthetic fixtures; 5a one leaf per independently checkable outcome; 6a no consumer edits.
- Related: issues/closed/bun-test-path-args/bun-test-path-args (#669), commit 2ec4eb4fa (walk-rewind U2 freshness compare).

## Findings

Merged notes: slots/fixes-merged.md (maps slots/map-B.md, slots/map-C.md, A's own probe).

Research, Q1: better-than-training · bun 1.4.4 on this host, 2026-11-19 · a bare dot-directory path alone exits 1 with bun's hint; a bare dot-dir path plus a bare scanned path exits 0 and skips the dot-dir file (B F11, C) · keeps the akrogon route material. Origin: `issues/closed/mockup-content-evidence/mockup-content-closes/implementation/brief-3.md` line 36, written by the akrogon implement seat; `plan.md` used `./` (A,B,C).

Research, Q2: better-than-training · `.claude/hooks/validation/validate-phase-sequence.ts` `currentPhaseDoneLogPath`, `.claude/hooks/tests/foundation-split-acceptance.test.ts` `blueprintState` and `completeDispatch`, measured 2026-11-19 · a file written right after `Date.now()` gets an older mtime in 1117/2000 (A, tmpfs) and 442/500 (C) trials; forcing the stamp 2 ms ahead reproduces #740's exact output (B F5) · the race is the fixture's, since product handoffs are written by the model seconds after entry and the only scripted handoff writers are proof runners under `.claude/workflow/scripts/run-*.ts` (A grep). Practitioner tier: none searched; the question is this repo's own mechanism.

Research, Q3: better-than-training · grep of `phase_entered_at` stamps, 2026-11-19 · 18 `Date.now()` stamp sites (B F9); only foundation-split-acceptance and validate-phase-sequence.test exercise the DONE-log next-slot allowance, the latter with fixed stamps (C) · the set is decided per file by a forced-order run, not by guess.

## Taken

A's picks under full autopilot, 2026-11-19, not operator words.

- Q1: 1a. No framework leaf for #723. Framework surfaces are already closed by `bun-test-path-args`; the remaining cause is the akrogon implement seat and `akrogon run-check`, which can refuse a bare dot-directory `bun test` argument as text with one right answer (signpost 3a). The akrogon report is not filed under autopilot: it writes to another repo and no needs-sheet row covers it, so it is recorded for the operator with B's and C's evidence (slots/map-B.md F10-F16, slots/map-C.md section 1). #723 stays open on GitHub. Rejected 1b: the mixed case stays silent green. Rejected 1c: prose slips about 5% (B F15).
- Q2: 2a. Back-date the phase stamp in the fixtures. Reason: signpost 3a, the wrong state (entry time after the handoff on the file clock) is made by the fixture; removing over adding, since no production path writes a handoff within a tick of entry. Rejected 2b: adds a second freshness path, a hook-state read and a fallback that keeps the race, against a check that landed 2026-11-18 with no shown production failure. Rejected 2c, 2d. Standing dissent: C prefers 2b.
- Q3: 3a. Scope is every test file or fixture runner whose `Date.now()` phase stamp precedes a handoff it expects the DONE-log next-slot allowance to count, decided per file in the plan by a forced-order run anchored to the write time (the fixture's stamp expression shifted forward by a tick, `Date.now() + 2`), so files with fixed synthetic stamps stay green. Proof: the data handoff's mtime set to its own write time minus one tick (wall clock at the write, never a value derived from the stamp) fails at base with #740's phase-sequence block and passes after. A handoff older than the stamp stays refused (walk-rewind criterion 3, `validate-phase-sequence.test.ts` case 15). Rejected 3b: leaves exposed siblings. Rejected 3c: refactor with no proven exposure.

Rebuttals: slots/fixes-rebuttal-B.md D1 and slots/fixes-rebuttal-C.md point 2 both showed the first witness wording (mtime just under the stamp) stays red after 2a; adopted B's write-time anchor (A,B,C). C's point 1 (the compare is the product defect, 2b) is the standing dissent above; cost of 2a recorded: each new fixture stamping `Date.now()` before a same-instant handoff must back-date.

Binding decisions: back-date by `Date.now() - 1000`-style stamps (the form 4 files already use); no change to `validate-phase-sequence.ts`; TEMP_ROOT stays a plain temp folder (no `createScratchRepo` swap); the LESSONS.md bun line stays.
