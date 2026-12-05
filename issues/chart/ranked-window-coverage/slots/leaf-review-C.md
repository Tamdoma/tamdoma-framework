# Leaf review: ranked-window-cover-all (slot C)

Disagreements only against the draft leaf files (`brief.md`, `design.md`, `readiness.yaml`, `ISSUE.md`, `state.yaml`). Expected windows, forced test coverage, `ISSUE.md`, `readiness.yaml`, and `state.yaml` have no disagreement.

## 1. `brief.md` Done-criterion 5 violates `shapes.md` (names test files, assertions, and a non-`checks` 42-file suite)

- **Evidence:**
  - Draft `brief.md` `## Done-criteria` #5: "`bun run test:satellite-content` passes, with the single-cover expectations in `ranked-window.test.ts`, `prepare-briefs.test.ts` and `verify-network.test.ts` rewritten to the new rule. In verify's pre-change network case the brief-less planned page `site-2/top-b1` gets `{start: 1, length: 5}` in its repair brief and its mismatch finding."
  - `shapes.md` `## Leaf files` and `## Preflight and validation` (second paragraph): "A done-criterion states an observable result in the leaf's ownership, never a test file, assertion or test count; proof may come from a command in the destination's blocking `checks` ... the audit refuses a criterion naming a test file, assertion or test count, citing a `merge_checks` command or claiming repo health outside leaf ownership."
  - `issues/config.yaml`: `checks.cheap` is `bun run framework:verify:cheap` (`merge_checks.verify` is `bun run framework:verify`). `bun run test:satellite-content` (`package.json`) is not in `checks` and runs 42 files across `write-satellite-content/test/` outside this leaf's ownership.
- **Exact correction:** Rewrite Done-criterion 5 to state only the observable verify behavior within leaf ownership (leaving the test-file rewrites and `bun run test:satellite-content` verification command in `design.md`):
  > `5. In content verification (verify-network.ts) of a pre-change network whose top-N pages carry no ranked_window in their briefs, a second planned page sharing a rank-1 order is checked against {start: 1, length: 5} and receives {start: 1, length: 5} in its synthesized repair brief and its ranked_list_window_mismatch finding instead of a non-covering window.`

## 2. `brief.md` Done-criterion 1 names a test-file helper (`runPrep`) instead of the production entry point

- **Evidence:**
  - Draft `brief.md` `## Done-criteria` #1: "Run through content prep (`runPrep` with three rank sites in one city), each planned brief's `ranked_window` contains rank 4 and the three openings are distinct."
  - `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` exports `planRun` and `main`; `runPrep` exists only as a private test helper in `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`.
  - `shapes.md` `## Preflight and validation` (second paragraph): done-criteria state observable results, not test-file helpers/assertions.
- **Exact correction:** Replace `runPrep` in Done-criterion 1 with `prepare-briefs` (`planRun` / content prep):
  > `Run through content prep (prepare-briefs.ts with three rank sites in one city), each planned brief's ranked_window contains rank 4 and the three openings are distinct.`

## 3. `design.md` leaves "the two named tests" / "the two named rewrites" in `prepare-briefs.test.ts` unnamed

- **Evidence:**
  - Draft `design.md` `### Q3: proof` says: "`prepare-briefs.test.ts`: the two named tests rewritten as false expectations, the legacy-peer reservation proof kept with a non-planned or mid-rank page." Draft `design.md` `## Leaf architecture` repeats "the two named rewrites". Neither test title appears anywhere in `brief.md` or `design.md`, forcing an implementer reading only the leaf files to infer which two of the five tests in `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` `describe('ranked window assignment')` are meant.
- **Exact correction:** Name both tests explicitly in `design.md` `## Leaf architecture` (and `### Q3: proof` if mirroring `forks/cover-rule.md` `## Taken`):
  - `"distinct openings, one covering planned window, non-topn briefs carry no window"`
  - `"a legacy peer reserves its printed opening without a recorded window"`
