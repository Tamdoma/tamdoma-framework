# Brief 3 — U3: hook scanner consumes the shared rule

## 1. Goal
Replace `validateComponentEntry`'s trigger logic in `scan-section-shape-alignment.ts` with `componentRequiresShape` (plan D1). Worktree: `/home/ivan/.akrogon/worktrees/framework/shape-membership-u3`.

## 2. Acceptance criteria
- `componentRequiresShape` imported alongside the existing contract imports.
- `validateComponentEntry` gates on `componentRequiresShape(component.id, component)`; its `COMPONENT_SHAPE_UNDECLARED` findings keep identical kinds and messages.
- `ComponentEntry` gains optional `source`, `contentArea`, `category` fields (as `unknown`); the map-scan path passes them through raw instead of synthesizing `content_rendering` from `source`/`contentArea` (the shared rule reads them).
- `LEGACY_FLAT_CONSUMER`, `validateCompositionFixtures`, and fixture expectations unchanged.

## 3. Read-first
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` L84-191 (types, `validateComponentEntry`), L380-427 (map scan)
- `.claude/hooks/scripts/fixtures/section-shape-alignment/*/fixture.json` (component shapes the rule now sees)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces
Owns: `.claude/hooks/scripts/scan-section-shape-alignment.ts`.
`componentRequiresShape(componentId, entry)` reads `content_rendering`, `source === 'content'`, `contentArea`, `consumes_shape` (array), `category` (optional-category exemption), plus the id prefix. Blocks on: U1 (landed). Created at commit: `3aa4fe8e3e148d64a10a1c0ca0a15ee5d7b14f37`.

## 5. Do-not
- Do not change finding kinds, messages, or fixture expectations — a fixture EXPECTATION_MISMATCH after your change means the rule or call is wrong; return a mismatch with evidence rather than editing fixtures.
- Do not touch `detectShapeKind`, `hasLegacyFlatConsumer`, or the composition-fixture scan's own prefix scoping.
- Never `git stash`; WIP commit then `git reset --soft 3aa4fe8e3e148d64a10a1c0ca0a15ee5d7b14f37` into one commit.
- A red fixture expectation is a mismatch signal, not something to patch around.

## 6. Steps
1. Extend the contract import and `ComponentEntry`.
2. Rewrite `validateComponentEntry`'s gate; keep the invalid-role loop.
3. In the map scan, build the component record with raw `source`, `contentArea`, `category` (drop the synthesis line; keep `astroComponent` for the legacy path).
4. Run section 7.

## 7. Commands
- `bun test --isolate ./.claude/hooks/tests/scan-section-shape-alignment.test.ts` — must be green.
- `bun .claude/hooks/scripts/scan-section-shape-alignment.ts` — `sections:scan COMPLIANT`, fixtures=6 violations=0.
- `bun test --isolate ./.claude/hooks/tests/shape-membership-contract.test.ts` — scanner no-copy assertion passes; `components-step` tests stay red (pending).

## 8. Done-when / report
One commit; scanner suite green; report commit id and results.

Changed files and reasons: <>
Tests run: <>
Known limitations: <>
Unverified criteria: <>
