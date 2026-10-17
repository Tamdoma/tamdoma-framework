# Brief 6: U-REP reader order and read and write table

## 1. Goal
Show, from the code at the candidate head, that each of the six pilot steps reads and checks its outside inputs before its first write. Admission no longer checks that input paths exist, so this order is what stops a step from writing on top of a missing or bad input. Plan decisions D5, D9 and risk R1. This unit writes two report files and changes no code.

## 2. Numbered acceptance criteria
1. `implementation/reader-order.md` has one section for each of these steps, in this order:
   - network-plan (`arch-plan-satellite-network`);
   - content-prep (`write-satellite-content` route `prep`);
   - content-writing (`write-satellite-batch` writers);
   - content-finalize (`write-satellite-content` route `finalize`);
   - content-review (`write-review-copy`, the satellite route);
   - content-verify (`write-satellite-content` route `verify`).

   Each section names:
   - the script entry point;
   - the first mutating operation, as `path:line` (any file write, rename, mkdir of an output, or state write);
   - every outside input read before that line, each with `path:line` and the loader or check that reads it (for example `loadSitemap`, `loadPersona`, `loadLinkPlan`, `loadDilutors`, `parseChromeJson`, `readJsonFile`, the chrome gate, or "none").
2. A step whose script cannot show that order, because it writes before an input is read and checked, is marked `ORDER NOT SHOWN`, with the input and the line of the write. D5 says such a step keeps an existence check inside its own script before the first write. Report it. Do not add the check.
3. A step that an agent performs (its writes are agent tool calls, not script writes) says so, and names the inputs its SKILL.md or subroutine tells it to read before writing.
4. `implementation/read-write-table.md` has one row per read and per write of a JSON or markdown artifact that the six steps do. Each row gives the step, the file pattern (relative to the network root, for example `00-network/citations.json` or `<site>/03-ia/sitemap.json`), read or write, `path:line`, and one class:
   - `migrated`: read through a D9 loader (`loadSitemap`, `loadPersona`, `loadLinkPlan`, `loadDilutors`) or parsed before writing;
   - `already checked`: read with its own schema or shape check that existed before this leaf;
   - `bytes only`: read or copied without parsing its shape;
   - `agent-read`: read by the agent, not by a script.
5. The table also lists the readers outside the segment that D9 leaves alone (`audit-core.ts`, `site-dist.ts`, `run-drip-cadence.ts`, `link-resolution.ts`, `satellite-site-capture.ts`, `gather-network-state.ts`, `generate-satellite-tokens.ts`, `favicon-assign.ts`, `variant-assignment.ts`) as `bytes only or not migrated`, one row each, with the file they read.
6. A final section `## Non-pilot boundaries (R1)` lists skills outside the six steps whose scripts write before they read a path input that admission used to check for existence. List each with skill, input key, script `path:line` of the first write, and `path:line` of the first read of that input. If none were found, say which skills you looked at and how. Use the removed code at `07eda7897` (`git show 07eda7897:.claude/hooks/validation/validate-handoff-schema.ts`, `validatePathInput` near 858-881) to see which inputs were checked: the `type: path` inputs declared in SKILL.md and subroutine `inputs:` blocks.

## 3. Read-first list
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/plan.md` (D5, D9, R1, IN-1, IN-5)
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` lines 20-50 (which skill and route each step runs)
- Skills: `arch-plan-satellite-network/SKILL.md` and `scripts/network-plan.ts`; `write-satellite-content/SKILL.md`, `subroutines/phases/{prep,finalize,verify}.md`, `scripts/prepare-briefs.ts`, `scripts/finalize-network.ts`, `scripts/verify-network.ts`, `scripts/check-chrome-set.ts`, `verification-gates.json`; `write-satellite-batch/SKILL.md` and its scripts; `write-review-copy/SKILL.md` and its scripts
- Loaders: `_shared/libraries/artifact-contract.ts`, `arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts`, `arch-define-entity/scripts/persona-contract.ts`, `arch-plan-satellite-network/scripts/link-plan-contract.ts`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
- Owned paths: `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/reader-order.md` and `implementation/read-write-table.md` (new). Nothing else.
- Read code in the worktree `/home/ivan/.akrogon/worktrees/framework/new-rules-pilot-u6` (detached at the candidate head `8cc3daf15`). Cite lines from there.
- Prerequisites: U-ADM, U-LOAD and U-CHROME, which have landed.
- Shared test resource: none. Live trials are running from the leaf worktree `/home/ivan/.akrogon/worktrees/framework/new-rules-pilot`, so do not touch that worktree at all.

## 5. Do-not, reasons and exceptions
- Do not edit any code, test, doc or SKILL.md, and make no commit. This unit reports the order. Fixes are A's decision. Exception: none.
- Do not touch the leaf worktree `/home/ivan/.akrogon/worktrees/framework/new-rules-pilot`. Trials need it clean and unchanged.
- Do not run any live trial, runner `trial` command, `akrogon verify` or `akrogon phase`. They belong to A.
- Do not guess a line. Every `path:line` must be one you opened. Mark anything you are unsure of `low confidence`.
- Do not open, print or write `.env` or `.env.*` files.

Reasons and exceptions restated: this is a read-only report, and A decides any fix. The leaf worktree is in use by trials. Live runs are A's. Lines must be real. Env files are never read. There are no exceptions.

## 6. Ordered steps
1. Read the blueprint lines and map each step to its skill, route and script entry point.
2. For each step, trace from the entry point to the first mutating operation, listing the reads before it (criteria 1-3).
3. Build the read and write table (criteria 4-5).
4. Look for non-pilot boundaries (criterion 6). Start from the `type: path` inputs across `.claude/skills/*/SKILL.md` and `_shared/subroutines`, and check the scripts of skills that write early.
5. Write both files.

Advisory size: 2 files written, about 25 files read, under 60 turns.

## 7. Commands
No test commands. Read-only shell commands such as `grep`, `sed -n` and `git show 07eda7897:<path>` run directly. Keep any output you cite with `akrogon run-check --name <label> -- <cmd>` from the worker worktree, and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report
Done when criteria 1 to 6 hold in the two files, each claim has a `path:line` you opened, and low-confidence items are marked.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
