# Worker brief 2 — U2 SKILL.md step 7 close command (leaf homepage-zero-close)

Worktree: `/home/ivan/.akrogon/worktrees/framework/homepage-zero-close-u2`, created by A at commit `9bb4fb9fbe900230a04cb0ff43dfc5869449a31f` (leaf HEAD at wave start). Path this unit owns: `.claude/skills/design-satellite-homepage/SKILL.md`. No shared test resource; no prerequisite (wave 1).

## 1. Goal

Plan decision D4 of `plan.md` (in the leaf folder — read it first): SKILL.md step 7 names only the advance-phase close. The `enter-blueprint ... --at network-build` bypass branch is deleted. Implements brief done-criterion 3.

## 2. Numbered acceptance criteria

1. `.claude/skills/design-satellite-homepage/SKILL.md` step 7 is one unconditional close instruction: close the phase with `bun .claude/workflow/scripts/advance-phase.ts --from network-homepage-design --manifest <network_root>/00-network/homepage-design-manifest.yaml`.
2. No `enter-blueprint` string remains anywhere in SKILL.md.
3. The zero-handoffs conditional is gone: one close command on every entry, whatever prep emitted.
4. No other line of SKILL.md changes; numbering and every other step stay byte-identical.
5. One commit in repo style (e.g. `docs(design-satellite-homepage): close homepage design only through advance-phase`).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-repair-loop/homepage-zero-close/homepage-zero-close/plan.md` (D4, criterion 3 verification)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-repair-loop/homepage-zero-close/homepage-zero-close/brief.md` (What section)
- `.claude/skills/design-satellite-homepage/SKILL.md` — step 7 is in the `## Phase lane` numbered list
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`

## 4. Change list and needed interfaces

Current step 7 (exact text in the file):

```
7. When prep emits zero handoffs at entry, close the phase with `bun .claude/workflow/scripts/enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at network-build`; otherwise close with `bun .claude/workflow/scripts/advance-phase.ts --from network-homepage-design --manifest <network_root>/00-network/homepage-design-manifest.yaml`.
```

Replacement shape:

```
7. Close the phase with `bun .claude/workflow/scripts/advance-phase.ts --from network-homepage-design --manifest <network_root>/00-network/homepage-design-manifest.yaml`.
```

Judgment allowed on the exact sentence (e.g. keeping a mention that a zero-unit manifest closes the same way), but the two hard requirements are: no enter-blueprint branch, one command on every entry. No interfaces.

## 5. Do-not, reasons and exceptions

- Do NOT touch any other file — especially not the test file, design-prep.ts, or the replay scripts (`run-satellite-live-replay.ts` carries an excluded pooled shortcut; the blueprint's `--at network-build` entry-phase documentation is not the bypass and stays).
- Do NOT edit the blueprint `satellite-network-v2.md` — its entry_phases documentation is deliberate operator re-entry documentation, not the close bypass.
- Do NOT run any `git stash` subcommand — every worktree of a repo shares one stash. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 9bb4fb9fbe900230a04cb0ff43dfc5869449a31f` and make the unit's one commit.
- You write no command that waits on a human; you write no poll or sleep loop. You re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. You name no env file path on a command line, and a value you need that is not declared is a mismatch, not a formulation to work around. Reason: no human answers a seat's command; there is no exception.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read `plan.md` and the SKILL.md Phase lane section.
2. Make the step-7 edit.
3. Verify: `grep -c "enter-blueprint" .claude/skills/design-satellite-homepage/SKILL.md` prints `0`; `git diff` shows only the step-7 line changed.
4. One commit; report per section 8.

Advisory size: 1 file, under 10 turns.

## 7. Commands

No changed-tests command exists for a doc-only edit; run no test command. The verification commands:

```
grep -c "enter-blueprint" .claude/skills/design-satellite-homepage/SKILL.md
git --no-pager diff
```

## 8. Done-when, evidence and report

Step 7 names only the advance-phase close, grep count 0, one commit whose ID you return. Report with `hc send` to your parent when done or stuck. End the concrete brief with these four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
