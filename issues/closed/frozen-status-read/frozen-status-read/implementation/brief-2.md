# Sub-brief U2 — wrapper SKILL.md and runbook prose for direct-mode status

Worktree: /home/ivan/.akrogon/worktrees/framework/frozen-status-read-u2

## 1. Goal

Implement plan decision D7: the four frozen-lane wrappers name `--mode direct` when drafting their status refresh handoff, the three decommission wrappers tell the agent how to treat a refresh failure, and the runbook's frozen-network paragraph says status and shutdown run in direct mode.

## 2. Acceptance criteria

1. Each of `admin-satellite-status`, `admin-satellite-decommission`, `admin-satellite-decommission-stage2`, `admin-satellite-decommission-abort` SKILL.md contains the literal `--mode direct` in its handoff-draft instruction (criterion 5's wrapper assertion reads the file text).
2. The three decommission wrappers additionally state: run the status refresh after the teardown result; report a refresh failure as its own failure carrying the reported code; keep the committed teardown outcome; never repeat teardown on a refresh-only failure.
3. `.claude/workspaces/seo/satellite-network/runbook.md` (frozen-network paragraph near line 91) says status and shutdown run on frozen networks in direct mode.
4. Style matches each file's existing instruction voice; no frontmatter keys change; no file outside the five listed is edited.

## 3. Read-first list

- `.claude/skills/admin-satellite-status/SKILL.md`
- `.claude/skills/admin-satellite-decommission/SKILL.md`
- `.claude/skills/admin-satellite-decommission-stage2/SKILL.md`
- `.claude/skills/admin-satellite-decommission-abort/SKILL.md`
- `.claude/workspaces/seo/satellite-network/runbook.md` (~line 91, frozen-network paragraph)
- `.claude/hooks/infrastructure/handoff-resolver.ts` (only to confirm the command name used in the existing draft line)
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Each wrapper's draft line currently names `handoff-resolver.ts` for a handoff; amend it to draft with `--mode direct` (exact existing wording varies per file — keep the sentence and add the mode). In the three decommission wrappers, add the refresh-failure guidance as one or two sentences near the status-refresh step, matching each file's terse style.

Owned paths: only the five files above. Shared test resource: none. Must land first: nothing (wave 1).

## 5. Do-not, reasons and exceptions

- Do not edit code, schemas, tests or any other file — prose only; exception: none.
- Do not change handoff field names, modes other than the draft line, or SKILL frontmatter — wrappers stay valid under the existing validator; exception: none.
- Do not claim status runs blueprint mode — the whole point is `--mode direct`.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. `admin-satellite-status/SKILL.md` — draft line gains `--mode direct`. Criterion 5 partial.
2. The three decommission wrappers — same line change plus refresh-failure guidance.
3. `runbook.md` frozen paragraph.
4. Run the wrapper assertion: `bun test ./.claude/hooks/tests/frozen-status-admission.test.ts` — all four cases must pass.

Advisory size: 5 files, ~20 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/frozen-status-admission.test.ts` — all cases green, including `each frozen-lane wrapper drafts with --mode direct`.

Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

All acceptance criteria met with `check <label>: <exit>` citation; commit as one commit `docs(satellite): direct-mode status for frozen networks` (or similar) on the worktree's detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
