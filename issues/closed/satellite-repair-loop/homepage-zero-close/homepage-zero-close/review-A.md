# Review A — homepage-zero-close (check.review, initial)

Base reviewed: `66983326bab6aead939183b879fd35afd7f06a26` (origin/main, merge-base of HEAD).
Head reviewed: `b111a972c6446c67f19afe3f5b95b7053714d0fa` (committed, tree clean).

## Diff shape

Two commits, 104 insertions / 1 deletion over two files:

1. `c235b23b51` — test file: the `#919 zero-close` reproduction test plus four helpers (`readEnteredAt`, `rewind`, `seedCompletedPhotoGate`, `advanceBare`) inside the `design-phase close survives pruned handoffs` describe. Locked test committed at planning; carries the `Test-Change` trailer citing brief criterion 1.
2. `b111a972c6` — `.claude/skills/design-satellite-homepage/SKILL.md`: step 7 is now the single unconditional close line.

No product-code change — the implementation verdict is non-reproduction, which brief criterion 1 branch B,C explicitly permits.

## Judgments

### Criterion 1 — reported sequence closes, red-first

- The test matches the plan's asserted shape exactly: original entry completed through the real close (`close(fx)` spawns `advance-phase.ts --from network-homepage-design --manifest <path>` — the exact command the criterion names, verified at test lines 2069–2077), rewind through the real `rewind-phase.ts` CLI, seeded completed photo-gate record, bare advance re-entering homepage design, re-entry prep emitting `[]`, manifest `units` empty, `phase_entered_at === e3`, final close green naming `network-homepage-design -> network-build`. Fidelity guards `e2 > e1`, `e3 > e1` present as planned.
- Real boundary everywhere: real CLIs in a sandbox over the real blueprint copy, real pretool admission for the original design unit, real hook-state stamping. The seeded photo-gate record is test setup of input state, not a mock of the unit under test (the close chain); plan D1's fidelity reasoning (plain-phase close reads only completion presence) holds — verified in advance-phase.ts during planning, consistent with the green runs.
- Red-first evidence is present and correct in shape: the deliberate break (`sameEntry` forced true in design-prep.ts) shown red on the committed test (`check zero-close-red-deliberate-break: 1`, `Expected: 0 / Received: 1` at the units-empty assertion), reverted before commit, green after revert (`check zero-close-green-after-revert: 0`). Both logs cited in plan.md `## Red run` and exist in `implementation/`.
- Proof green on the reviewed head: `check final-zero-close-c1: 0` (1 pass) on `b111a972c6`.
- The report's criterion-1 statement satisfies branch B,C: non-reproduction stated, entry stamps named (e1 `1795901143826`, e2 `1795901144901`, e3 `1795901144981`, strictly increasing, manifest stamped e3), and the mechanism reading (no mechanism writes a stale stamp on this head) is consistent with the green behavior and with planning's D2 analysis. The stamps' exact digits come from a throwaway probe copy and cannot be re-read, but their monotonicity is the same property the committed test asserts and proves green on every run; not material to correctness — no finding.

### Criterion 2 — owed units still write, close still refuses until admitted

- The two covering tests the plan names (`criterion 3: an unfinished site design refuses the close naming the site` line 2271, `a later design entry closes after an unrelated site restores its prior package` line 2326) both pass in the whole-file proof on the reviewed head: `check final-design-prep-suite: 0`, 83 pass 0 fail — verified `(pass)` lines for both titles plus `#919 zero-close` in the kept log.
- No proof for an added/changed test ran before its latest change: the test file has not changed since the planning commit; the implement-end proofs ran on the final head after the rebase.
- Inconsistent-check record: U1's first full-file run in its worker worktree showed 2 timeouts (criterion 1 and criterion 2 of the close-fixture describe, 5000ms timeouts, no assertion failure) under host load; one retry in the same working directory green 83/0; recorded as `inconsistent` in the report with both logs cited. The leaf diff at that point was the test commit only — no plausible cause in the diff; timeouts inside a run that ended with the runner's own summary are the runner's verdict shape, and the retry judgment was applied correctly. Independent green confirmations exist from three further runs (final-design-prep-suite, worker rerun, planning green-clean-tree). Not a finding; the retry rule was followed and recorded.
- The SKILL.md edit is documentation: no consumer reads it at runtime, so it cannot affect this criterion — the plan's traced reasoning holds.

### Criterion 3 — step 7 names only the advance-phase close

- Read directly: line 54 is the single unconditional close command. `grep -c "enter-blueprint" .claude/skills/design-satellite-homepage/SKILL.md` prints `0` on the reviewed head. The zero-handoffs conditional is gone. Every other line of the file is byte-identical (diff shows exactly one changed line).
- No other doc describes the removed behavior: grep for `--at network-build` across `.claude/**/*.md` (excluding tests) finds nothing; the blueprint's `entry_phases` documentation (satellite-network-v2.md lines 11, 101) documents deliberate operator re-entry, which plan D4 explicitly keeps legal — not the close bypass. Line: documented behavior changed (the bypass instruction deleted); the changed-behavior doc is the same page that was edited; no wrong claim or dead pointer anywhere.

### Design exclusions and scope

- `run-satellite-live-replay.ts`, `replay-no-design.test.ts`, cadence scripts, blueprint `entry_phases`, consumer-network manifests: untouched — diff confirms only the two in-scope files.
- `enter-blueprint` uses remaining in the test family's recovery tests are out of scope per plan; none were touched (no deletion of any existing assertion, fixture or test anywhere in the diff — the test change is purely additive).

### Report accuracy

- All cited logs exist in `implementation/`; spot-verified contents (`check-final-design-prep-suite` shows 83/0 with the covering titles passing; the inconsistent pair shows the timeout shape described).
- `akrogon verify` green receipt on the reviewed head `b111a972c6` recorded (`verify setup: 0`, `verify cheap: 0`).
- No report gap material to correctness or verification.

### Lessons

- Report states no reusable lesson found. Agreed: the load-flake timeouts are environment noise already covered by the standing retry judgment; nothing else in this leaf generalizes. No LESSONS.md line is added or removed by the diff, so the retire-rule is not in play.

## AREA.md check

No `AREA.md` in the diff — nothing to list.

## Findings

None — no Fixes, no Nits that meet the recording bar.

The one consideration weighed and rejected: the fidelity guards assert `e2 > e1` and `e3 > e1` but not `e3 > e2`. Not a defect: the condition under test is "the re-entry's stamp differs from the earlier entry's", which both guards cover; `e3` vs `e2` ordering is immaterial to the same-entry mechanism (an equal-stamp re-entry is what breaks it, and `e3 > e1` excludes equality with the stamp that matters). The millisecond-collision flake risk (two CLI invocations stamping within the same millisecond) is bounded by per-invocation process startup far exceeding 1ms; no realistic source of failure today — not recorded.

## Verdict

ready
