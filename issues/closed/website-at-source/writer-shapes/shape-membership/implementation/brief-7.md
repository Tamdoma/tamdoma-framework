# Brief 7 — check.fix: executable membership check (B F1+F2+F3)

## 1. Goal
Make the finalize membership refusal a real command: new `check-section-shape-membership.js` whose
library is the single implementation the fixture verifier delegates to; bound-section-first
diagnostics; per-atom membership on the consuming component. Worktree: `/home/ivan/.akrogon/worktrees/framework/shape-membership-u7`. Created at commit `5afaa1699c1d7fa789d136aff79586e64c85f225` (check `git rev-parse HEAD`).

## 2. Acceptance criteria
- `.claude/skills/design-create-compositions/scripts/check-section-shape-membership.js` exists: CJS,
  shebang, run under `bun`, exports `shapeMembershipHalt(compositions, components)`. CLI:
  `bun check-section-shape-membership.js <composition file or dir> <_component-map.json>` — walks a
  directory for `*.json` compositions, reads `components` from the map, prints the first halt line
  and exits 1; prints a PASS line and exits 0; exits 2 with usage on bad args.
- `shapeMembershipHalt` semantics (replacing the verifier's copy): per section collect
  role↔component pairs — `content_atoms[].{role, atom}` when the array is present, else
  `{roles: [shape], component: section.component}`; skip role-less or component-less sections.
  **Section pass first:** each pair whose component resolves to a map entry requires the role in
  `entry.consumes_shape`; missing → `COMPONENT_SHAPE_MISMATCH: [page]/[sectionId] shape=[missing roles] component=[component]`; the bound entry having an absent/empty `consumes_shape` →
  `COMPONENT_SHAPE_UNDECLARED: [page]/[sectionId] shape=[declared roles] component=[component]`.
  **Map sweep second:** each `componentRequiresShape(componentId, entry)` (from
  `.claude/skills/_shared/schemas/section-shape-contract.ts`, `require`d `.ts` as
  `check-candidate-bindings.js` does) with absent/empty `consumes_shape` → `COMPONENT_SHAPE_UNDECLARED: [componentId]`.
  Unknown component or `components` undefined → defer (no refusal).
  `[page]` = `composition.page || composition.templateType`; `[sectionId]` = `section.consumer ||
  section.content_mapping || section.content_source || 'order:<n>'`.
- `verify-composition-rules-fixtures.js`: `validateShapeMembership` delegates to
  `shapeMembershipHalt` (delete the local copy); `fixture.componentMap.components` feeds it;
  absent `componentMap` returns null as today.
- `composition-validator.md` Gate 4.7: reorder to section pass first then map sweep; document the
  atom-mode rule (roles check the `atom` component, never the wrapper); state the check runs as
  its own command beside Gates 12/13: `bun .claude/skills/design-create-compositions/scripts/check-section-shape-membership.js <compositions> <component_map>`. Keep both `HALT:` codes literal.
- `design-create-compositions/kit/contracts.md` rule 17: same corrections (atom roles → consuming
  component; section pass precedence).

## 3. Read-first
- `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` `validateShapeMembership`, `sectionsOf`, `declaredRoles`, `pageLabel`, `sectionLabel` — the semantics to move.
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — CLI/exit-code/`require('.ts')` style to mirror.
- Committed fixtures: `kit/fixtures/composition-rules/shape-membership-*.json` (5 files incl. atom cases) — expected halt strings are the spec.
- `.claude/hooks/tests/section-shape-membership-gate.test.ts` — the boundary contract (committed).
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces
Owns: the new script, `verify-composition-rules-fixtures.js`, `composition-validator.md`,
`design-create-compositions/kit/contracts.md`. Shared input: the committed fixtures and the new
test file — do not edit them. Blocks on: nothing.

## 5. Do-not
- Do not edit tests or fixtures — a red expected string means your strings or order are wrong;
  return a mismatch if the spec itself looks contradicted.
- Do not put the check inside `check-candidate-bindings.js` or any existing gate command.
- Keep halt text exactly as the fixtures assert (incl. `//hero` for `page: "/"` — cosmetic, locked
  by the strengthened expected string).
- Never `git stash`; WIP commit then `git reset --soft 5afaa1699c1d7fa789d136aff79586e64c85f225` (creation commit) into one.
- No new exports beyond `shapeMembershipHalt` (CLI `main()` is fine).

## 6. Steps
1. Write `check-section-shape-membership.js` (lib + CLI).
2. Rewire `validateShapeMembership` to it.
3. Update Gate 4.7 + contracts rule 17.
4. Run section 7.

## 7. Commands
- `bun run test:composition-rules` — all green incl. `shape-membership-undeclared-negative`
  (full string) and `shape-membership-atom-*`.
- `bun test --isolate ./.claude/hooks/tests/section-shape-membership-gate.test.ts` — 4/4 green.
- `bun test --isolate ./.claude/hooks/tests/scan-section-shape-alignment.test.ts ./.claude/hooks/tests/reader-consistency.test.ts` — green.

## 8. Done-when / report
One commit; the three commands green. Report commit id + results.

Changed files and reasons: <>
Tests run: <>
Known limitations: <>
Unverified criteria: <>
