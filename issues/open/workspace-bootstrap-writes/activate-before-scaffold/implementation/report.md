# Report: activate-before-scaffold implementation

## Changed files and reasons

- `.claude/skills/admin-activate-workspace/SKILL.md` — moved the sentinel step (`Set workspace: <name> in /.spec/orchestrator/state.md`) from step 6 to step 3, before the `/.spec/workspaces/<name>/` runtime-state step; added the hook-constraint clause; renumbered the Process list (D1, D2).
- `.claude/hooks/tests/activate-before-scaffold.test.ts` — new test replaying the ordered write sequence (sentinel, then `orchestrator/state.md`, `orchestrator/handoffs/seed.json`, `deliverables/administration/.gitkeep`, `logs/administration/.gitkeep`) through `decideSpecPath` on a fresh project and while `seo` is active, plus old-order blocked cases on both workspace states (D3-D6).

## Tests run

- `bun test --isolate ./.claude/hooks/tests/activate-before-scaffold.test.ts` — 4 pass, 0 fail (run before and after the SKILL.md edit; pins existing hook behavior, not a fail-first bug test).
- Changed-test command: `AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394 bun run hooks:parity` → 13 pass, 0 fail; `bun run contracts:verify` → contracts: ok (pre-existing warnings in `test-audit-backlink-portfolio` subroutines, unrelated).
- Full suite: `bun run hooks:selftest` — 1320 pass, 0 fail across 91 files, exit 0.
- `bun run skills:scan` — compliant=79, failures=0, exit 0.

## Known limitations

- Directory creation is not hook-mediated (plan L1), so the test represents each scaffolded directory by the first file-write shape the hook admits for it.

## Unverified criteria

None.
