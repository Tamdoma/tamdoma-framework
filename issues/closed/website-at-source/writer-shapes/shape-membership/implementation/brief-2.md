# Brief 2 — U2: verify-mockup-fidelity.js consumes the shared rule

## 1. Goal
Replace the local `requiresConsumesShape` copy in `verify-mockup-fidelity.js` with the contract's `componentRequiresShape` (plan D1). Worktree: `/home/ivan/.akrogon/worktrees/framework/shape-membership-u2`.

## 2. Acceptance criteria
- `verify-mockup-fidelity.js` has no `requiresConsumesShape` function and no local `SHAPE_OPTIONAL_CATEGORIES`; it requires `componentRequiresShape` from `../../_shared/schemas/section-shape-contract.ts` (same `require('....ts')` pattern as `check-candidate-bindings.js:356`).
- The call site keeps `componentRequiresShape(compId, entry)` and the `COMPONENT_SHAPE_UNDECLARED` error text unchanged.

## 3. Read-first
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` L62-98 (constants + the copy) and L502-512 (call site)
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` L350-390 (`.ts` require pattern)
- `.claude/skills/_shared/schemas/section-shape-contract.ts` (new export)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces
Owns: `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js`.
The shared signature is `componentRequiresShape(componentId: string, entry): boolean` — its entry accepts the map record as loaded. Blocks on: U1's `componentRequiresShape` export (landed). Created at commit: `3aa4fe8e3e148d64a10a1c0ca0a15ee5d7b14f37`.

## 5. Do-not
- Do not touch any other check in the file, the scanner, or tests.
- Do not widen the `requiresConsumesShape` deletion into refactors.
- Never `git stash`; WIP commit then `git reset --soft 3aa4fe8e3e148d64a10a1c0ca0a15ee5d7b14f37` into one commit before returning.
- If the shared export's semantics contradict what this file's map entries need, return a mismatch with the evidence.

## 6. Steps
1. Delete the two local definitions; add the require near the other requires.
2. Update the call site.
3. Run section 7.

## 7. Commands
- `bun test --isolate ./.claude/hooks/tests/fidelity-role-source.test.ts` — must be green.
- `bun test --isolate ./.claude/hooks/tests/shape-membership-contract.test.ts` — the union and no-copy assertions for this file must pass; the scanner assertion and `components-step` tests stay red (other units pending).

## 8. Done-when / report
One commit; fidelity-role-source green; report commit id and both results.

Changed files and reasons: <>
Tests run: <>
Known limitations: <>
Unverified criteria: <>
