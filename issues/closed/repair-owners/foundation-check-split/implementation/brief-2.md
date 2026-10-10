# Brief-2: skill and orchestrator docs (U2, wave 1)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/foundation-check-split-u2

## 1. Goal

Implement plan D2, D4, D7, D8 and D11 in skill, subroutine and orchestrator
docs: split test-verify routes, new-phase mapping rows, the apply-change
`repair` input, and the direct-dispatch component repair lane.

## 2. Numbered acceptance criteria

1. test-verify SKILL.md `routes:` gains `foundation-data:
   [verify/content-extraction-coverage]` and `foundation-component:
   [verify/component-coverage]` plus a one-line legacy note on `foundation`;
   the `foundation` entry itself is byte-identical.
2. component-coverage.md gains a mapping row for phase
   `development-foundation-component-verify` emitting kind `component` with
   D4 fields (`unit_id` identifier, project-relative `path`, `items[0]`
   missing behavior, rest facts, passthrough `identifier`,
   `missing_behavior`, `facts`; findings `output_dir` is the Astro project
   root). The old-route row is unchanged.
3. content-extraction-coverage.md gains a mapping row for phase
   `development-foundation-data-verify` with the D8 producer-naming rule for
   script pages with no unit. The old-route row is unchanged.
4. targeted/apply-change.md manifest gains one optional object input `repair:
   {kind, path, identifier, missing_behavior, facts}`, and the doc reads it.
   The input goes on the subroutine manifest, never the skill manifest.
5. parallel.md repair lane documents the component lane: resolve the run dir
   with `gate-repairs.ts run-dir` for the component gate handoff, read only
   that run's repairs.json, build a direct apply-change handoff (skill
   dev-build-astro, route apply-change, inputs output_path/project_name/
   repair), never batch-lane.
6. `bun run contracts:verify` is green (run `bun run generate:deps` first if
   it reports stale skill deps).

## 3. Read-first list

- This skill folder's `ponytail.md` (at
  /home/ivan/.pi/agent/skills/implement-issue/ponytail.md).
- `.claude/skills/test-verify/SKILL.md` routes map and Step 4 Repairs epilogue.
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md` and
  `content-extraction-coverage.md` (copy the existing per-route table rows).
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`
  (copy the `component_map` object-input entry for the `repair` input).
- `.claude/workflow/orchestrator/parallel.md` repair lane section.
- Plan D2/D4/D7/D8/D11 in
  /home/ivan/Work/infra/tamdoma/framework/issues/open/repair-owners/foundation-check-split/plan.md.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- `.claude/skills/test-verify/SKILL.md`: criterion 1.
- `component-coverage.md`: criterion 2. `content-extraction-coverage.md`:
  criterion 3.
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`:
  criterion 4.
- `.claude/workflow/orchestrator/parallel.md`: criterion 5.
- `.claude/workflow/orchestrator/verification.md`: only if `grep -n
  foundation` shows it names the foundation phase; otherwise untouched.
- Generated skill-deps file: only if contracts:verify reports stale.
- Chunks that must land first: none. Paths owned: the files above. Shared
  test resource: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not edit any `.ts` file or test: sibling units own code, and doc edits
  must not drift from their contracts. Exception: a revised brief from A.
- Do not edit blueprints: U4 owns them. Exception: a revised brief from A.
- Do not reword old-route rows or the `foundation` route entry: unsplit
  blueprints must read identical docs. Exception: a revised brief from A.
- Do not change scope or an interface on a conflict; return a mismatch with
  evidence to the plan author. Exception: a revised brief from A authorizing
  that change.
- Restated: code, blueprints and old-route text stay untouched because
  siblings and live blueprints depend on them; conflicts come back as
  mismatches unless A revises this brief.

## 6. Ordered steps

1. Read the five owned docs plus the plan decisions (criteria 1-5).
2. Grep verification.md for `foundation`; note in/out of scope.
3. Edit SKILL.md routes, both subroutine tables, apply-change.md, parallel.md.
4. Run `bun run contracts:verify`; if it reports stale skill deps, run `bun
   run generate:deps` once and rerun (criterion 6).
5. Run the section 7 command.
6. Commit only owned files (no Test-Change trailer: no test file touched).
7. Fill the section 8 report and return the commit ID.

Advisory size: about 6 files, under 24 turns.

## 7. Commands

```bash
export AKROGON_BASE=9d839dc0bb0b022437788e26c9576845851eb1f7
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Run nothing else: no criterion proofs, no other checks.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, the section 7 command is green, and one commit
is returned. No trailer (no test file changed).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
