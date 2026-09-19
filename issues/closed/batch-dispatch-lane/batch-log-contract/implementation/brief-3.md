# Brief 3: batch skill log format + DONE collision test

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-log-contract

## 1. Goal

Implement plan decision D4 and the pretool-skill half of D7 for leaf `batch-log-contract`: the three batch worker skills write logs with the `skill-log-template.md` frontmatter and Summary/Coverage contract, and the complete fixture log is proven rejected by the DONE collision check.

## 2. Acceptance criteria

1. `.claude/skills/write-batch/SKILL.md`, `arch-template-build-batch/SKILL.md`, `design-compose-batch/SKILL.md` log sections use the template's frontmatter field names `skill`, `task`, `started`, `completed`, `status`, `result`, `written`, `failed`, `warnings` with semantics `status: success|partial|failed`, `result: DONE|PARTIAL|FAILED`, residue Coverage ⇒ partial/PARTIAL. `task:` is `batch <batch_id>` (N6).
2. The log body keeps `Route: whole-skill` before `## Summary` (all three skills have no `subroutines/` dir, so whole-skill is valid under `validate-log-route.ts`) and `## Summary` ends with `Coverage: complete` or `Coverage: residue: <obligation>` as its last non-empty line. Per-unit written/failed detail stays in the body.
3. The reply contract gains the `Coverage:` line and `PARTIAL`/`FAILED` results, matching `_template/SKILL.md:300-307` (`DONE|PARTIAL|FAILED`, `Log:`, `Coverage:` final line).
4. `pretool-skill.test.ts` gains a case proving the complete fixture log `.claude/hooks/tests/fixtures/batch-logs/complete.md` (written by brief 1; verify it exists, and if absent create it per its spec: status success, result DONE, Route + Summary + Coverage: complete) is rejected by the DONE collision check — exit 2 with `[tamdoma][BLOCK][log-collision]` — reusing `writeHandoffWithDeliverableDir` + `writeResumeState` and copying the fixture to the handoff's declared `log_path` in the temp root (N4).
5. `bun run hooks:parity`, `bun run contracts:verify`, and `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` pass; no other SKILL.md content changes.

## 3. Read-first list

- `.claude/workflow/templates/skill-log-template.md` lines 2-10 — field names and semantics.
- `.claude/skills/_template/SKILL.md` lines 299-307 — reply contract with Coverage line.
- `.claude/hooks/validation/validate-log-route.ts` — Route-before-Summary and Coverage-last-line requirements.
- `.claude/skills/write-batch/SKILL.md` lines 55-80 — current log format block (the other two skills carry the identical block at lines 40-65).
- `.claude/hooks/tests/pretool-skill.test.ts` — `writeHandoffWithDeliverableDir`, `writeResumeState`, existing log-collision tests at lines 379-421.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Three SKILL.md files: replace the `Log format:` code block and the reply block; nothing else in the files changes.
- `.claude/hooks/tests/pretool-skill.test.ts`: one new test beside the existing log-collision tests.
- Fixture dependency: `.claude/hooks/tests/fixtures/batch-logs/complete.md` from brief 1.

## 5. Do-not, reasons and exceptions

- Do not change the two-turn read/write protocol, the HALT contract, or any non-log section of the SKILL.md files — out of scope.
- Do not invent new frontmatter fields — the template's names are locked (design R3).
- Do not mark a failed batch `Coverage: residue:` — failed units are residue only when some units were written; a fully failed batch is `status: failed`, `result: FAILED`, `Coverage: complete` per the fixture semantics.
- Do not touch generators, hook state, or posttool-read — other briefs own them.
- A conflicting requirement, wrong interface, or scale problem is a mismatch: return it with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

Advisory size: about 4 files, under 20 turns.

1. Write the new `pretool-skill.test.ts` collision case; run `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` — expect green only after fixture exists (it should already; verify).
2. Edit the three SKILL.md log sections; keep the diff minimal.
3. Run the section-7 command.

## 7. Commands

```text
bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts
AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All criteria green with pasted outputs; SKILL.md diffs limited to the log/reply sections.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
