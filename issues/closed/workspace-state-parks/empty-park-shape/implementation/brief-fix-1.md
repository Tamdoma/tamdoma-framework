# Repair brief: check.fix round 1

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/empty-park-shape`
Reviewed head: `cedd61b1`. Findings: `../../review-A.md` F1, `../../review-B.md` F1 (+N2).

## 1. Goal

Repair the two Fix findings without weakening criteria or failing tests.

## 2. Acceptance criteria

1. A-F1: in `.claude/hooks/validation/validate-yaml-frontmatter.ts`, `forbidden_when` fires when the field's value is not `undefined` — drop the `value !== null` conjunct so an explicit `null` counts as present. `required_unless` keeps `null`-as-absent (unchanged).
2. New test in `pretool-agent.test.ts` `resume-state-contract`: a 1.3.0 `empty` artifact with `next_phase_handoff_path: null` (and/or digest `null`) fails `validateYamlFrontmatter`, message names the field and `empty`.
3. B-F1: update three stale passages, minimal same-slot edits:
   - `.claude/docs/llm-context.md:109` — schema `1.2.0` → `1.3.0`; the role list gains `empty` (park with nothing queued, no path/digest).
   - `.claude/docs/framework-overview.md:435` — "the schema `1.2.0` decision register" → `1.3.0`; add the `empty` role to the role description (nothing queued, no path/digest).
   - `.claude/docs/concepts.md:15` — the Workspace Resume State definition: the artifact preserves the park shape with an explicit role; add `empty` for a park with nothing queued (path/digest apply to the two non-empty roles).
4. B-N2 (cheap, same file already touched): SKILL.md Step 2 item 5 — scope it to non-empty roles, e.g. "For `armed_gate` or `reentry_reference`, validate that the parked handoff parses…".

## 3. Read-first list

- `../../review-A.md`, `../../review-B.md` — the findings verbatim.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` ~line 215 (`forbidden_when` block).
- `.claude/hooks/tests/pretool-agent.test.ts` — the `forbids handoff fields for the empty park shape` test to extend or sit beside.
- The three doc files at the cited lines.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

- `validate-yaml-frontmatter.ts` — one-token condition change.
- `pretool-agent.test.ts` — one new test (or extend the existing forbidden-fields test with a `null` case).
- `llm-context.md`, `framework-overview.md`, `concepts.md` — minimal edits.
- `SKILL.md` — Step 2 item 5 scoping clause.

## 5. Do-not, reasons and exceptions

- Do not touch predicate names, verdict strings, schema structure, or other tests.
- Do not expand doc edits beyond the cited passages — no rewrites.
- Do not change `required_unless` null semantics — A's finding covers `forbidden_when` only.
- Mismatch → return evidence to B; exception is a revised brief from B.

Restated: exclusions keep the repair minimal and inside the findings; the only exception is a revised brief from B.

## 6. Ordered steps

1. Validator condition + new test; run the owner test file (criteria 1-2).
2. Three doc edits + SKILL.md clause (criteria 3-4).
3. Run commands; repair within scope.

Advisory size: ~5 files, under 25 turns.

## 7. Commands

- `bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts`
- `AKROGON_BASE=247b6640fd6f451674a077d95c322cecfb74ac40 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Criteria 1-4 verified with pasted output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
