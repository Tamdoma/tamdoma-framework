# Brief 2: name-derived phase indexes and counts (unit U3, wave 1)

## 1. Goal

Make tests and scripts that pin real blueprint phase indexes or phase counts derive them from phase names. Then inserting a phase in LBW, NBW, ECOM, landing, pitch or satellite-network-v2 needs no hand-edited index or count. This covers plan decision D11 (phase part) and IN1. The blueprints themselves stay unchanged in this unit.

## 2. Numbered acceptance criteria

1. **Red before.** In a scratch edit of your worktree, insert the four new phases into the six blueprints' frontmatter phase lists. Do not commit this edit. Each entry is `skill: write-review-copy`, `checkpoint: false`, `route: <lane>`:
   - `content-writing-review` (route `website`) after `content-writing-finalize` in LBW, NBW and ECOM
   - `copy-review` (route `landing`) after `copy-execution` in landing
   - `pitch-copy-review` (route `pitch`) after `pitch-copy` in pitch
   - `content-review` (route `satellite`) after `content-finalize` in satellite-network-v2

   Then run the candidate tests and record which fail because of a shifted index or count. The skill not existing may cause other failures; ignore those and note them.
2. **Green after.** Every index/count failure from step 1 is fixed by name derivation. With the scratch insertion still applied, those tests pass. Then revert the blueprint edits, and they still pass on the unchanged blueprints.
3. Literal indexes that do not equal the real index, because they already rely on the validate-phase-sequence name remap, stay as they are.
4. No new shared helper module. Use a file-local lambda over `parseBlueprintPhases(<blueprint name>)` from `.claude/hooks/infrastructure/phase-actor.ts:336`, the existing pattern at `.claude/hooks/tests/analytics-config-contracts.test.ts:185`:
   `const phaseIndex = (name: string): number => phases.findIndex((phase) => phase?.name === name);`

## 3. Read-first list

Candidates found by survey. Confirm each by the step-1 experiment.
- `.claude/hooks/tests/phase-actor.test.ts`
  - `:102 expect(phases.length, 'Phase count').toBe(49)` (LBW)
  - `:281 ...toBe(37)` (landing)
  - Replace each with a name-based assertion, or remove it when a relative placement assertion already covers it.
- `.claude/hooks/tests/hook-state.test.ts:312` `current_phase_index: 48` paired with `.toBe(49)`, and `:331/:339` `50`/`toBe(51)` (LBW)
- `.claude/hooks/tests/refine-writer-sync-gate.test.ts:21,33` `13` (landing mockups-refine)
- `.claude/hooks/tests/user-phase-gate.test.ts:158` `31` (landing deployment-prep)
- `.claude/hooks/tests/manual-gate-entry.test.ts:364` `toBe(12)` (satellite network-human-gate)
- `.claude/hooks/tests/resolve-gate.test.ts:102,328` and about 15 `phaseIndex: 12` between 303 and 501 (satellite)
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts:300` `phases.slice(12)`. Derive the start from `network-human-gate`. Only this line belongs to you. The phase-name lists in this file are U4's.
- `.claude/workflow/scripts/run-variant-count-proofs.ts:250,257` `12` (LBW mockups-prep)
- `.claude/workflow/scripts/run-lookup-tools-proof.ts:151` `33`
- Candidates the survey judged unaffected, which need no change unless step 1 shows red: `parallel-with-phase-flow.test.ts`, `validate-parallel-execution.test.ts`, `selection-import.test.ts`, `selection-fields.test.ts`, `validate-handoff-schema.test.ts:2963`, `client-voice-spine.test.ts:243`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: exactly the files listed in section 3 that step 1 proves affected. This unit has no prerequisite and no shared test resource.

Each change replaces a literal index with `phaseIndex('<phase-name>')`, or a literal count with an assertion that does not depend on the total. Fixture snapshots that embed an index use the derived value.

## 5. Do-not, reasons and exceptions

- Do not commit blueprint edits. Unit U4 owns the blueprints. The insertion here is only a probe. Exception: none.
- Do not change an expectation's meaning. Only replace how the number is obtained. The rule is to change an assertion only with a cited source, and the source here is plan criterion 6: "Adding or removing a pinned skill or phase needs no hand-edited ... phase index." Exception: a stale literal that is already wrong. Leave those alone (criterion 3).
- Do not touch the phase-name lists in `test-satellite-network-blueprint.ts`, the satellite replay scripts or the pin test. Those belong to U4 and U2. Exception: none.
- If a literal cannot be derived because a synthetic blueprint is in use, leave it and report it.

These exclusions keep this unit disjoint from U2 and U4 and keep each test's meaning. The exceptions are stale literals, which stay, and synthetic blueprints, which are reported.

## 6. Ordered steps

1. Apply the scratch insertion. Run the candidate tests one file at a time with `bun test --isolate <file>`, and run the two scripts with `bun <script>` if they are runnable offline. Paste the red output.
2. Convert each failing literal.
3. Rerun with the insertion applied (green), then `git checkout -- .claude/workspaces` and rerun (green).
4. Commit with the message `test: derive blueprint phase indexes from phase names (U3)`. Add one `Test-Change: <path> plan criterion 6 (no hand-edited phase index); index now derived by name, expectation unchanged` trailer per changed file under `.claude/hooks/tests/`. Add no co-author line.

Advisory size: about 9 files and under 40 turns.

## 7. Commands

```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test --isolate <each changed test file>
```

## 8. Done-when, evidence and report

Paste the red evidence from the probe and the green evidence in both states. One commit with trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
