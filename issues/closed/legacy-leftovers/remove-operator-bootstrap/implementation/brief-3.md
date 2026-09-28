# Brief U3: runbook, handoff rows, pin counts, regenerate coverage and checksums

## 1. Goal

Remove the runbook sentences and handoff rows, fix the hardcoded live pin counts, and regenerate coverage plus checksums. Plan D4, D5, D6, D7 and IN1. Prerequisite: U1 landed (skill tree gone).

## 2. Numbered acceptance criteria

- C1: `runbook.md` no longer names the skill; the Prerequisites bullet (line 14) and the Status Refresh pre-invoke paragraph (line 60) are gone, the section head and deterministic-report sentence stay. Verify: `grep -n` for the name returns nothing in that file.
- C2: `validate-handoff-schema.test.ts` no longer names the skill (seven rows deleted). Verify: `grep -n` returns nothing in that file.
- C3: `skill-effort-pins.test.ts` expects 86 pins and `{ high: 6, low: 10, medium: 70 }`. Verify: read the two lines.
- C4: `context-loading-coverage.md` has no bootstrap row (regenerated, not hand-edited). Verify: `grep -c` returns 0.
- C5: `checksums.json` was regenerated after all hook-tree edits and the handoff-test hash matches. Verify: generator output plus `sha256sum` comparison.
- C6: The changed-test command in section 7 passes in this worktree.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/legacy-leftovers/remove-operator-bootstrap/plan.md` (D4, D5, D6, D7, IN1)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workspaces/seo/satellite-network/runbook.md` lines 8-16 (Prerequisites) and 56-62 (Status Refresh)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` lines 4328-4338 (7 rows at 4330-4336)
- `.claude/hooks/tests/skill-effort-pins.test.ts` lines 100-107 (`toBe(87)`, `{ high: 6, low: 10, medium: 71 }`)
- Pattern to copy: neighboring `LEAF_DECLARED_INPUTS` rows and the generated coverage table shape; regenerations run via the repo scripts below, never by hand.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `.claude/workspaces/seo/satellite-network/runbook.md`: delete line 14 (`- Operator design system: prepared by ...` bullet) and line 60 (the `Before each status-report invocation, ...` paragraph). Keep `## Status Refresh` head and the `` `cast-satellite-status-report` remains deterministic when called directly. `` sentence.
- `.claude/hooks/tests/validate-handoff-schema.test.ts`: delete the seven `{ skill: 'admin-bootstrap-operator-ds', ... }` rows (lines 4330-4336).
- `.claude/hooks/tests/skill-effort-pins.test.ts`: `expect(pins.length).toBe(87)` to `toBe(86)`; `{ high: 6, low: 10, medium: 71 }` to `medium: 70`. The deleted skill pins `effort: medium`, verified from its SKILL.md frontmatter.
- `.claude/hooks/tests/context-loading-coverage.md`: regenerate with `bun run hooks:verify-libraries` (runs `scan-context-loading.ts`, which sorts and rewrites the file). Never hand-edit.
- `.claude/hooks/checksums.json`: regenerate LAST with `bun .claude/hooks/scripts/generate-checksums.ts`. Walk-order noise on untouched entries is expected; verify only the touched hash (C5).

Prerequisite that must land first: U1 (skill tree deleted), because coverage regeneration and the pin counts observe the live skill tree. Consumed output: none beyond the landed deletion. No interfaces needed.

## 5. Do-not, reasons and exceptions

- Do not hand-edit `context-loading-coverage.md` or `checksums.json`. Reason: both are generator output; hand edits drift from the generators. Exception: none, use the two commands in section 4.
- Do not touch `skill-dependencies.yaml`. Reason: it is generated, has zero bootstrap entries, and the deleted skill produces no input keys. Exception: return a mismatch with evidence if `contracts:verify` says otherwise.
- Do not touch U1/U2 files (skill tree, reference index, blueprint script, coordination fixture). Reason: overlapping edits break the cherry-pick. Exception: none.
- Do not run the full suite or any test beyond section 7. Reason: the full suite belongs to B after all units land. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.

Restated: generated files regenerate through their scripts; the deps yaml stays put unless contracts output proves otherwise; other units' files are off limits; only the section 7 command runs here; scope changes come back as a mismatch unless B revises this brief.

## 6. Ordered steps

1. Confirm red (C1-C4): the three `grep -n "admin-bootstrap-operator-ds"` calls (runbook, handoff test, coverage) print matches; effort pins read 87/71.
2. Edit (C1): runbook, delete the line-14 bullet and line-60 paragraph.
3. Edit (C2): handoff test, delete the seven rows.
4. Edit (C3): effort pins, 87 to 86 and medium 71 to 70.
5. Regenerate (C4): `bun run hooks:verify-libraries`; confirm PASS output and `grep -c "admin-bootstrap-operator-ds" .claude/hooks/tests/context-loading-coverage.md` prints 0.
6. Regenerate (C5): `bun .claude/hooks/scripts/generate-checksums.ts`; then compare `sha256sum .claude/hooks/tests/validate-handoff-schema.test.ts` against the `tests/validate-handoff-schema.test.ts` value in `checksums.json`.
7. Run the section 7 command (C6). If it fails resolving a module, run `bun install` once, then retry.
8. Commit only owned paths: `git add` the five files and `git commit -m "remove-operator-bootstrap-u3: runbook, handoff rows, pin counts, regen coverage and checksums"`. Return the commit ID.

Advisory size: 5 files, under 20 turns.

## 7. Commands

Only this, with the exact base value:

```bash
export AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when all three name greps are empty, pin counts read 86/70, both generators ran with the coverage PASS line and matching touched hash, the section 7 command passes, and the chunk is committed. Paste the before/after greps, both generator outputs, the hash comparison, and the test command output. If the section 7 command fails on files outside section 4, paste the failure and report it as a limitation instead of repairing it.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
