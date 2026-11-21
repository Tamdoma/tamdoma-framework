# Implementation report: redesign-carries-reason

Base `2bc76891e7d9e7f35cdfd7e91bc83cf9bf104fa3`. Committed head `ccdb09f268ca7c18a4d0ecd0399048b75e27d292`. Both refreshes (pass start and before verify) found the branch up to date with `origin/main`, so the branch never moved.

Mode: delegated, one wave of three units (`implement: subagents`). Worker worktrees `redesign-carries-reason-u1..u3` were created at `f3d434c8b` and removed after cherry-pick.

## Commits

| Commit | Unit | What |
|---|---|---|
| `f3d434c8b` | plan | criterion tests and old-shape fixtures (planning pass) |
| `feeabd253` | U1 (worker `241205b63`) | design-prep.ts D1-D6 |
| `d77447049` | U2 (worker `8572c3aa6`) | check-design-instructions.ts D7 |
| `428ccbefc` | U3 (worker `ffa63e3c2`) | site-design.md, SKILL.md, runbook.md D8-D9 |
| `ccdb09f26` | A | a JSON `null` `operator_reasons` refuses like any non-object map. The worker's `?? {}` let `null` pass, which contradicted D2. |

No test file changed during implement. No `Test-Change` trailer is needed, and no check was removed.

## Changed files and reasons

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`
  - `parseDesignRequest` refuses `DESIGN_REQUEST_INVALID: <path>: <field|site>: <problem>` before the site loop (D2).
  - `liveReviewReasons` is now shared by the repair branch and the redesign (D3). The blocked rows are read once.
  - `SiteUnit.redesign` (D1, D4).
  - The redesign objective (D5).
  - A redesign spec is rewritten when its content changed and its log is not done (D6).
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts`: `redesign` added to `SITE_KEYS`, plus `REDESIGN_KEYS` and a mapping/key check (D7).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`: the `redesign` input, and the instruction to resolve every reason and replace the saved package (D8).
- `.claude/skills/design-satellite-homepage/SKILL.md` and `.claude/workspaces/seo/satellite-network/runbook.md` (homepage-design row): the request file, `operator_named_sites` and `operator_reasons` (D9).

## Proof (all on `ccdb09f26` unless noted)

| Criterion | Command | Result |
|---|---|---|
| 1-5 | `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "redesign carries reason"` | `check proof-criteria-1-5: 0 implementation/check-proof-criteria-1-5-1795110974960-3538311.log` (11 pass) |
| 1 (`--spec`), D7 | `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | `check proof-instructions: 0 implementation/check-proof-instructions-1795110976358-3540032.log` |
| 6 (function check) | `bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines` | `check proof-check-subroutines: 0 implementation/check-proof-check-subroutines-1795110976540-3540679.log` |
| old-shape fixtures | six files listed in plan.md | `check proof-old-fixtures: 0 implementation/check-proof-old-fixtures-1795111045548-3547415.log` (133 pass, 0 fail) |
| old-shape fixtures | `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t "replan F1"` | `check proof-old-fixtures-network-plan: 0 implementation/check-proof-old-fixtures-network-plan-1795111047619-3559386.log` (2 pass) |
| typecheck | `bun run hooks:typecheck && bun run skills:typecheck` | `check proof-typecheck: 0 implementation/check-proof-typecheck-1795111061801-3561834.log` |
| checks | `akrogon verify` | `verify leaf ccdb09f268ca7c18a4d0ecd0399048b75e27d292: green`, wall time 47s |

Red on main for every new test is recorded in plan.md (planning pass).

### Deliberate breaks owed by the plan

Each break was a temporary edit of `design-prep.ts` on `ccdb09f26`. Each was restored with `git checkout`, and the worktree was clean afterwards.

| Condition | Break | Result |
|---|---|---|
| Criterion 2, D3 revision filter | dropped `&& row.revision === pkg.revision` | `check break-revision-filter: 1 implementation/check-break-revision-filter-1795110986958-3542109.log`. Only `criterion 2` failed (10 pass, 1 fail). |
| Criterion 3, D2 consumed clause | missing-entry rule without `isDesignRequestConsumed` | `check break-consumed-clause: 1 implementation/check-break-consumed-clause-1795110991434-3543377.log`. Only `a request already consumed for the site needs no reason for it` failed. |
| Criterion 5, D6 `logIsDone` clause | dropped `&& !logIsDone(handoff.outputs.log_path)` | `check break-logisdone-clause: 1 implementation/check-break-logisdone-clause-1795110996011-3544335.log`. Only `criterion 5` failed. |

## Worker returns

- U1: 10/11 green in its worktree. The one red was the criterion 1 `--spec` assertion, which waited on U2 as the brief expected. It is green on the lane. Logs: `check-u1-design-prep-1795110930217-3520689.log` (73 pass), `check-u1-typecheck-1795110935712-3530495.log`. Added beyond the brief: a missing spec file counts as changed rather than crashing the read.
- U2: `check-u2-spec-1795110836521-3512856.log` (21 pass), `check-u2-typecheck-1795110841997-3513218.log`.
- U3: `check-u3-subroutines-1795110841700-3513455.log`, `check-u3-instructions-1795110843048-3513524.log`.

## Known limitations

- Criterion 6 is model-facing. Nothing proves that the new site-design.md text changes what the designer does. No paid run was made, and package bytes are not compared (standing-design). The reviewing seat reads the text.
- Criterion 7 is proven only by reading the text.
- `operator_named_sites` is still read loosely as a string list, as the design says. A non-list value is not refused.
- The `null` refusal added in `ccdb09f26` has no test. The planned cases cover string and array maps.

## Unverified criteria

None beyond the model-facing part of criterion 6.

## Grant count lines

None. No covered operation ran.
