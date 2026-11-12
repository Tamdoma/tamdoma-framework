# Sub-brief 1: declare `network-plan` as a blueprint entry phase + runbook route (unit U1)

## 1. Goal

Decisions D1, D2, D11 of `plan.md` (same folder as this file — read it first). The operator can enter blueprint `satellite-network-v2` at `network-plan`, the `## Entry` prose says so, and the runbook's `## Rework` section describes the replan route in the brief's order. Done-criteria 1, 2 (entry side) and 8.

## 2. Numbered acceptance criteria

1. `entry_phases` in `.claude/workspaces/seo/blueprints/satellite-network-v2.md` is `[network-plan, content-review, network-photo-gate, network-homepage-design, network-build, review-prep]` (plan first — the earliest rework point).
2. The `## Entry` section's parenthesized entry list names `network-plan` too.
3. `## Rework` in `.claude/workspaces/seo/satellite-network/runbook.md` describes the route in this order: run `network-plan.ts --preview` and read its redo lines → enter at `network-plan` (the existing entry commands) → the walk reruns the later steps from there; and it points at `arch-plan-satellite-network` SKILL.md's recovery rule for an interrupted replan (rerun the plan; a leftover `ledger.json.lock` is removed by the operator only after confirming no writer is active). The section must contain the literal strings `--preview`, `--at network-plan` and `ledger.json.lock`, in that order.
4. No code change in `.claude/hooks/` or `.claude/workflow/`: `resolveBlueprintEntryIndex` already resolves index 2.

Planned tests already committed (run them, never edit): `bun test ./.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` — today `the live blueprint declares exactly the six rework entries`, `walk c2` and `walk c8` are red; they must go green under your change. If a test is wrong, return a mismatch.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (frontmatter `entry_phases`, `## Entry` prose)
- `.claude/workspaces/seo/satellite-network/runbook.md` (`## Rework`, the defect/entry table)
- `.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` (what the tests assert)
- `.claude/skills/arch-plan-satellite-network/SKILL.md` line ~88 (the recovery text the runbook points at: "Finish an interrupted replan by running the plan command again before continuing the walk. If a killed writer left `ledger.json.lock`, the operator removes that lock only after confirming no writer is active, then reruns the plan.")
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` `planPreviewReport` (the `--preview` report the runbook should describe: `route:`, per-site `name:`/`address:`/`pages:`/`content redo:` emit+delete lists, `dropped records:`)

## 4. Change list and needed interfaces

- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`: frontmatter `entry_phases` list; `## Entry` paragraph's entry list.
- `.claude/workspaces/seo/satellite-network/runbook.md`: `## Rework` — add the replan route paragraph before the defect table; keep the existing provider-change sentence ("re-enters at `network-plan`") consistent with it.

Owned paths: those two files only. No prerequisites from other units.

## 5. Do-not, reasons and exceptions

- Do not touch `.claude/hooks/` or `.claude/workflow/` — no code change is needed or wanted; a need for one is a mismatch to return.
- Do not edit any test — tests are locked; a wrong one is a mismatch with evidence.
- Do not delete existing rework text that still holds — add the route, keep the defect table and post-entry paragraphs.
- Restated: a scope or interface conflict returns as a mismatch; the exception is a revised brief from A.

## 6. Ordered steps

Advisory: 2 files, under 12 turns.

1. Blueprint frontmatter + `## Entry` (criteria 1, 2).
2. Runbook `## Rework` route paragraph (criterion 3).
3. Run the test command below; all 6 tests must pass.

## 7. Commands

Keep output through `akrogon run-check`:

```sh
akrogon run-check --name u1-entry -- bun test ./.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts
```

Run `bun install --frozen-lockfile --backend=copyfile` once first if `node_modules` is missing.

## 8. Done-when, evidence and report

All six tests in the file pass on your commit. One commit containing both files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
