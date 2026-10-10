# Brief — U7 Re-entry clearing, blueprint prose, test wiring

You are a worker inside the implement-issue delegated mode, part of leaf
`selection-active-set` in repo `framework` (akrogon system). Your unit is U7:
clear the selection record on blueprint re-entry, document the selection
machine in the blueprint, and wire the new hook tests into the selftest run.
The plan you implement lives at
`issues/open/phase-outcomes/selection-active-set/plan.md` (unit U7, decisions
D2, D5, D9) and `design.md` rows S1-S4. Waves 1 and 2 already landed; your
worktree branch contains them.

## 1. Goal and acceptance criteria

- [ ] blueprint re-entry clears `selected_artifact_path`,
      `selected_artifact_hash`, and `selection_log` from state.md while keeping
      the route fields it already manages (acceptance: blueprint re-entry
      clears the selection).
- [ ] `local-business-website.md` documents the selection machine once: the
      `select` script, the single-writer rule, free mockup count, and the
      import command with its dependency-closure semantics (acceptance:
      blueprint SKILL documents the selection machine).
- [ ] `hooks:selftest` (`bun test --isolate ./.claude/hooks/tests`) already
      exists in package.json — verify it is present and the suite covers the
      wave-1/2 `selection-fields.test.ts` and `selection-import.test.ts`.
- [ ] Doc polish deferred from waves 1-2 that U7 owns: `variant-assembler.md`
      should not imply coverage owns per-file existence (it just calls
      run-coverage); `check-review-evidence` docstrings stay accurate after
      the nested-artifact path fix (already landed).

## 2. In-scope files and modules

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (managedFields near
  lines 761-777; add `selected_artifact_path`, `selected_artifact_hash`,
  `selection_log` to the cleared set)
- `.claude/hooks/tests/phase-advance-replays.test.ts` (extend so a blueprint
  re-entry scenario shows the selection fields cleared)
- `.claude/workflow/blueprints/local-business-website.md` (selection machine
  prose; read the existing "Mockups" / review sections first)
- `package.json` (the `hooks:selftest` script line)
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`
  (one-line wording fix if it still says coverage verifies mockups exist —
  coverage only embeds resolved artifacts; readiness comes from
  `_variant-assignments.yaml`)

Do not touch: checksums.json (lane already regenerated), select-mockup.ts,
active-set.ts, validate-selection-fields.ts, pairing.ts, stage-publish-set.ts,
generate-gallery.ts, check-review-evidence.ts, state-workspace.schema.yaml.

## 3. Required reading

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` lines ~740-800 —
  the checkpoint field-management block.
- `.claude/hooks/tests/phase-advance-replays.test.ts` — replay harness and how
  it drives checkpoint transitions.
- `.claude/workflow/blueprints/local-business-website.md` — find the mockup /
  review / publish sections; the blueprint is prose consumed by operators.
- `.claude/workflow/scripts/select-mockup.ts` and
  `.claude/skills/_shared/scripts/active-set.ts` — the writer and reader you
  are documenting; match their real CLI (subcommands `select`, `import`,
  `--variants-dir`, `--artifact`, `--assignment`, `--source`, `--handoff`,
  `--state`, `--json`).
- `.claude/workflow/schemas/state-workspace.schema.yaml` and
  `.claude/workflow/scripts/state/workspace-state-template.md` — the field
  names to use in prose.

## 4. Constraints and style rules

- `hook-state-checkpoint.ts`: add the three field names to the managedFields
  collection for blueprint re-entry. Follow existing ordering style; no new
  helper functions.
- `phase-advance-replays.test.ts`: extend an existing replay scenario or add a
  sibling test asserting that after re-entry the three selection keys are
  absent from state.md frontmatter while `branches`/tuple fields survive.
  The test file is a hook test — keep the file's describe/it or custom-runner
  style.
- Blueprint prose: concise operator-facing text; present-tense; no
  code-block padding beyond short command examples. Mention `import` records
  `source: 'imported'` and refuses paths already under the variants dir.

- Follow existing formatting (2-space indents in yaml/md, repo's md style).

## 5. Relevant examples

- managedFields pattern (hook-state-checkpoint.ts ~761): fields listed as
  string keys that the checkpoint clears on re-entry.
- package.json already has `"hooks:parity"` etc. — match the naming.
- selection CLI (select-mockup.ts): `bun select-mockup.ts select --variants-dir
  <dir> --artifact <rel-path> --assignment <name> --handoff <json> --state <state.md>`.

## 6. Verification steps

1. `bun install` (worktree node_modules)
2. `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts` —
   green, including the new clearing assertion.
3. `bun run hooks:parity` and `bun run contracts:verify` — zero failures
   (contracts warnings on unrelated skills are pre-existing).
4. `bun run hooks:selftest` — the new script runs the hook test suite; total
   suite failures should be zero except the known-failing
   `PAIRING_UNMATCHED_FILE` variant-100 baseline IF it still fails on this
   tree (record actual result; do not fix unrelated failures).
5. `bun --bun tsc --noEmit` is not a repo script; instead run
   `bun run hooks:typecheck` if present, else skip.

## 7. Out of scope

- select-mockup.ts / active-set.ts internals (waves 1-2 shipped)
- Any checksum regeneration (done on the lane)
- Sibling leaves' files: lens-review-hub-publish, variant-count-and-briefs
  scope
- New error codes or schema fields

## 8. Return payload

Return ONLY: `DONE` or `DONE_WITH_CONCERNS`/`BLOCKED`/`NEEDS_CONTEXT`, the
commit hash, files changed (one per line), verification output (commands +
pass/fail), and any concerns. Do not paste file contents.
