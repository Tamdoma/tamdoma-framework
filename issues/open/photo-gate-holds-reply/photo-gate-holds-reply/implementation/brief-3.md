# Sub-brief 3: lesson retirement (unit U3)

## 1. Goal

Implement the lesson retirement of the photo-gate-holds-reply leaf (plan criterion 5, lesson rule): the leaf's gate mechanism has landed, so the lesson `learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md` retires in the same diff style the rule requires.

Worker worktree: `/home/ivan/.akrogon/worktrees/framework/photo-gate-holds-reply-u3` (already created, detached HEAD). Base commit: `17dc0def67`. The landed U1 commit is `17dc0def67` (the cherry-pick landed the gate mechanism on the lane).

## 2. Acceptance criteria

1. In `learnings/LESSONS.md`: remove the entire active line at line 95 beginning `- 2026-09-28: a "reply arrives on a later dispatch" step cannot survive a checkpoint:false phase` — the whole line, nothing else in the file.
2. In `learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md`: append one `Applied` line at the end of the file, exactly this text with `<U1COMMIT>` reading `17dc0def67` and `<DATE>` today's date in YYYY-MM-DD:

```
Applied <DATE> by <U1COMMIT>: the photo-gate route's blocking verification gate photos-placed-this-visit (.claude/skills/dev-render-satellite/verification-gates.json, scripts/check-photo-gate.ts) refuses completion unless every recorded target holds a schema-valid photos.json written during the current phase visit, so an awaiting_reply dispatch completes blocked, the walk never advances past network-photo-gate, and the later reply dispatch is accepted because openedAt stays after phase_entered_at
```

3. Do not rewrite the historical case text above it — append only.
4. One commit containing exactly these two files, message `docs(photo-gate-holds-reply): retire noncheckpoint-phase-cannot-hold-reply lesson`.

## 3. Read-first list

- `learnings/LESSONS.md` line 95 — the line to remove.
- `learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md` — the history file.
- `/home/ivan/.pi/agent/skills/implement-issue/lesson-rule.md` if anything here is unclear.

## 4. Change list and needed interfaces

Owned paths: `learnings/LESSONS.md`, `learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md`. No prerequisites beyond the commit ID A fills in. No test resource. No interfaces.

## 5. Do-not, reasons and exceptions

- Do not edit any other file, any test, or any other lesson line. Reason: the retirement is exactly these two files.
- Do not run `git stash` in any form — every worktree shares one stash. To set work aside: commit as WIP and before returning `git reset --soft <creation commit>` and make one final commit.
- Do not run any command that waits on a human. Reason: no human answers a seat's command; there is no exception.
- Restated: return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Remove the LESSONS.md line (§ 2.1).
2. Append the Applied line (§ 2.2).
3. Verify: `grep -c "noncheckpoint-phase-cannot-hold-reply" learnings/LESSONS.md` prints 0, and the history file ends with the Applied line.
4. Commit as one commit (§ 2.4).

Advisory size: 2 files, under 6 turns.

## 7. Commands

No test commands — the artifact is the edit itself. A grep verification is enough.

## 8. Done-when, evidence and report

Done when: both edits are one commit on the worktree HEAD. Report the commit ID and fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
