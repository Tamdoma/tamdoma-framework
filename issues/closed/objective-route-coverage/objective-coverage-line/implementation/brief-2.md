# Sub-brief 2: Coverage line — contract docs and templates

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/objective-coverage-line`. All paths below are relative to it. Unit 1 (code + tests) has already landed; the validator and consumers are live.

## 1. Goal

State the Coverage line contract in the two contract documents and carry the line through the four template/procedure files (plan D1, D2, D7).

## 2. Numbered acceptance criteria

1. `.claude/workflow/skill-shape-contract.md`:
   - Local Planning Bounds (`:118`): one added sentence — when the resolved route carries entries, `handoff.objective` is scoping context and creates no execution obligation.
   - New `### Execution Log Coverage Line` section immediately after `### Execution Log Route Line` (`:166-175`), with frozen anchor `<a id="execution-log-coverage-line"></a>` and the anchor id appended to the Citation Anchors list (`:210`). The section states: every log carrying a `Route:` line ends its `## Summary` section with exactly one `Coverage:` line as the last non-empty line, `Coverage: complete` or `Coverage: residue: <obligation>[; <obligation>]` naming each objective obligation the route did not execute; the returned summary ends with the same line; a residue log carries `status: partial` and `result: PARTIAL`, is not DONE evidence, and does not advance the phase; reconciliation stays with the dispatching layer; enforced at write time by `.claude/hooks/validation/validate-log-route.ts`.
   - The exact-route-execution paragraph (`:90` region) is byte-identical before and after.
2. `.claude/workflow/orchestrator/invoke-contract.md`:
   - Route-selection paragraph (`:50`): add the objective-status sentence (scoping context, no execution obligation when the resolved route carries entries).
   - Step 7 (`:184-190`): state the Coverage line shape, that the returned summary ends with it, that a residue run returns `PARTIAL` with `status: partial`/`result: PARTIAL` in the log, and that a residue log is not DONE evidence and does not advance the phase.
3. `.claude/workflow/templates/skill-log-template.md`: `Coverage: complete | residue: <obligation>[; <obligation>]` as the last line of the `## Summary` section; a comment tying residue to `status: partial`/`result: PARTIAL` on the frontmatter lines.
4. `.claude/skills/_shared/subroutines/logging/execution-log.md`: a `## Required Coverage Line` block after `## Required Route Line` (`:39`) describing the same contract, and a one-line addition to the Summary section description (`### Summary`, `:47`) that the section ends with the Coverage line.
5. `.claude/skills/_shared/common-boilerplate.md`: a `**Required Coverage Line (end of ## Summary):**` block after the Route block (`:187`); a checklist item under Log (`:221`); a clause on the `result` field (`:181`) that residue ⇒ `PARTIAL`.
6. `.claude/skills/_template/SKILL.md`: the Return Format block (`:298-306`) gains `Coverage: <complete | residue: ...>` as the final line of the returned summary, and states a residue run returns `PARTIAL` instead of `DONE`.
7. `bun run contracts:verify` and `bun run skills:scan` exit 0.

## 3. Read-first list

- `issues/open/objective-route-coverage/objective-coverage-line/plan.md` in the registered checkout `/home/ivan/Work/infra/tamdoma/framework` — D1, D2, D7.
- `.claude/workflow/skill-shape-contract.md:85-120,160-212` — Local Planning Bounds, Route line section, Citation Anchors.
- `.claude/workflow/orchestrator/invoke-contract.md:45-55,180-195` — route selection, Step 7.
- `.claude/workflow/templates/skill-log-template.md` — whole file.
- `.claude/skills/_shared/subroutines/logging/execution-log.md:30-60`, `.claude/skills/_shared/common-boilerplate.md:155-225`, `.claude/skills/_template/SKILL.md:290-310`.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Six markdown files, prose-only edits. The Coverage grammar is fixed: `Coverage: complete` or `Coverage: residue: <obligation>[; <obligation>]`, exactly one line, last non-empty line of `## Summary`. Return format: `<DONE|PARTIAL>\nLog: <path>\nCoverage: <same value>`.

## 5. Do-not, reasons and exceptions

- Do not change the exact-route-execution wording at `skill-shape-contract.md:90` — criterion 6 pins it; exception: none.
- Do not touch hook `.ts` files or tests — unit 1 owns them; exception: none.
- Do not edit `test-verify/SKILL.md` or other skills' SKILL.md files — sibling-leaf scope; exception: none.
- Do not remove or rename existing anchors — frozen; exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B authorizing that change.

Reasons restated: pinned wording, unit boundaries, sibling-leaf scope, frozen anchors; the only exception is a revised brief from B.

## 6. Ordered steps

1. `skill-shape-contract.md` edits (criterion 1).
2. `invoke-contract.md` edits (criterion 2).
3. `skill-log-template.md`, `execution-log.md`, `common-boilerplate.md`, `_template/SKILL.md` (criteria 3-6).
4. Run the section-7 commands; diff-check the `:90` paragraph is unchanged.

Advisory size: about 6 files, under 25 turns.

## 7. Commands

```bash
export AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun run skills:scan
git diff $AKROGON_BASE..HEAD -- .claude/workflow/skill-shape-contract.md | grep -n "mandatory ordered execution list" || true
```

Run from the worktree root. The last command confirms the pinned paragraph is untouched (no diff hunk contains it).

## 8. Done-when, evidence and report

All criteria verified with pasted command output. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
