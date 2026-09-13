# Sub-brief 1: five small owner folds

## 1. Goal

Create five new owner test files by folding input cases verbatim (plan D2, D4). No case lost, no semantics changed.

## 2. Acceptance criteria

1. `.claude/hooks/tests/browser-policy.test.ts` exists with all 6 cases from `browser-policy-classifier.test.ts`.
2. `.claude/hooks/tests/path-security.test.ts` exists with all 8 cases from `path-security-golden.test.ts`; its top-level `require('../infrastructure/path-security')` becomes a static import.
3. `.claude/hooks/tests/recipe-validator.test.ts` exists with all 10 cases from `browser-recipe-schema.test.ts` plus the 1 case from `recipe-pack-id-collision.test.ts`.
4. `.claude/hooks/tests/override-validator.test.ts` exists with all 7 cases from `browser-override-schema.test.ts` plus the 1 case from `override-ref-integrity.test.ts`.
5. `.claude/hooks/tests/run-manifest-validator.test.ts` exists with all 7 cases from `browser-run-manifest-schema.test.ts`.
6. The 7 input files are deleted; each new owner file passes `bun test` in isolation from repo root.

## 3. Read-first list

- `issues/open/hook-test-consolidation/browser-tests/{plan.md,implementation/brief.md}`
- The 7 input files under `.claude/hooks/tests/`
- `.claude/hooks/tests/enforcement-parity.test.ts` for header/import style
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- Move each `test()` body verbatim into the owner file; merge/dedupe import statements; keep `beforeAll`/`afterAll` and fixture paths exactly as written; drop only `console.log` banner lines.
- `import type { PackInfo } from '../infrastructure/pack-registry'` stays where a moved case needs it.
- Delete inputs with `git rm`.

## 5. Do-not, reasons and exceptions

- Do not touch any other test file, hook source, fixture, harness, package.json or bunfig — sibling surfaces and design exclusions.
- Do not add `resetHookState`, timeouts, or new helpers — not needed.
- Do not reword assertions or reorder cases — verbatim movement only.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

Restated: exclusions exist because sibling leaves own the other files and the design forbids harness/script changes; the only authorized deviation is a revised brief.

## 6. Ordered steps

1. `browser-policy.test.ts` ← `browser-policy-classifier.test.ts`; `git rm` input; run `bun test .claude/hooks/tests/browser-policy.test.ts` (criterion 1).
2. `path-security.test.ts` ← `path-security-golden.test.ts` with require→import; `git rm`; run it (criterion 2).
3. `recipe-validator.test.ts` ← `browser-recipe-schema.test.ts` + `recipe-pack-id-collision.test.ts`; `git rm` both; run it (criterion 3).
4. `override-validator.test.ts` ← `browser-override-schema.test.ts` + `override-ref-integrity.test.ts`; `git rm` both; run it (criterion 4).
5. `run-manifest-validator.test.ts` ← `browser-run-manifest-schema.test.ts`; `git rm`; run it (criterion 5).
6. Run the changed-test command below once.

Advisory: ~10 files, under 40 turns.

## 7. Commands

`AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775 bun run hooks:parity && bun run contracts:verify` from repo root, plus per-file `bun test .claude/hooks/tests/<owner>.test.ts`.

## 8. Done-when, evidence and report

All six criteria green with pasted `bun test` output per owner file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
