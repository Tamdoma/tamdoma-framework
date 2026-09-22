# Brief: layout-plan-retirement

## What
`write-satellite-content` runs without `layout_plan_path`: the key leaves its SKILL.md inputs, every subroutine manifest, `data/page-frontmatter.schema.json`, `scripts/per-site-dispatch.ts` and `kit/quickref.md`. `test-audit-satellite-network` `check-lighthouse` no longer lists `layout-plan.json` as an input. `.claude/skills/design-pick-from-pool/` and `.claude/shared/section-catalogs/` are deleted, and every reference to them in hooks tests, fixtures, docs and skill counts is removed.

## Why
`design-pick-from-pool` is the only producer of `layout-plan.json`, runs in no blueprint, picks from `.claude/shared/design-systems/` which does not exist, and writes into `05-design-system/` which `per-site-design-system` already owns; `dev-build-astro` never reads the plan; the writer refuses to run without it (Tamdoma/tamdoma-framework#34, #38).

## Done-criteria
1. `grep -rn "layout_plan\|layout-plan\|section_sequence\|design-pick-from-pool\|section-catalogs" .claude package.json docs` returns hits only in `write-draft-landing-copy` (unrelated meaning, unchanged) and in `issues/`.
2. (B) A test in `write-satellite-content/test/` calls the exported `validateHandoffSchema` (`.claude/hooks/validation/validate-handoff-schema.ts:1627`) with a complete `write-satellite-content` handoff lacking `layout_plan_path` and asserts the returned result is valid; the same test asserts a handoff still carrying `layout_plan_path` is rejected as unknown when the schema is closed, otherwise ignored. The writer preflight (`subroutines/validation/preflight.md`) is an agent procedure: the implementation report records one real preflight invocation on that handoff and its output. The dispatcher's document substring check (`scripts/per-site-dispatch.ts:41-44`) is not execution evidence and is not claimed as such.
3. `.claude/hooks/tests/validate-handoff-schema.test.ts`, `.claude/hooks/tests/context-loading-coverage.md`, `admin-bootstrap-operator-ds/test/canonical-json-parity.test.ts` and `test-audit-satellite-network/test/fixtures/cross-leaf-enum-inventory.json` no longer reference the picker, and `.claude/skills/AREA.md` and `docs/reference-index.md` skill counts are correct.
4. `bun run hooks:parity && bun run contracts:verify` and `bun test ./.claude/skills/write-satellite-content/test/` and `bun run test:audit-satellite-network` pass.

Credentials: none.
