# Plan: motion-document-alias

Base `7556d9d9b`. Worktree `/home/ivan/.akrogon/worktrees/framework/motion-document-alias`. No credentials, grants, live or paid actions, no model stage. `akrogon status` shows no `Missing:` lines and the design names no variable.

## Read first

- `.claude/skills/_shared/libraries/motion-vocabulary/index.js:405-420` `unwrapQuery`, `:513-538` `collectBindingContext` and `collectLiteralBindings` (the `kind !== 'const'` read to copy), `:586-620` `collectVariableEvidence` and `resolveCollectionSelector`, `:633-704` `collectRecordDrivers` and `extractJsRecordEvidence`, `:828-842` `extractObserverContract`.
- `.claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` (corpus loop, observer records).
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/corpus.json` (case shape, existing `shadowed-document-query-does-not-prove-global-coverage-fail`).
- `learnings/LESSONS.md:233` Test-Change trailers: one line per touched test or fixture path.
- Grounding gap: `docs/reference-index.md` and `learnings/LESSONS.md` hold no motion-vocabulary entry. No other doc applies.

## Decisions

- D1. The alias set is built in `collectBindingContext`, which returns `{ referenceBindings, constantBindings, documentAliases }`. `documentAliases` is a `Set` of binding identifiers from a `VariableDeclarator` pass: `id` is an `Identifier`, `pathRef.parentPath.node.kind === 'const'` (the declaration kind, as `collectLiteralBindings` reads it, never `binding.constant`), `init` is an `Identifier` named `document` with no entry in `referenceBindings` (unbound global). The key is `referenceBindings.get(node.id)`.
- D2. `unwrapQuery(node, referenceBindings, documentAliases)` accepts the query object when it is an `Identifier` and either it is named `document` and unbound, or its resolved binding is in `documentAliases`. Shadowing of the alias name is handled by scope resolution: a shadowing `d` resolves to a different binding, so it is not in the set. No name matching.
- D3. All four call sites pass `documentAliases`: the recursive `Array.from` call, `collectVariableEvidence` (new parameter, passed from `extractJsRecordEvidence`), `resolveCollectionSelector` (new parameter, passed from both `collectRecordDrivers` calls through a new `context.documentAliases`), and `extractObserverContract` (destructures it from `collectBindingContext`).
- D4. Excluded and left unrecognized: `let`, `var`, reassigned or shadowed aliases, aliases of a shadowed `document`, `window.document`, `globalThis.document`, alias chains (`const d = a` where `a` is an alias). No kit or authoring rule changes.
- D5. Criterion 2's proof is a `record('observer/const-document-alias-selector', …)` in `verify-fixtures.ts`, not a separate bun test file. Reason: `verify-fixtures.ts` runs in `framework:verify` (`validators:verify-motion-vocabulary-fixtures` in `framework:verify:rest-b`), while a loose `*.test.ts` in that folder is not in any package script and would not guard the fix later.
- D6. Consumers `dev-build-astro/scripts/verify-motion-coverage.js` and `dev-create-pitch/scripts/verify-pitch-motion-coverage.js` inherit the rule through the shared function with no edit (intended per design).

No `Open for the plan:` questions exist in the design. Brief and design agree.

## Units and waves

Serial-solo: one unit, one wave. A implements it with no workers.

- Wave 1, U1: product change D1-D3.
  - Owns: `.claude/skills/_shared/libraries/motion-vocabulary/index.js`.
  - Shared test resource: none (local fixtures only).
  - Prerequisite: the test commit on the leaf branch (already landed by this pass).

Tests owned by this pass (committed before product code): `fixtures/corpus.json` (9 new cases) and `scripts/verify-fixtures.ts` (1 new record).

Docs: no agent or human doc is affected. No doc states the accepted driver form.

## Criteria, proofs and observations

All proofs use one command, the repo's configured runner for this library: `bun run validators:verify-motion-vocabulary-fixtures` (= `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts`). Size: seconds. Rerun trigger: any edit to `motion-vocabulary/index.js`, `corpus.json` or `verify-fixtures.ts`. Boundary: the exported `analyzeMockupHtml` and `extractObserverContract`, the same functions `run-mockup-coverage.js` and the astro and pitch verifiers call. The product failure caught: mockups-finalize rejects a working `const d = document` reveal with `MOTION_HIDE_WITHOUT_DRIVER`.

Planning red (tests added, product unchanged): `check plan-red-motion-fixtures: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/motion-document-alias/motion-document-alias/implementation/check-plan-red-motion-fixtures-1795096259360-4126419.log`.

Prototype of D1-D3 (temporary, discarded) went green: `check plan-break-correct: 0 …/implementation/check-plan-break-correct-1795096279730-4136985.log` (`PASS motion vocabulary fixtures (75 corpus, 9 drift)`).

### C1. `const d = document; d.querySelectorAll('[data-animate]')` passes

- Cases: `corpus/const-document-alias-pass` (inline `forEach`, through `resolveCollectionSelector`) and `corpus/const-document-alias-collection-pass` (`const elements = d.querySelectorAll(...)`, through `collectVariableEvidence`).
- Before: `MOTION_HIDE_WITHOUT_DRIVER`. After: pass.
- Red at planning: `FAIL corpus/const-document-alias-pass: expected pass, got MOTION_HIDE_WITHOUT_DRIVER` and `FAIL corpus/const-document-alias-collection-pass: expected pass, got MOTION_HIDE_WITHOUT_DRIVER` (plan-red log above).
- Condition: every call site receives the alias set (D3). Violation shown: only the `collectVariableEvidence` caller left without aliases → `FAIL corpus/const-document-alias-collection-pass: expected pass, got MOTION_HIDE_WITHOUT_DRIVER` (`check plan-break-one-caller: 1 …/check-plan-break-one-caller-1795096285818-4141911.log`). The recursive `Array.from` site: a missed argument leaves `documentAliases` undefined and `.has` throws a `TypeError` on the first non-`document` query object, so it fails loud rather than silently; traced, no extra case.

### C2. Observer source with `const d = document` yields the literal selector

- Case: `observer/const-document-alias-selector` in `verify-fixtures.ts`. It extracts the contract from the literal and alias forms and requires `literal.selector === MOTION_SELECTOR` and `alias.selector === literal.selector`.
- Before: alias selector `undefined`. After: `[data-animate]`.
- Red at planning: `FAIL observer/const-document-alias-selector: expected alias selector [data-animate], got none` (plan-red log above).
- Condition: the `extractObserverContract` call site passes the set (D3). This case is the violation detector for that site: it was red while the prototype's other sites were absent.

### C3. Reassigned `let` fails, outer-scope `const` in a nested function passes, shadowed parameter still fails

- `corpus/outer-const-document-alias-in-nested-function-pass` (`const d = document; function init() { d.querySelectorAll(...)... } init();`). Before: `MOTION_HIDE_WITHOUT_DRIVER`. Red at planning: `FAIL corpus/outer-const-document-alias-in-nested-function-pass: expected pass, got MOTION_HIDE_WITHOUT_DRIVER`.
- `corpus/reassigned-let-document-alias-fail` (`let d = document; d = container; ...`). Holds on base and after. Violation (alias accepted for any declaration kind): `FAIL corpus/reassigned-let-document-alias-fail: expected MOTION_HIDE_WITHOUT_DRIVER, got pass` (`check plan-break-any-kind: 1 …/check-plan-break-any-kind-1795096280528-4137829.log`).
- Existing `corpus/shadowed-document-query-does-not-prove-global-coverage-fail` stays unchanged. Violation (bare `document` accepted even when bound): `FAIL corpus/shadowed-document-query-does-not-prove-global-coverage-fail: expected MOTION_HIDE_WITHOUT_DRIVER, got pass` (`check plan-break-document-unshadowed: 1 …/check-plan-break-document-unshadowed-1795096283600-4140130.log`).

### Conditions from the brief's What and the design's exclusions

Each case holds on base and after the fix. Each was shown red by a temporary edit to `index.js` making the named violation, then discarded (`index.js` restored from base, diff verified).

| Condition | Case | Violation | Red output |
|---|---|---|---|
| const check reads declaration kind, not `binding.constant` | `corpus/unreassigned-let-document-alias-fail` | alias gated by `constantBindings` | `FAIL corpus/unreassigned-let-document-alias-fail: expected MOTION_HIDE_WITHOUT_DRIVER, got pass` (`check plan-break-binding-constant: 1 …/check-plan-break-binding-constant-1795096281317-4138528.log`) |
| alias name not shadowed | `corpus/shadowed-document-alias-binding-fail` | alias matched by name | `FAIL corpus/shadowed-document-alias-binding-fail: …got pass` (`check plan-break-alias-by-name: 1 …/check-plan-break-alias-by-name-1795096282082-4139079.log`) |
| `document` not shadowed at the declaration | `corpus/alias-of-shadowed-document-fail` | init named `document` accepted even when bound | `FAIL corpus/alias-of-shadowed-document-fail: …got pass` (`check plan-break-ignore-document-shadow: 1 …/check-plan-break-ignore-document-shadow-1795096282861-4139549.log`) |
| `window.document` stays unrecognized | `corpus/window-document-alias-fail` | member `*.document` init accepted | `FAIL corpus/window-document-alias-fail: …got pass` (`check plan-break-window-member: 1 …/check-plan-break-window-member-1795096284349-4140438.log`) |
| chains stay unrecognized | `corpus/chained-document-alias-fail` | alias of an alias accepted | `FAIL corpus/chained-document-alias-fail: …got pass` (`check plan-break-chain: 1 …/check-plan-break-chain-1795096285074-4141386.log`) |

`globalThis.document` uses the same `MemberExpression` path as `window.document`, so the window case covers it. `var` takes the same kind check as `let`, covered by the two `let` cases.

## Implementation verification

1. `akrogon run-check --name motion-fixtures -- bun run validators:verify-motion-vocabulary-fixtures` exits 0 with `PASS motion vocabulary fixtures (75 corpus, 9 drift)`.
2. `git --no-pager diff "$AKROGON_BASE"...HEAD --stat` shows product changes only in `motion-vocabulary/index.js` beyond the test commit.
3. Configured `cheap` check runs at merge as usual. No extra suite is required.

## Limits

- Only the `const x = document` form is fixed. `window.document`, `globalThis.document` aliases still fail for mockup, Astro and pitch callers (C's standing dissent in design).

## Implementation notes

- 2026-11-19: Add a fail-first corpus case for an attempted assignment to a const alias and reject writes to that binding, as required by the brief's “What” exclusion for reassigned aliases and plan D4.
