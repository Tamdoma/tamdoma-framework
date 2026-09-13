# Implementation brief: strip-removed-field

## 1. Goal

Remove every `handoff.subroutines` reference and every `inputs.subroutines` declaration from `.claude/skills/` markdown, re-keying dispatch prose on the resolved route, and make the handoff validator reject `inputs.subroutines` with a named error. Plan decisions D1-D7.

## 2. Acceptance criteria

1. `grep -rln 'handoff\.subroutines' .claude/skills --include='*.md'` prints nothing.
2. `grep -rn -B1 'key: subroutines' .claude/skills --include='*.md'` prints nothing.
3. Rewritten local-planning blocks for `test-verify` (non-empty default), `test-audit-journey-strategy` (`default: []`), and `test-audit-technical-seo` (named routes) each show both the exact-execution and delegated-planning branches keyed on the resolved route.
4. `bun run skills:scan` exits 0 with zero regressions.
5. A validator test posts a `test-verify` handoff with `route: 'css-output'` and `inputs.subroutines: ['verify/css-output-coverage']` and asserts `inputs-subroutines-removed`.
6. `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0.

## 3. Read-first

- `.claude/workflow/skill-shape-contract.md` — mode-independent dispatch (`:84-92`), local planning bounds (`:113-127`)
- `.claude/skills/_shared/common-boilerplate.md` — canonical dispatch wording (`:78-91`)
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateHandoffEnvelope` removed-field block (`:1222-1240`)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `makeHandoff`/`outputs.ownership` pattern (`:614-663`)
- `implementation/plan.md` sibling: `../plan.md`
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- `validate-handoff-schema.ts`: add `inputs-subroutines-removed` check in `validateHandoffEnvelope` beside `handoff-subroutines-removed` (`:~1228`), guarded by `isRecord(h.inputs)`. Message verbatim: `inputs-subroutines-removed: inputs.subroutines is not a dispatch field; subroutine selection comes from the blueprint phase route or handoff.route`.
- `validate-handoff-schema.test.ts`: one test, `test-verify` direct-mode handoff, `route: 'css-output'`, `inputs.subroutines: ['verify/css-output-coverage']`, asserts the named error.
- 47 markdown files under `.claude/skills/` carrying `handoff.subroutines`; 29 of them also carry `- key: subroutines` under `inputs` (delete the entry outright).
- `resolveRouteEntries(skillName, phase, routeOverride)` in `infrastructure/subroutine-registry.ts:131` — unchanged; the resolved route is the dispatch discriminator the prose now names.

## 5. Do-not, reasons and exceptions

- Do not touch executable files under `.claude/skills/` (`pairing.ts`, `run-bootstrap.mjs` still read `handoff.subroutines` — recorded chart follow-up, not this leaf).
- Do not touch `scan-skill-shape.ts` or its test — the `plural_residue` rule belongs to sibling leaf `plural-residue-guard`.
- Do not remove or rename `context_loading.targets.subroutines`, `targets.full`, `routes:` entry lists, or the `subroutines/` folder name — those are live contract keys, not the removed field.
- Do not weaken either dispatch branch; removing the delegated-planning path violates `skill-shape-contract.md` direct-mode preservation.
- Do not write any file under `issues/` in the worktree — artifacts live only in the registered checkout.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: executable consumers and the scanner rule are explicitly out of leaf scope per design; live contract keys must survive; both dispatch branches are contract-required; issue artifacts are forbidden on the branch. Exception: a revised brief from B.

## 6. Ordered steps

Delegated as two sequential units:

- brief-1: validator check + validator test (criteria 5, 6 partially).
- brief-2: markdown strip across 47 files + manifest strip across 29 files (criteria 1-4).

## 7. Commands

`test_changed`: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec`.

Workers also run their targeted checks named in their sub-briefs; B runs the full suite once after the last unit.

## 8. Done-when, evidence and report

All six acceptance criteria verified with pasted command output; leaf report quotes the three representative rewritten blocks; code committed on the leaf branch with a clean worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
