# Implementation brief: sanctioned-register

## 1. Goal

One per-workspace register of approved deviations that every verify gate reads and downgrades against. Plan decisions D1–D8 in `plan.md` are binding.

## 2. Acceptance criteria

1. `.claude/skills/_shared/schemas/sanctions.md` defines `sanctions-v1`: `$schema`, `sanctions[]` entries with `rule_id`, `scope`, `authority`, `justification`, `date`. Modeled on impeccable exceptions; file lives at `.spec/workspaces/<workspace>/sanctions.yaml` (root `.spec/sanctions.yaml` when no workspace active), hand-written only.
2. `.claude/skills/_shared/libraries/sanctions-register/index.js` (plain CommonJS) loads and validates the register; `verify-composition-coverage.js`, `test-verify/SKILL.md`, and `anti-ai-design-smell.md` consult it and downgrade a matching failure to WARN citing the entry. No entry ever suppresses a finding.
3. `.claude/workflow/orchestrator/verification.md` states precedence: register entry beats gate default; nothing beats a hard contract error.
4. Fixtures prove: failing gate + matching entry → WARN/exit 0; no entry → FAIL/exit 1; malformed register → fails validation.

## 3. Read-first

`plan.md` read-first list; `.claude/skills/_shared/libraries/repo-paths/index.ts`; `.claude/hooks/infrastructure/paths.ts` (`activeWorkspace`); `.claude/skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js` (fixture pattern); `ponytail.md` in this skill folder.

## 4. Units

- brief-1: schema doc + resolver library (criteria 1, 2-resolver)
- brief-2: composition-coverage gate integration + fixtures + package.json (criteria 2-gate, 4)
- brief-3: test-verify SKILL.md, impeccable audit subroutine + SKILL.md, verification.md (criteria 2-docs, 3)

## 5. Do-not

- No glob/prefix scope matching — exact or `*` only (D1).
- No suppression path — sanctioned findings stay visible as WARN with citation.
- No migration of `impeccable-exceptions.md` — explicit exclusion in design.
- No TypeScript for the resolver — node gate scripts `require` it (D3).
- Mismatch → return evidence to B, don't change scope.

## 6. Order

brief-1 → brief-2 → brief-3, sequential, one worktree.

## 7. Commands

Changed-tests: `AKROGON_BASE=f64ac900b7534813c950a98f776d4aea72f36696 && bun run hooks:parity && bun run contracts:verify` plus per-unit targeted runs named in each sub-brief.

## 8. Done-when

All four criteria verified with pasted command output; full suite green; code committed on leaf branch.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
