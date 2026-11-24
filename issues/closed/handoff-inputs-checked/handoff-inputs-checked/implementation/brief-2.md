# Sub-brief 2: planner docs lose the placeholder convention (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/handoff-inputs-checked-u2` (created at commit `e99812fff3`).

## 1. Goal

Implement plan decisions D4–D5 of `handoff-inputs-checked`: `admin-design-mini-blueprint` documentation stops teaching the `<filled-by-orchestrator...>` convention and every `<operator ...>`-style template value.

## 2. Acceptance criteria

1. `.claude/skills/admin-design-mini-blueprint/SKILL.md` and `kit/quickref.md` contain no `filled-by-orchestrator` string and no `"<..."`-shaped template value in any YAML block.
2. In "Phase Plan Shape" YAML: `verify-change` carries no `inputs` block; `final-audit` keeps `target_skill` and drops `deliverable_paths`.
3. In "Design Request Walk" YAML: `variant-planner` keeps `client_direction` with a literal example value and drops the `variant_count`/`supplied_briefs` template lines; `content-verify` and `rendered-review` carry no `inputs` block.
4. Walk prose gains one line: the planner sets `variant_count`/`supplied_briefs` as literals only when the operator request names them, omitting them otherwise.
5. `kit/quickref.md` "Phase Plan" YAML: `verify-copy-and-mockup` and `final-audit` keep `target_skill` and drop `deliverable_paths`.

## 3. Read-first list

- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — "Phase Plan Shape" (~line 100), "Design Request Walk" (~line 138), "Walk rules" bullets (~line 172).
- `.claude/skills/admin-design-mini-blueprint/kit/quickref.md` — "Phase Plan" YAML (~line 5).
- `.claude/hooks/tests/handoff-inputs-checked.test.ts` — the locked doc proof (do not edit): it parses the fenced `yaml` block after `## Phase Plan Shape`, `## Design Request Walk` (SKILL.md) and `## Phase Plan` (quickref.md) and asserts no string value matches `^\s*<.*>\s*$`; it also greps every `.claude` file for the token.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

- SKILL.md "Phase Plan Shape": delete `inputs:` (and `phase_handoff_path:`) from `verify-change`; delete `deliverable_paths:` (and its `- "<filled-by-orchestrator>"` item) from `final-audit`.
- SKILL.md "Design Request Walk": replace
  ```yaml
  client_direction: "<operator direction>"
  variant_count: "<operator's requested count; omit for the planner default>"
  supplied_briefs: "<operator-supplied brief files; omit when none>"
  ```
  with
  ```yaml
  client_direction: "Rebuild the landing for a spring promotion; keep the brand palette."
  ```
  (literal example; `variant_count`/`supplied_briefs` lines removed). Delete `inputs:` from `content-verify` and `rendered-review`.
- SKILL.md walk rules: adjust the third bullet to state `client_direction`, `variant_count` and `supplied_briefs` pass through the `variant-planner` phase's `inputs`, the latter two only when the operator request names them (literal values, never placeholders).
- quickref.md: drop `deliverable_paths:` and its items from both audit phases.

Owned paths: the two doc files. Lands-first: none. Shared test resource: none. Worktree creation commit: `e99812fff3`.

## 5. Do-not, reasons and exceptions

- Do not touch `outputs.deliverable_path` examples in quickref.md: explicitly excluded (off-route stale examples).
- Do not edit `## Verify-Phase Handoffs` in `mini-blueprint-plan.md` — owned by U3. Do not edit `.claude/workflow/` files.
- Do not edit tests or fixtures; a red planned test returns a mismatch, never a test fix.
- Do not delete `client_direction`: the subroutine manifest requires it; the rule is literal values only.
- No `git stash` subcommands — shared stash across worktrees. To set work aside, WIP-commit then `git reset --soft e99812fff3` before the returned commit.
- Requirements conflict → mismatch return, not scope change; a revised brief from A is the exception.

## 6. Ordered steps

1. Edit SKILL.md "Phase Plan Shape" (AC2).
2. Edit SKILL.md "Design Request Walk" YAML and walk-rules bullet (AC3, AC4).
3. Edit quickref.md audit phases (AC5).
4. Run the section-7 command; paste its tail into the report.
5. Commit `docs: drop filled-by-orchestrator templates from mini-blueprint planner docs` (no `Test-Change:` trailer — doc files only).
6. If `bun test` reports missing packages, run `bun install --frozen-lockfile --backend=copyfile` first.

Advisory size: 2 files, under 8 turns.

## 7. Commands

```
akrogon run-check --name u2-docs -- bun test --timeout=60000 ./.claude/hooks/tests/handoff-inputs-checked.test.ts -t "yaml blocks hold no angle-bracket|no .claude file holds"
```

Expect both cases green after the edits (the `Verify-Phase Handoffs` case stays red until U3 lands — do not report it as yours; the `-t` filter above excludes it).

## 8. Done-when, evidence and report

- AC1–AC5 hold; section-7 command green; commit on detached HEAD.
- Report commit id, `check u2-docs:` line, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
