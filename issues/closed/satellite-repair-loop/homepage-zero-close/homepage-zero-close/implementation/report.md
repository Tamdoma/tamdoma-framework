# Implementation report — homepage-zero-close

Base: `66983326ba` (origin/main at implement-end refresh).
Head: `b111a972c6446c67f19afe3f5b95b7053714d0fa` (committed; `akrogon verify` green on it).

## Verdict (brief criterion 1, branch B,C)

**The reported failure did not reproduce.** The `#919 zero-close` test passes unchanged on the current main-derived tree: on the reported sequence (homepage design completed through the real close, rewind to the photo gate through the real `rewind-phase.ts`, photo-only repair close, re-entry with nothing owed), prep rewrites the manifest to `units: []` stamped with the re-entry's `phase_entered_at` and `advance-phase --from network-homepage-design --manifest ...` closes the phase. No product-code fix was needed or made; the only behavioral change in this leaf is the SKILL.md step-7 text.

Entry stamps observed by U1's scratch probe run (throwaway copy under `$TMPDIR`, never committed; the committed test is byte-identical to the planning commit): original entry e1 `1795901143826`, rewound entry e2 `1795901144901`, re-entry e3 `1795901144981` — strictly increasing, and the re-entry manifest's `phase_entered_at` equaled e3 with units empty. This confirms plan D2: `rewindChecked` and `advanceFromChecked` both write a fresh `phase_entered_at`, so a re-entry can never compare equal to the earlier entry's stamp and `sameEntry` is never true across the rewind/re-entry boundary on this head. The cause of the stale pending row in #919 is not present in main's prep/advance/rewind chain as of this head; possible remaining explanations (hand-edited consumer state, a consumer release's divergent copy, a path not walked in the reproduction) are noted as unproven, matching the brief's green branch.

## Commits on the leaf branch

1. `c235b23b51` — planning-era commit (rebased): the `#919 zero-close` reproduction test in `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (Test-Change trailer).
2. `b111a972c6` — U2 (worker, worktree `homepage-zero-close-u2`, cherry-picked clean as `ce9640c9f1` then rebased): SKILL.md step 7 is one unconditional `advance-phase --from network-homepage-design --manifest ...` close; the enter-blueprint `--at network-build` bypass branch and the zero-handoffs conditional are deleted.

No product-code commit: U1's verdict was non-reproduction.

## Implementation notes check

No implementation-only constraint was missing from plan.md; no notes append. No model-choice criterion or design line exists in this leaf, so no model-choice reading is recorded.

## Waves

Wave 1 (2 workers, parallel, per plan wave grouping; `implement: subagents`):
- U1 (brief-1.md): reproduction verdict. Result: green from the creation commit; zero commits; worktree removed.
- U2 (brief-2.md): SKILL.md step 7 edit. One commit, cherry-picked; worktree removed.

## Changed files and reasons

- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — the red-first reproduction test plus its helpers (`readEnteredAt`, `rewind`, `seedCompletedPhotoGate`, `advanceBare`), committed at planning (locked).
- `.claude/skills/design-satellite-homepage/SKILL.md` — step 7 single close command (done-criterion 3).

No other file changed. `design-prep.ts`, `advance-phase.ts`, `rewind-phase.ts`, `hook-state-checkpoint.ts` untouched (no reproduction to fix).

## Proof results (command — commit — result)

- Criterion 1 proof: `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "#919 zero-close"` on `b111a972c6` — **1 pass, 0 fail**: `check final-zero-close-c1: 0` — `implementation/check-final-zero-close-c1-1795901788078-431829.log`
- Criterion 2 proof: `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (whole file) on `b111a972c6` — **83 pass, 0 fail**: `check final-design-prep-suite: 0` — `implementation/check-final-design-prep-suite-1795901773059-386551.log`. The covering tests for the owed-units half are green inside it: `criterion 3: an unfinished site design refuses the close naming the site` (owed unit writes; close refuses before admission) and `a later design entry closes after an unrelated site restores its prior package` (re-entry rewrites the owed set; close passes after admission).
- Criterion 3 proof: the reviewing seat's read of SKILL.md step 7 (single advance-phase close). Supporting mechanical observation: `grep -c "enter-blueprint" .claude/skills/design-satellite-homepage/SKILL.md` prints `0` (verified on the cherry-picked diff; the only pre-edit occurrence was step 7).
- `akrogon verify` on committed head `b111a972c6`: **green** — `verify setup: 0` (`implementation/check-setup-1795901794448-438339.log`), `verify cheap: 0` (`implementation/check-cheap-1795901827608-438339.log`).

Planning-era evidence (pre-rebase tree, unchanged behavior):
- Baseline suite at leaf base: `check design-prep-baseline: 0` 82 pass 0 fail — `implementation/check-design-prep-baseline-1795900456678-3683164.log`
- `#919 zero-close` red under the deliberate `sameEntry` break (shown at planning, reverted before commit): `check zero-close-red-deliberate-break: 1` — `implementation/check-zero-close-red-deliberate-break-1795900754652-3777252.log`
- `#919 zero-close` green on the clean tree (planning) and after revert: `check zero-close-green-clean-tree: 0`, `check zero-close-green-after-revert: 0`
- U1 worker runs in its worktree: `check zero-close-repro: 0` (creation-commit green), `check zero-close-fullfile-rerun: 0` (83/0).

## Inconsistent check record

U1's first full-file run in its worktree was red: `check-zero-close-fullfile-1795901618243-310350.log` — 81 pass, 2 fail, both failures `design-phase close survives pruned handoffs` criterion 1 and 2 **timed out after 5000ms** under heavy host load (other agents rendering on this box), no assertion failure and no cause in the leaf's diff (the diff at that point was the test commit only). One retry of the same command in the same working directory per the red-check judgment was green 83/0 (`check-zero-close-fullfile-rerun-1795901677746-345908.log`): recorded **inconsistent** with both logs cited. The implement-end whole-file rerun on the final head is separately green (`final-design-prep-suite`).

## Refresh record

- Pre-first-unit: fetch + rebase onto `26ba0e32c2` (branch moved; planning commit rebased `6cc48e27e3` → `9bb4fb9fbe`).
- Implement-end: fetch + rebase onto `66983326ba` (branch moved; commits rebased `9bb4fb9fbe`/`8522f46d1d` → `c235b23b51`/`b111a972c6`). Both rebases clean, no conflicts.

## Docs

Plan's doc list satisfied: SKILL.md is the one affected agent doc (edited); no human doc affected. No AREA.md file mentions the step-7 bypass — verified by the same grep surface; nothing else stale from this diff.

## Lessons

No reusable lesson found in this leaf's work. The load-flake timeouts are environment noise covered by the existing retry judgment, not a mechanism worth a line.

## Wall times (minutes-scale commands)

- Whole design-prep file: ~45–53 s per run (below a minute; recorded anyway).
- `akrogon verify`: ~1 minute end to end (setup ~4 s, cheap ~33 s).

## Known limitations

- The cause of the stale pending row in #919 is unproven by construction of the brief's green branch: main's chain does not contain it, and the consumer-side evidence in #919 cannot distinguish hand-edited state, a divergent consumer copy, or an unwalked path. The test now guards the behavior end to end; any future regression of the close sequence fails it loudly.
- The photo-gate close in the reproduction is seeded as a completed record rather than driven through a real photo-gate dispatch; faithful because the plain-phase close reads only the presence of a completed record opened after the entry, and every stamp the behavior depends on is written by the real machinery (plan D1).

## Unverified criteria

None — all three done-criteria carry their proofs above.
