# Sub-brief 3: blueprint wiring — phase row, runbook, repair owner, package.json

Worktree: `/home/ivan/.akrogon/worktrees/framework/homepage-design-route-u3`
Plan ref: `plan.md` D2, D10, D11, D14. Brief done-criterion 1.

## 1. Goal

Insert `network-homepage-design` into the `satellite-network-v2` blueprint (phase row + `entry_phases` + workflow line + contract tables), add the `design` repair owner, update the operator runbook defect table, and wire `package.json` scripts — so the blueprint's own validation suite accepts the phase.

## 2. Acceptance criteria

1. `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` exits 0.
2. `bun test ./.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` — all 4 cases pass.
3. `bun test ./.claude/workspaces/seo/satellite-network/test/v2-parallel.test.ts` — both cases pass.
4. `bun test ./.claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts` — passes.
5. `bun test ./.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts` — both cases pass.
6. `bun run skills:typecheck` type-checks clean including the five new script paths.

## 3. Read-first list

- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — frontmatter `phases:` (insert after `network-photo-gate` at line ~52), `entry_phases` (line 10), the Workflow arrow line (~line 99), Dispatch prose (~line 103), the Phase Contracts tables (~lines 129-160).
- `.claude/workspaces/seo/satellite-network/runbook.md` — defect table at lines ~62-66.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `REPAIR_OWNERS` at lines 37-40.
- `package.json` — `skills:typecheck` (line ~188), the `framework:verify:rest-*` group containing `test:satellite-*` scripts (rest-a has `test:satellite-network-blueprint`+`test:satellite-fixture-network`).
- `.claude/skills/test-rendered-satellite-batch/SKILL.md` + `.claude/skills/design-satellite-homepage/SKILL.md` — SKILL.md lands from unit 1 in this wave's base commit; read it for the pin the blueprint test validates.
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Owned paths:

- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`:
  - `entry_phases:` → `[content-review, network-photo-gate, network-homepage-design, network-build, review-prep]`.
  - `phases:` — insert after `network-photo-gate`:
    ```yaml
      - name: network-homepage-design
        skill: design-satellite-homepage
        route: default
        checkpoint: false
        parallelizable: true
    ```
  - Workflow arrow line: insert `network-homepage-design` between `network-photo-gate` and `network-build`.
  - Dispatch prose (~line 103): add one sentence — "`network-homepage-design` writes each site's saved homepage design (`05-design-system/homepage-design/`) from the network plan's per-site directions; its lane runs `design-prep.ts`, then the `network-plan` handoff, then the site handoffs (see the skill's Phase lane section)." Keep it one or two sentences, matching the section's register.
  - Entry prose (~line 92): add `network-homepage-design` to the parenthesized `entry_phases` list.
  - Phase Contracts blocking table: insert two rows keeping PCC numbering contiguous — renumber is forbidden (ids are referenced); instead append `satellite-v2-photo-design-handoff` and `satellite-v2-design-build-handoff`? Wait — the existing row `satellite-v2-photo-build-handoff` (photo-gate→build) is now wrong: the direct photo→build edge is gone, replaced by photo→design→build. Update that row to `satellite-v2-photo-design-handoff` (network-photo-gate → network-homepage-design, keep `PCC-SAT2-008`), then insert `satellite-v2-design-build-handoff` (network-homepage-design → network-build) using the next free PCC id — check the file's max PCC id (017) and use `PCC-SAT2-019` (018 is used by review-verify-handoff at line ~140 — verify the actual free number from the file before writing).
  - "No Blocking Cross-Phase Contract" table: check whether `network-homepage-design` needs a row — read the table's existing rows (if any phases are listed) and add the phase with its reason ONLY if the table enumerates phases; if the table is empty, leave it.

- `.claude/workspaces/seo/satellite-network/runbook.md` — defect table (~lines 62-66): add row `| Homepage design or variety defects; exhausted design repair (site in 00-network/homepage-design-blocked.json) | `network-homepage-design` |`.

- `.claude/skills/_shared/scripts/gate-repairs.ts` — `REPAIR_OWNERS` gains `design: { skill: 'design-satellite-homepage', route: 'default' }`.

- `package.json`:
  - Add `"test:homepage-design": "bun test ./.claude/skills/design-satellite-homepage/test/"` near the satellite test scripts.
  - Append `test:homepage-design` to the `framework:verify:rest-*` list that already runs `test:satellite-network-blueprint` (rest-a).
  - `skills:typecheck` command line: append the script paths `.claude/skills/design-satellite-homepage/scripts/design-prep.ts .claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts .claude/skills/design-satellite-homepage/scripts/fetch-font.ts .claude/skills/design-satellite-homepage/scripts/record-design-step.ts`.

## 5. Do-not

- Do not edit any test file — all expectation edits already landed; a red planned test is a mismatch.
- Do not touch the skill folder, scripts, or driver files (units 1/2/4).
- Do not renumber PCC ids, reorder `phases:` entries beyond the one insert, or edit `satellite-network-v2.md` sections not named.
- Do not add `repairs_with` to the new phase row (repairs are request-file driven, not gate driven — plan D11).
- Exception: a revised brief from A authorizes changes; otherwise return a mismatch.

Reasons restated: tests are A-owned proofs; the manifest is the locked interface every other leaf reads.

## 6. Ordered steps

1. `satellite-network-v2.md` frontmatter + prose + contract table (criteria 1-3).
2. `gate-repairs.ts` `REPAIR_OWNERS`.
3. `runbook.md` defect row.
4. `package.json` (criteria 6).
5. Run the six commands green.

Size: ~4 files, under 25 turns.

## 7. Commands

- `akrogon run-check --name blueprint-manifest -- bun .claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `akrogon run-check --name v2-entry-phases -- bun test ./.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts`
- `akrogon run-check --name v2-parallel -- bun test ./.claude/workspaces/seo/satellite-network/test/v2-parallel.test.ts`
- `akrogon run-check --name v2-bindings -- bun test ./.claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts`
- `akrogon run-check --name v2-close-order -- bun test ./.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts`
- `akrogon run-check --name skills-typecheck -- bun run skills:typecheck`

Cite the printed `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

All criteria green; commit on the worktree's current branch with message `feat(homepage-design-route): wire network-homepage-design into satellite-network-v2` and report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
