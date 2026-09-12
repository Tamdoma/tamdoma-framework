# Report: Sub-brief 1 — Route-line log contract and validator

## Changed files and reasons

- `.claude/hooks/validation/validate-log-route.ts` (new) — `validateLogRoute(filePath, content)`; no-ops off log paths; enforces exactly one `Route:` line before `## Summary` in the three accepted forms; emits `log-route-missing`, `log-route-unknown`, `log-route-file-missing`, `log-route-skill-unknown`. Subroutine resolution mirrors inject-context.ts (flat `<id>.md`, then nested `<id>/SKILL.md`); skill name from the `logs/<skill>/` segment.
- `.claude/hooks/tests/test-log-route.ts` (new) — 9 tests over the temp-project-root harness covering all required cases plus skill-unknown and whole-skill-rejected.
- `.claude/hooks/infrastructure/validation-profile.ts` — registered `log-route` as `safety`, `BLOCK` in strict/balanced/fast.
- `.claude/hooks/index.ts` — import + `log-route` block in `validateWarnings` immediately after `log-size`, same `isEnabled`/`shouldBlock` pattern.
- `.claude/workflow/skill-shape-contract.md` — new `### Execution Log Route Line` section with `<a id="execution-log-route-line">` anchor, added to the frozen Citation Anchors list.
- `.claude/workflow/templates/skill-log-template.md` — `Route:` line added before `## Summary`.
- `.claude/skills/_shared/subroutines/logging/execution-log.md` — new `Required Route Line` section citing the contract anchor.
- `.claude/skills/_shared/common-boilerplate.md` — `#log-requirements` gains the required Route line bullet; validation checklist gains a Route-line item.

## Tests run

- `bun .claude/hooks/tests/test-log-route.ts` — 9 passed, 0 failed, exit 0.
- `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity` — 34 passed, 0 failed.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio outputs_written, unrelated).
- `bun x -p typescript@5.9 tsc --noEmit -p tsconfig.hooks.json` — one error in `issues/.scripts/lifecycle/run-status-boundaries.ts:204` (pre-existing, unrelated; `tsc` is not installed in this worktree so `bun run hooks:typecheck` cannot run as-is). No errors in any changed file.

## Known limitations

- `Route: whole-skill` acceptance when a `subroutines/` dir exists checks `routes['whole-skill']` then `routes['default']` for an empty list; a skill with only non-empty routes correctly rejects it.
- `local-plan:` with an empty id list is allowed (no missing files); the brief names no error for that case.

## Unverified criteria

- None. All acceptance criteria verified by the test run and wiring above.
