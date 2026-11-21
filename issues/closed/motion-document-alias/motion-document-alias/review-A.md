# Review A: motion-document-alias

Base `7556d9d9b87339faf32d317eaeb876aaab4a84d1`. Reviewed head `d41b0f13b1df5e31637c7bd4974725774eeeb6ab`. Diff: `8e96239e1` (tests), `d41b0f13b` (`motion-vocabulary/index.js` only).

## Against plan, brief and design

- D1: `collectBindingContext` builds `documentAliases` from `VariableDeclarator`s with `kind === 'const'` (declaration kind, not `binding.constant`), `Identifier` id, and an `Identifier` init named `document` with no binding. Matches.
- D2: `unwrapQuery` accepts unbound `document` or an identifier whose resolved binding is in the set. Shadowing is resolved by scope, no name match. Matches.
- D3: all four call sites pass the set (recursive `Array.from`, `collectVariableEvidence`, `resolveCollectionSelector` from both `collectRecordDrivers` visitors, `extractObserverContract`). Matches.
- D4 exclusions hold (corpus cases plus probe below). D6: no consumer edit.
- Criteria C1-C3 each map to a corpus case or the observer record, red on base (`check-plan-red-motion-fixtures-1795096259360-4126419.log`), green on the head (`check-motion-fixtures-head-1795096392276-50176.log`). Each exclusion condition was shown red by a deliberate break at planning (plan.md table).

## Verification

- `akrogon verify` on `d41b0f13b`: green (report). No code change since, so no rerun.
- Edge probe on the head (ad hoc, not kept, `bun` against `analyzeMockupHtml`):
  - `Array.from(d.querySelectorAll(...))` alias: pass.
  - `for (const element of d.querySelectorAll(...))` alias: pass.
  - Outer `const d = document` used inside `function f(document)`: pass (`d` still points at the real document, correct).
  - `const document = other` locally, then `document.querySelectorAll`: `MOTION_HIDE_WITHOUT_DRIVER` (correct).
  - `var d = document`: `MOTION_HIDE_WITHOUT_DRIVER` (correct).
  - Block-scoped `{ const d = document; ... }`: pass.
  - Undeclared `d`: `MOTION_HIDE_WITHOUT_DRIVER` (correct).
- Consumer self-tests `test:motion-coverage` green on the head (`check-motion-consumers-1795096391622-48785.log`).

## Docs

No documented behavior changed. `motion-vocabulary/README.md` Static Scope describes declared reveals and script types, not accepted driver forms. `docs/reference-index.md` has no motion entry.

## Findings

None.

## Verdict

ready
