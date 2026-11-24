# Brief 3: U3 — merge paths (plan D2, D3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/reference-apply-port-u3`, created detached at commit `01569d27e7c221be005f4dea80df7bfb3678646c`.

## 1. Goal

Three-way-merge each owned file: `git merge-file -L framework -L base -L buffalo <worktree path> <R0 blob> <R1 blob>` so every R0→R1 hunk lands and every framework change since `1533d719d7` survives. Plan decisions D2 (mechanics), D3 (SKILL.md catalog resolution).

## 2. Acceptance criteria

1. Each of the 13 owned files (section 4) carries every R0→R1 hunk and keeps every framework line added since `1533d719d7`; no file contains `<<<<<<<`, `=======` or `>>>>>>>` markers.
2. `SK/SKILL.md`'s subroutine catalog keeps its 4-column header `| id | purpose | use when | multi-fit |`, drops the rows `api/resolve-target`, `api/workspace-resolver`, `apply/execute-api-sequence`, and takes R1's purpose/use-when text for the rows R1 reworded; R1's `key inputs`/`key outputs` columns are dropped.
3. One commit contains all merged files.

## 3. Read-first list

- Plan contract (constants, D2, D3, checked-condition evidence): `/home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-port/reference-apply-port/plan.md`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Framework drift markers per file: `git diff 1533d719d7..HEAD -- <path>` — lines the merge must keep.
- Buffalo blobs (clone READ ONLY): `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`.

## 4. Change list and needed interfaces

Constants: `BUFFALO=/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, `R0=f772a0b07028ace3cb50eb28ce0682e71f7f77f3`, `R1=12d61837f6e77a9597b144a3f5ca0b974e924cae`.

Owned files (13):

```
.claude/docs/analytics-tracking.md
.claude/skills/arch-create-analytics-config/SKILL.md
.claude/skills/arch-create-analytics-config/kit/config-schema.yaml
.claude/skills/arch-create-analytics-config/kit/contracts.md
.claude/skills/arch-create-analytics-config/kit/quickref.md
.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2
.claude/skills/arch-create-analytics-config/libraries/goal-event-mapping.md
.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md
.claude/skills/dev-build-astro/subroutines/analytics/gtm.md
.claude/workspaces/website/blueprints/ecommerce-website.md
.claude/workspaces/website/blueprints/local-business-website.md
.claude/workspaces/website/blueprints/national-brand-website.md
.env.example
```

All 13 trial-merged cleanly except `SKILL.md` (one conflict block in the `## Subroutines` catalog table only). `context-loading-coverage.md` and the four `hooks/tests|SK/test` files are NOT yours — they are lane-owned / regenerated later.

Mechanics per file:

```bash
td=$(mktemp -d)
git -C "$BUFFALO" show "$R0:$p" > "$td/r0"
git -C "$BUFFALO" show "$R1:$p" > "$td/r1"
git merge-file -L framework -L base -L buffalo "$p" "$td/r0" "$td/r1"   # in-place, exit 0 = clean
```

`.env.example` is a merge-only file: run `git merge-file` on it; never hand-edit and never write a value after any `=` (it holds placeholder names only; the `GOOGLE_OAUTH_*=` names already exist at HEAD).

`SKILL.md` resolution for the catalog conflict: the conflict block contains the framework 4-column table and R1's 6-column table. Take the framework table's column structure; for each row use R1's `purpose` and `use when` cell text; drop rows `api/resolve-target`, `api/workspace-resolver`, `apply/execute-api-sequence`; drop the two extra R1 columns entirely. Outside that table the merged file stands as `git merge-file` produced it.

Framework changes that must survive (spot-verify each): deferred `gtm.js` start logic in `dev-build-astro/subroutines/analytics/gtm.md` (`var gtmStarted = false`, `?form=` DOMContentLoaded path — commits 73812b9217/4de1eab908); `.env.example`'s `EMDASH_ADMIN_PASSKEY=` and `deploy-accounts.yaml` wording; deletion-only drift: `implementation-guide.md.j2` lost 26 lines on the framework side — those deletions must stay deleted.

Must land first: nothing. Disjoint from U1 copies and U2 deletes.

## 5. Do-not, reasons and exceptions

- Do not whole-copy any of these files — copying restores prose the framework deliberately changed (the bug D2 exists to prevent).
- Do not merge or copy `.claude/hooks/tests/*`, `SK/test/*` or `context-loading-coverage.md` — lane-owned or regenerated after you land.
- Do not hand-write merge results or "reconcile" prose — `git merge-file` output plus the catalog resolution only; anything else is a mismatch.
- Do not write into the Buffalo clone — read-only.
- Do not run `git stash` — worktrees share one stash; set work aside as a WIP commit, and before returning `git reset --soft 01569d27e7c221be005f4dea80df7bfb3678646c` and commit once.
- Write no test and edit no test file.
- Return a mismatch for: a second conflict region in any file (only SKILL.md's catalog may conflict), a framework-drift line the merge dropped with no Buffalo-side override, or a catalog row whose resolution is ambiguous.

## 6. Ordered steps

1. For each of the 13 files produce the `git merge-file` result in place; record which conflicted (expect only SKILL.md).
2. Resolve the SKILL.md catalog block per section 4; verify the 4-column header, the three dropped rows gone, R1's reworded cells present, extra columns gone.
3. Verify no conflict markers remain in any owned file; verify the spot-check survivals listed in section 4.
4. `git add -A` owned paths only; commit once: `feat(analytics-apply): merge reference R1 hunks onto drifted framework files`.
5. Report per section 8.

Advisory size: 13 files, under 40 turns. A second conflict region or a systematically wrong merge is a mismatch, not a retry loop.

## 7. Commands

Targeted check (keep output through run-check):

```
akrogon run-check --name u3-merge-clean -- bash -c 'grep -rln "<<<<<<<\|>>>>>>>" .claude/ .env.example; test $? -eq 1 && echo "no markers"'
```

Also (marker survival on `.env.example`):

```
akrogon run-check --name u3-envexample -- bash -c 'grep -qF "EMDASH_ADMIN_PASSKEY=" .env.example && grep -qF "GOOGLE_OAUTH_CLIENT_ID=" .env.example && echo PASS'
```

No other test command is named; run none.

## 8. Done-when, evidence and report

Done when both checks exit 0, every owned file is merged, SKILL.md's catalog matches acceptance criterion 2, and the commit ID is returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
