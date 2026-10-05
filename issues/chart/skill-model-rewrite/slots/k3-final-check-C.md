# Slot C: K3 final-shape check

Read 2026-10-05 at main `852bf22ef`. Disagreements only. Numbers are the points in `slots/k3-final-check-request.md`. Paths are under `.claude/` unless they start with `forks/`.

## 1. What an implementer would have to guess

- B1 Lane-verb fix (2a): "fails loudly" has no trigger. The skip at `hooks/scripts/scan-skill-shape.ts:595` runs on every line that holds no directive, which is almost every line. It cannot fail there. Buildable reading: every occurrence of the lane sentence (`:155`) must sit after a recognised directive in its adjacent text, or the scan records a blocking finding. A reworded verb then leaves an orphan sentence and fails. Only 8 lane sentences exist in skill markdown today, so the new rule starts with few findings.
- B2 `render-ready-core` fix (2a): "lost expected slugs" does not say where the expected set comes from. At run time in a consumer project there is no before-commit. Buildable reading: the code fails on a missing marker, a missing table, or a row it can neither parse nor skip by a named rule. The expected slug set is pinned in the leaf's test, taken from today's output.
- B3 Reader snapshot (3a): "calls the readers' own functions" needs functions that can be called. `standardPageSlugs` is not exported and reads a fixed path (`skills/test-content-quality/scripts/render-ready-core.ts:24,56`). So the snapshot script is a code leaf, and it adds exports or a root argument. `scan-skill-shape.ts` already takes `--json` and `--root` (`:5`).
- B4 Snapshot at base: the base tree has to be checked out somewhere, for example a git worktree. A worktree has no `node_modules`. The leaf must say how the readers run there.
- B5 Which readers the snapshot covers is not listed. Rule needed: every register row whose reader returns parsed data names its function, and the snapshot runs exactly those.
- B6 Findings compare (3a): a finding carries a line number (`scan-skill-shape.ts:91-97`). A moved line would look like a new finding. Compare on skill, kind, message and path, without the line. Sizes and context-page hashes are left out.
- B7 "Scanner and test findings": no single command runs everything. `package.json:24-31` has one script per skill test, and three readers are Python. The register row needs one more field: the command that runs its reader. Remove-and-run needs the same field.
- B8 "Expected count or hash at the base commit" (3a): the register is built two or three skills ahead, and K4 fix commits may change protected text after that. So the stored value can be stale at the base. Buildable reading: the register stores locators only, and the checker computes both values from git at check time, given the base hash.
- B9 Header hash (1a): name the delimiter rule. Use the one the readers use, `/^---\n([\s\S]*?)\n---/` (`skills/_shared/scripts/context-build.ts:70`), on git blob bytes. A file with no block at base must have none at head.

## 2. Conflicts with earlier locks

- C1 4a puts the two size tests under the four-part proof. Part one cannot be met. Those tests do not pass falsely. They fail on a correct rewrite. They need their own rule: the new fixture test fails when the limit logic is broken (a named change to the code under test), passes on current code, counts do not shrink, and the real fit stays tested (`hooks/tests/context-paging-walk.test.ts:162-178`). Without it the leaf has no valid proof, and `forks/contradictions.md` allows test changes only under scripted proof.
- C2 1a says nested `description:` prose "may be opened later in a fix commit". K4 fix commits hold only true contradiction, stale-fact and wrong-fact rows with evidence. Shortening prose is none of those. Opening it is a later rewrite commit under option 1b (parsed compare), not a fix commit.
- C3 No other conflict found.

## 3. Order

Before the pilot (arch-create-ia) base commit:
- P1 The checker: header hash, row compare, reader snapshot, findings compare (B3 to B9). The pilot is the first rewrite, so its proof needs all of it.
- P2 The arch-create-ia register.
- P3 The `render-ready-core` fix. It reads `skills/arch-create-ia/SKILL.md:302-312`.

Not needed for the pilot:
- P4 The lane-verb fix. arch-create-ia has no cross-skill directive (grep for the five verbs with a backticked skill name finds none). It lands before the first skill that holds a lane sentence.
- P5 Vacuous-test repairs. Each lands before the skill its anchor is in: `spec-contracts.test.ts` and `verify-spec-contracts.ts:142` before test-verify, `orchestrator-wrapper.test.ts:194-205` before design-create-design-system.
- P6 The size-test fixture. "Before write-batch is rewritten" is too narrow. The write-batch context also injects its parent's files and shared files (`skills/write-batch/SKILL.md:14-17`, plus `skills/_principles/principles-write.md`). The leaf lands before the first rewrite of any of: write-batch, write-content, `_shared/libraries/humanizer-contract/INDEX.md`, `_principles/principles-write.md`.

## Result

Two answers cannot be built as written: the lane-verb fix has no trigger (B1), and the size tests cannot meet the four-part proof (C1). The pilot needs only the checker, its own register and the `render-ready-core` fix.
