# Brief 7: wrapper/hooks tests and v2-resume negatives

## 1. Goal

Remove v1 cases from the wrapper and handoff-schema tests and rewrite
`v2-resume.test.ts` as the unknown-blueprint/phase negative suite. Plan
decisions D2, D15; checklist C6.3, C6.4, C6.7.

## 2. Numbered acceptance criteria

1. `hooks/tests/orchestrator-wrapper.test.ts`: the phase, Astro,
   wrapper-class, manifest and phase-map cases removed (about lines
   100, 137, 164, 198, 305, 337, 347, 398, 418, 431, 457, 468, 510),
   the `wrapper` fixture and `SATELLITE_BLUEPRINT` /
   `SATELLITE_INPUT_MAP` constants dropped, imports trimmed to the
   kept resolvers. Kept: image/ia/content-weave resolver cases and the
   README / subroutine / producer doc pins.
2. `hooks/tests/validate-handoff-schema.test.ts`: dev-anonymize-dom
   rows (~1734, 1783-1786, 2633-2636, 4394-4396) and content
   per-site/dry-run rows (~1851, 1854, 1856, 4505-4506) removed; any
   count assertions derived from these tables updated exactly.
3. `satellite-network/test/v2-resume.test.ts` rewritten to three
   negative tests: a v1 phase id (`per-site-build`) does not resolve
   through `resolveCanonicalPhaseTarget`; selecting blueprint
   `satellite-network` fails with byte-identical
   `BLUEPRINT_UNAVAILABLE` text as a gibberish name via
   `enter-blueprint.ts` (or `enterBlueprintChecked` with the same
   message path); the resume SKILL text offers no force-reset mode and
   no `--from-phase`. The `git show` base-manifest reads and wrapper
   usage are gone.
4. Changed-tests command green.

## 3. Read-first list

- `plan.md` in the leaf folder (binding contract)
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` (case inventory)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (rows above)
- `.claude/workspaces/seo/satellite-network/test/v2-resume.test.ts`
- `.claude/workflow/scripts/enter-blueprint.ts` and
  `hook-state-checkpoint.ts` `enterBlueprintChecked`
  (`BLUEPRINT_UNAVAILABLE: could not read phases for blueprint "<name>"`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing spawn-based CLI tests in
  `hooks/tests/republish.test.ts` for driving `enter-blueprint.ts`.

## 4. Change list and needed interfaces

- Edit the three test files. No production code changes.
- `resolveCanonicalPhaseTarget({ phaseName: 'per-site-build',
  skillName: 'dev-build-astro' })` must yield `unresolved` once the
  manifest is gone (brief 1 deletes it; this brief only asserts).
- The resume SKILL assertion reads
  `.claude/skills/admin-satellite-resume/SKILL.md` and asserts absence
  of force-reset/`--from-phase` offerings (brief 1 rewrites it).
- Chunks that must land first: none (assertions target post-leaf
  state; B runs the full suite after all units land). Owned paths:
  the three files. Shared test resource: the changed-tests command
  only. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not change kept-resolver behavior or production files: tests
  only.
- Do not weaken assertions to make them pass; each removed case must
  be a v1 case, each kept case byte-identical in expectation.
- Do not touch other briefs' files.
- Mismatch rule: on a plan/code conflict, return a mismatch with the
  conflict, actual code, and smallest brief correction. Exception: a
  revised brief from B.
- Reasons restated: production edits here would collide with briefs 1
  and 3; weakened assertions hide regressions; scope changes need B.
  Exception: revised brief.

## 6. Ordered steps

1. `bun install` (criterion 4 setup).
2. Trim the wrapper test (criterion 1).
3. Trim the handoff-schema test rows + counts (criterion 2).
4. Rewrite v2-resume.test.ts (criterion 3); show the negatives fail on
   pre-leaf state reasoning and pass on the edited state where
   locally provable.
5. Section 7 command (criterion 4).

Advisory: about 3 files, under 24 turns.

## 7. Commands

From the worktree root:

```bash
export AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted results. Commit only this
chunk and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
