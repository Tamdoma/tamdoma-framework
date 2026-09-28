# Brief U1: delete the skill and fix the skill count

## 1. Goal

Delete the unused `admin-bootstrap-operator-ds` skill and update the human skill count. Plan D1, D8.

## 2. Numbered acceptance criteria

- C1: `.claude/skills/admin-bootstrap-operator-ds/` does not exist. Verify: `ls` fails and `git status` shows the deletion.
- C2: `docs/reference-index.md` line 5 says 87 skills. Verify: read the line.
- C3: The changed-test command in section 7 passes in this worktree.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/legacy-leftovers/remove-operator-bootstrap/plan.md` (D1, D8)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `docs/reference-index.md` (line 5: `88 skills plus ...`)
- Pattern to copy: none needed; this is deletion plus a one-number edit.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `.claude/skills/admin-bootstrap-operator-ds/` — delete the whole tree with `git rm -r`.
- `docs/reference-index.md` — line 5: `88 skills` becomes `87 skills`. Exact line: `- Skills: \`.claude/skills/<prefix>-<name>/SKILL.md\`, 88 skills plus \`_shared\`, \`_principles\`, \`_template\`. See ...`. Change only the number.

No prerequisites landed before this unit. No interfaces needed. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not touch any reference file (runbook, blueprint test, fixture, handoff test, effort pins, coverage, checksums). Reason: other units own them; overlapping edits break the cherry-pick. Exception: none.
- Do not update the skill count anywhere else. Reason: repo-wide grep showed no other count claim. Exception: return a mismatch with the file and line if you find one.
- Do not run the full suite or any test beyond section 7. Reason: the full suite belongs to B after all units land. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.

Restated: other units' files are off limits so picks stay clean; counts outside the one named line get a mismatch, not a drive-by fix; only the section 7 command runs here; scope changes come back as a mismatch unless B revises this brief.

## 6. Ordered steps

1. Confirm red (C1): `ls .claude/skills/admin-bootstrap-operator-ds/SKILL.md` succeeds before deletion.
2. Delete (C1): `git rm -r .claude/skills/admin-bootstrap-operator-ds/`.
3. Edit (C2): `docs/reference-index.md` line 5, `88 skills` to `87 skills`.
4. Confirm green (C1, C2): `ls` on the skill dir fails; `grep -n "87 skills" docs/reference-index.md` prints line 5.
5. Run the section 7 command (C3). If it fails resolving a module, run `bun install` once, then retry.
6. Commit only owned paths: `git add -A .claude/skills/admin-bootstrap-operator-ds docs/reference-index.md && git commit -m "remove-operator-bootstrap-u1: delete skill, count 88 to 87"`. Return the commit ID.

Advisory size: 2 paths, under 8 turns.

## 7. Commands

Only this, with the exact base value:

```bash
export AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when the skill tree is gone, the count reads 87, the section 7 command passes, and the chunk is committed. Paste the `ls`, `grep`, and test command outputs. If the section 7 command fails on files outside section 4, paste the failure and report it as a limitation instead of repairing it.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
