# Brief U2: dev-cf-workers-setup narrowing

## 1. Goal

Plan decisions D4, D5. Clear all 31 strict errors the program reports in `.claude/skills/dev-cf-workers-setup/` (30 in `scripts/setup-core.ts`, 1 in `scripts/libraries/cf-setup.ts`) at their source: `halt`/`fail` declaration form plus a context-type widen. Expected: zero edits needed inside `setup-core.ts` and `cf-setup.ts`.

## 2. Acceptance criteria

1. Under the scratch config below, `tsc --noEmit -p tsconfig.plan-scratch.json` reports no error in `.claude/skills/dev-cf-workers-setup/**`.
2. `halt` in `scripts/libraries/setup-halt-codes.ts` is an exported `function` declaration returning `never`.
3. `SetupHalt.context` field type and the `halt` `context` parameter accept `| undefined`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-halt-codes.ts` (all)
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` lines 509–624 (the flagged `smoke`/`provision`/`account` guards — read to confirm D4 covers each)
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/cf-setup.ts` lines 11–18 (`mapTransport` catch → `halt`).

## 4. Change list and interfaces

Root mechanism (verified at planning): a `const f = (...): never => ...` call in statement position does not terminate TypeScript control flow; a `function f(...): never` declaration does. Every one of the 30 setup-core errors is a `possibly 'undefined'` or assignability failure downstream of an existing `if (x === undefined) halt(...)` / `if (...) halt(...)` guard, plus `cf-setup.ts`'s TS2366 (`mapTransport` catch calls `halt` then falls through). No new guards are needed; the guards exist.

Changes:

- `scripts/libraries/setup-halt-codes.ts`:
  - Convert `export const halt = (code, message, phase, context = {}): never => { throw new SetupHalt(...) }` to `export function halt(code: SetupHaltCode, message: string, phase: string, context: Record<string, string | number | boolean | null | undefined> = {}): never { throw new SetupHalt(...) }` (D4).
  - Widen `SetupHalt.context`'s declared type to `Record<string, string | number | boolean | null | undefined>` and the constructor's `context` parameter identically (D5). Rationale recorded in plan: `inputs.approved_public_hostname` is optional; today's runtime drops the key from emitted JSON, so `| undefined` types current behavior. Do NOT use `?? null`.
- `scripts/setup-core.ts`: expected zero changes. After D4/D5 every flagged line narrows (`handoff.inputs.smoke`, `declared.inputs.smoke`, `handoff.inputs.provision`, `declared.inputs.provision`, `handoff.inputs.account`, `handoff.inputs.deploy_handoff_path`, and the `deployHandoff.inputs.deploy_action` ternary's `halt` arm).
- `scripts/libraries/cf-setup.ts`: expected zero changes (TS2366 clears when `halt` terminates the catch).

If any error remains in this unit's files after D4/D5, trace the caller/contract and fix at source (narrow with a real check or correct the declared type; a cast only at a parsed outside shape; never `!`, `any`, `@ts-*`, `as unknown as`) and name it in the report.

## 5. Do-not, reasons and exceptions

- Ban list: no `@ts-ignore`/`@ts-expect-error`/`@ts-nocheck`/`as unknown as`/non-null `!`/`any` — criterion 4. No exceptions.
- Do not touch `dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` (its callers are error-free; out of scope).
- Do not edit `run-setup.ts`, `setup-core.ts`, `cf-setup.ts` unless a residual error forces it — then only the fix lines, named in report.
- No behavior changes: keep `throw new SetupHalt(...)` identical, keep the default `{}`.
- Write/edit no test; no new branches/defaults. Mismatch if the plan's claim fails (e.g. an error not cleared by D4/D5 whose fix needs a new guard): return the error, the trace, and the smallest correction — exception is a revised brief.
- Restating: return a mismatch with evidence rather than changing scope.

## 6. Ordered steps

1. Write `tsconfig.plan-scratch.json` (untracked) with the JSON in §7 and run the baseline grep to confirm 3 files' errors.
2. Apply the setup-halt-codes edits (D4+D5).
3. Re-run; confirm zero errors under `.claude/skills/dev-cf-workers-setup/`. Investigate any residual per §4.
4. Delete `tsconfig.plan-scratch.json`. Commit: `git commit -am "U2: setup halt as function decl narrows guards; context accepts undefined"`.

Advisory: 1 file (+0 expected), under 15 turns.

## 7. Commands

Scratch config content for `tsconfig.plan-scratch.json`:

```json
{ "extends": "./tsconfig.base.json", "compilerOptions": { "lib": ["ES2023", "DOM", "DOM.Iterable"], "module": "ESNext", "moduleResolution": "bundler", "forceConsistentCasingInFileNames": true, "isolatedModules": true, "allowJs": true, "allowImportingTsExtensions": true, "types": ["bun"] }, "include": [".claude/skills/**/*.ts", ".claude/shared/**/*.ts"], "exclude": ["node_modules", ".claude/**/*.test.ts", ".claude/**/test/**", ".claude/**/tests/**", ".claude/**/fixtures/**", ".claude/skills/dev-build-astro/kit/**"] }
```

- Baseline: `node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep 'dev-cf-workers-setup' | wc -l` → expect 31.
- Proof: `akrogon run-check --name u2-verify -- sh -c 'node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep dev-cf-workers-setup; test $? -eq 1'` → check exits 0 with empty grep.
- Also run `node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep -c 'error TS'` and report the count (should stay ≤76 minus your cleared errors; any NEW error site means a consumer broke — investigate).

## 8. Done-when, evidence and report

Zero errors in dev-cf-workers-setup under the scratch program, scratch file removed, commit landed. Report commit ID, before/after counts, run-check line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
