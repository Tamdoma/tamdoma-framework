# Brief 2 — blueprint route field and stale-claim fixes

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/substrate-verify-route-u2` (detached, you own it; commit there)

## 1. Goal

`r0-substrate-verify` in the journey-strategy-audit blueprint names `route: substrate-coverage`, and the three stale doc claims that say substrate verification intent is "resolved at execution time" or that `test-verify` stays untouched are rewritten to describe the real registered route (plan D4, D5; brief done-criteria 3 and 4).

## 2. Acceptance criteria

1. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` frontmatter: the `r0-substrate-verify` phase entry (~lines 34-37, currently `name`, `skill: test-verify`, `checkpoint: true`, `scope: substrate-coverage`) gains `route: substrate-coverage` as a new last key on that entry.
2. Line ~188 body bullet (currently "- `test-verify` with `scope: substrate-coverage`. Verifies substrate coverage and integrity before the R0 commitment. Carries the R0 checkpoint (verify-then-approve). No fabricated verifier subroutines are declared; verification intent lives in this body and the skill resolves it at execution time.") is rewritten to state the real contract: the phase runs `test-verify` with `scope: substrate-coverage` on route `substrate-coverage`, delivering the `verify/substrate-coverage` subroutine; it still verifies substrate coverage and integrity before the R0 commitment and carries the R0 checkpoint (verify-then-approve). Keep it to 2-3 sentences, matching neighboring bullet density.
3. Line ~378 gap note (currently "- `test-verify` exists. `report-coverage` now has a real registered verifier subroutine and fixtures for the WHO/Personal Trust parity rule; `substrate-coverage` remains scope-described verification intent. Additional journey-strategy-specific verifier subroutines beyond this parity rule remain a 09s decision.") is rewritten: `report-coverage` keeps its sentence; `substrate-coverage` is now a real registered verifier route (`verify/substrate-coverage` subroutine) for `r0-substrate-verify`; the tail sentence about additional verifier subroutines may stay or be dropped.
4. `.claude/skills/test-audit-journey-strategy/SKILL.md` line ~262 checklist bullet (currently "- [ ] `test-verify` remains untouched for `substrate-coverage` and `report-coverage`.") is rewritten so it no longer claims `substrate-coverage` is untouched/unresolved: `substrate-coverage` is now a registered `test-verify` route owned by the substrate-verify-route work; the remaining truth is that this skill does not itself carry verifier subroutines. One bullet, checklist style preserved.
5. `grep -rn "execution time" .claude/workspaces/strategy/blueprints/journey-strategy-audit.md .claude/skills/test-audit-journey-strategy/SKILL.md` shows no remaining claim that verification intent is resolved at execution time (an unrelated "at execution time" occurrence for shared promotion at blueprint :309 is fine and stays).

## 3. Read-first list

- `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` frontmatter (:1-77), body lines ~185-190 and ~375-380
- `.claude/skills/test-audit-journey-strategy/SKILL.md:250-270`
- Another blueprint with `route:` on a phase for key placement style: `grep -n "route:" .claude/workspaces/strategy/blueprints/journey-strategy-audit.md` (see `report-build` :74 and `promote` :81)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files owned (no other paths): `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`, `.claude/skills/test-audit-journey-strategy/SKILL.md`. No dependency on other units; the `verify/substrate-coverage` subroutine lands from unit 1 but this file only names the route key, so text alone proves nothing at runtime — the injector test (unit 1, lane-level) proves delivery.

Phase entry shape to match (`report-build` / `promote` precedent): `route:` is a sibling key of `name`/`skill`/`scope` at the same indent (two extra spaces under `- name:`).

## 5. Do-not, reasons and exceptions

- Do not touch `test-verify/`, hooks, tests, or any other blueprint/skill file — unit 1 and sibling leaves own them; exception is a revised brief from A.
- Do not reword unrelated bullets or "fix" style — minimal diff; the only sanctioned edits are the four above.
- Do not delete the `checkpoint: true`/`scope: substrate-coverage` keys or reorder the phase entry — `scope` disambiguates test-verify phases for handoff resolution.
- Mismatch return: if a cited line has moved or content differs, return a mismatch with what you found and the smallest correction — do not improvise.

## 6. Ordered steps

1. Edit blueprint frontmatter: add `route: substrate-coverage` to `r0-substrate-verify`. [AC1]
2. Rewrite the :188 bullet. [AC2]
3. Rewrite the :378 gap note. [AC3]
4. Rewrite SKILL.md :262 bullet. [AC4]
5. Run the grep check [AC5] and the Commands section; fix failures only inside owned files.
6. Commit on top of HEAD in your worktree (no `Test-Change` trailer needed — neither file matches the test-file rule).

Advisory size: 2 files, under 12 turns.

## 7. Commands

```bash
AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bash -c 'bun run hooks:parity && bun run contracts:verify'
```

(run from the worktree root)

## 8. Done-when, evidence and report

Done when AC1–AC5 hold and Commands pass. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
