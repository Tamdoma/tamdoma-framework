# Report: motion-document-alias

Base `7556d9d9b87339faf32d317eaeb876aaab4a84d1`. Head `d41b0f13b`. Serial-solo, implemented by A with no workers. Refresh: fetched `origin`, rebased onto `origin/main`, branch did not move.

## Commits

- `8e96239e1` test: 9 corpus cases in `fixtures/corpus.json`, record `observer/const-document-alias-selector` in `scripts/verify-fixtures.ts` (plan pass, Test-Change trailers).
- `d41b0f13b` fix: `.claude/skills/_shared/libraries/motion-vocabulary/index.js`.

## Changed files

- `motion-vocabulary/index.js`: `collectBindingContext` returns `documentAliases`, the set of `const` bindings (declaration kind) initialized from the unbound global `document` (D1). `unwrapQuery` takes `documentAliases` and accepts a query on unbound `document` or on a binding in the set (D2). All four call sites pass it: recursive `Array.from`, `collectVariableEvidence`, `resolveCollectionSelector` (via `context.documentAliases` from `collectRecordDrivers`), `extractObserverContract` (D3).
- No doc affected (plan). No consumer edit (D6).

## Proofs

| Criterion | Proof | Commit | Result |
|---|---|---|---|
| C1 alias reveal passes | `corpus/const-document-alias-pass`, `corpus/const-document-alias-collection-pass` | `d41b0f13b` | pass |
| C2 observer selector matches literal | `observer/const-document-alias-selector` | `d41b0f13b` | pass |
| C3 let fails, nested passes, shadowed param fails | `corpus/reassigned-let-document-alias-fail`, `corpus/outer-const-document-alias-in-nested-function-pass`, `corpus/shadowed-document-query-does-not-prove-global-coverage-fail` | `d41b0f13b` | pass |
| Plan conditions (kind, shadowing, window, chain) | the 5 condition cases in plan.md | `d41b0f13b` | pass |

Command: `bun run validators:verify-motion-vocabulary-fixtures` → `PASS motion vocabulary fixtures (75 corpus, 9 drift)`.
- `check motion-fixtures: 0 …/implementation/check-motion-fixtures-1795096376025-46184.log` (working tree before commit)
- `check motion-fixtures-head: 0 …/implementation/check-motion-fixtures-head-1795096392276-50176.log` (committed head `d41b0f13b`)

Red before fix: `check plan-red-motion-fixtures: 1 …/implementation/check-plan-red-motion-fixtures-1795096259360-4126419.log` on base. Deliberate breaks per condition: plan.md.

Consumer self-tests (targeted, shared function): `bun run test:motion-coverage`.
- First run `check motion-consumers: 1 …/check-motion-consumers-1795096381333-47641.log`: `Cannot find module 'node-html-parser'`, worktree had no `node_modules`. No cause in the diff. Ran configured setup (`bun install --frozen-lockfile --backend=copyfile` under the install lock), then reran.
- `check motion-consumers: 0 …/check-motion-consumers-1795096391622-48785.log` on `d41b0f13b`.

`akrogon verify` on `d41b0f13b`: `verify leaf d41b0f13b1df5e31637c7bd4974725774eeeb6ab: green`. Wall time 31s.

## Limits

- `window.document` and `globalThis.document` aliases still fail for mockup, Astro and pitch callers (design decision, C's standing dissent).
- No unverified criteria.
