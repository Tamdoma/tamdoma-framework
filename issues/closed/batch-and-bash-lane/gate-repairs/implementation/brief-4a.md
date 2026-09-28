# Brief 4a: test-verify writing route repairs

## 1. Goal

Give `content-writing-verify` (test-verify `writing` route) its repairs output (plan D1-D5, D10): shared Step 4 epilogue in the SKILL plus finding-to-kind tables in the two writing subroutines.

## 2. Numbered acceptance criteria

1. `test-verify/SKILL.md` Step 4 ends with a repairs epilogue used by every route: on PASS write `repairs: []`, on FAIL record `findings.json` beside the log and run `gate-repairs.ts emit` to write `dirname(outputs.log_path)/repairs.json`, on HALT write nothing. The epilogue states the envelope fields the agent must fill (`gate_handoff_id` from the gate handoff `id`, `blueprint`, route = `handoff.phase`, `output_dir`, verdict).
2. `content-writing-coverage.md` maps a missing/empty/placeholder required section to kind `missing_sections` and `WRITE_TITLE_KEYWORD_MISSING` to kind `violations`, each with the failing unit's `unit_id`, `path`, and `spec_path` derivation from the phase handoff's manifest/assignments refs.
3. `proper-noun-consistency.md` maps its FAIL findings to kind `violations` with the same unit derivation.
4. Both subroutines declare the repairs output (`dirname(outputs.log_path)/repairs.json`) in an `outputs:` block, and findings that name no batch unit are called out as unmappable (blocked, no file).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/test-verify/SKILL.md` (Steps 0-4)
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` and `proper-noun-consistency.md`
- `.claude/skills/_shared/scripts/gate-repairs.ts` (brief-1 output; exact CLI and schema the docs must instruct)
- Pattern to copy: `rendered-variant-review.md` Steps 5-8 (repairs-then-verdict doc shape being superseded only in order, not in precision).

## 4. Change list and needed interfaces

- `.claude/skills/test-verify/SKILL.md`: extend Step 4 only (plus any `produces:`/`outputs:` declaration the file shape requires for the repairs path).
- The two subroutine files: add a mapping table (finding code to kind to items content) plus an `outputs:` declaration; keep every existing threshold and coverage basis byte-identical unless the repairs addition forces a line move.
- CLI form the docs instruct: `bun .claude/skills/_shared/scripts/gate-repairs.ts emit <log_dir>/findings.json <log_dir>/repairs.json`, run after the verdict is final. Units map: `unit_id`/`spec_path` come from the write-content manifest/assignments referenced by the phase handoff; when the live handoff shape carries no manifest ref, derive from the phase handoff's declared unit-spec paths and say so explicitly per subroutine.
- Keep SKILL frontmatter shape valid for `skills:scan` (no new top-level keys beyond what the contract allows).

## 5. Do-not, reasons and exceptions

- Do not change verdict thresholds, sanctions, or coverage bases; reason: judging is a locked exclusion. Exception: none.
- Do not touch foundation/render subroutines (brief 4b), scripts, or tests; reason: other briefs own them. Exception: none.
- Do not invent manifest/handoff fields; reason: the agent must resolve live paths only. Exception: return a mismatch with the live handoff evidence when a derivation is underivable.
- Restated: thresholds frozen, other routes off limits, derivations grounded in live handoff shapes; underivable mappings return as mismatches.

## 6. Ordered steps

1. Read the §3 files and one live writing-phase handoff shape (a fixture or test carrying `phase_handoff_path` content) to ground the unit derivation.
2. Write the SKILL Step 4 epilogue for criterion 1.
3. Write the two subroutine mapping tables and outputs blocks for criteria 2-4.
4. Self-check: run `bun run skills:scan` (SKILL.md touched) and the §7 command.

Advisory size: 3 files, about 12 turns.

## 7. Commands

From `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-repairs` only:

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted check for §6: `bun run skills:scan`.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold by doc content (quote the added epilogue path derivation and each mapping table row in the report) with the scan result pasted. No runnable test exists for prose; brief 7 covers the adapter behavior and brief 8 the live dispatch.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
