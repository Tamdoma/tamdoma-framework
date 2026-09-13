# Sub-brief 2: Fix the 44 lint errors

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/root-linter

## 1. Goal

Fix every error `bun run lint` reports (44 errors, 15 files, 6 rules — measured on this base) so the gate exits 0. Plan D5 patterns only; no behavior changes.

## 2. Acceptance criteria

1. `bun run lint` exits 0.
2. Every fix uses the plan D5 pattern for its rule (below). No rule disabled, no `biome-ignore`, no `includes` negation added.
3. `bun run hooks:parity && bun run contracts:verify` exit 0 after the fixes.
4. Warnings are untouched — the run still prints ~691 warnings and passes.

## 3. Read-first

- `plan.md` D5 in this leaf dir.
- Each target file at the listed line before editing.
- `bun run lint` output is the live source of truth; line numbers below are from the base scan and may drift ±a few lines after edits.

## 4. Change list and fix patterns

- `useIterableCallbackReturn` (17): wrap arrow body in braces — `.forEach((w) => console.warn(w))` → `.forEach((w) => { console.warn(w); })`.
- `noAssignInExpressions` (4): `while ((match = re.exec(s)) !== null)` → `let match = re.exec(s); while (match !== null) { ...existing body...; match = re.exec(s); }`.
- `noControlCharactersInRegex` (18): literal → `new RegExp('...', flags)` with the same class and flags, escapes doubled in the string (`/[\x00-\x08]/g` → `new RegExp('[\\x00-\\x08]', 'g')`). Hoist inline literals to a `const` directly above the use. The rule only inspects literals — verified.
- `noSwitchDeclarations` (3): wrap the `case`/`default` body in `{ }`.
- `noUnsafeFinally` (1): `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` ~line 437-460. The `finally` block contains `catch (cleanupError) { if (runCompleted) throw cleanupError; console.error(...); }`. Restructure: declare `let cleanupFailure: unknown;` beside `runCompleted`; in the catch, `if (runCompleted) { cleanupFailure = cleanupError; } else { console.error('fixture cleanup failed:', cleanupError); }`; after the `finally` block add `if (cleanupFailure !== undefined) throw cleanupFailure;` before the `results` reporting lines. Semantics preserved: cleanup failure propagates only when the run completed.
- `noConstantCondition` (1): `.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` ~line 92 `if (false) { const client = ...; // @ts-expect-error ... void client.get(...); }`. Convert to `const typecheckOnly = (): void => { ...same body... }; void typecheckOnly;` — keeps the `@ts-expect-error` live under tsc, removes the constant condition.

## 5. Do-not

- No `biome-ignore` comments, no rule `off`, no config edits — the config is locked by brief-1.
- No warning fixes (non-null assertions, `any`, import-type stay).
- No refactors beyond the listed patterns; if a diagnostic does not match a pattern, return a mismatch with the diagnostic text.
- Do not touch files outside the 15 listed.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

| # | File | Errors | Rule(s) |
|---|------|--------|---------|
| 1 | `.claude/hooks/infrastructure/git-ops.ts` | 6 @ ~line 80 | noControlCharactersInRegex |
| 2 | `.claude/hooks/validation/validate-handoff-schema.ts` | 2 @ ~151, 1 @ ~353 | noControlCharactersInRegex, useIterableCallbackReturn |
| 3 | `.claude/hooks/validation/validate-spec-path.ts` | 1 @ ~112 | noAssignInExpressions |
| 4 | `.claude/hooks/index.ts` | 3 @ ~101, 110, 124 | useIterableCallbackReturn |
| 5 | `.claude/hooks/infrastructure/hook-logger.ts` | 1 @ ~72 | useIterableCallbackReturn |
| 6 | `.claude/hooks/tests/validate-handoff-schema.test.ts` | 6 @ ~1948-2158, 1 @ ~2087 | useIterableCallbackReturn, noAssignInExpressions |
| 7 | `.claude/hooks/scripts/verify-astro-checksums.ts` | 3 @ ~328, 340, 350 | noSwitchDeclarations |
| 8 | `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` | 2 @ ~87 | noControlCharactersInRegex |
| 9 | `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` | 4 @ ~83, 123 | noControlCharactersInRegex |
| 10 | `integrations/lens/review-csp-contract.ts` | 4 @ ~95 | noControlCharactersInRegex |
| 11 | `integrations/verify.ts` | 1 @ ~20 | noAssignInExpressions |
| 12 | `.claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts` | 1 @ ~64 | noAssignInExpressions |
| 13 | `.claude/skills/arch-define-entity/test/generate-persona.test.ts` | 2 @ ~104, 107 | useIterableCallbackReturn |
| 14 | `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` | 1 @ ~151 | useIterableCallbackReturn |
| 15 | `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | 2 @ ~309, 801 | useIterableCallbackReturn |
| 16 | `.claude/workflow/scripts/test-satellite-network-blueprint.ts` | 1 @ ~202 | useIterableCallbackReturn |
| 17 | `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` | 1 @ ~454 | noUnsafeFinally |
| 18 | `.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` | 1 @ ~92 | noConstantCondition |

After each file: `bun run lint` and confirm the error count dropped by that file's count. Finish when it reports 0 errors.

Advisory size: 18 files, under 72 turns.

## 7. Commands

`AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394` then:
`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`
plus `bun run lint` after each file and at the end (must exit 0).

## 8. Done-when, evidence and report

`bun run lint` exits 0 with the final output pasted; changed-test command output pasted; every fix matches a D5 pattern.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
