# Merge-gate repair A — route-required

Intake: review-B.md merge block "Handed to A" — F2 only (F3, F4 already resolved by B).

## F2 — Changed schemas lacked required version bumps

Cause: `test:schema-version-bumps` (`.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`) flagged `.claude/schemas/blueprint.schema.yaml` and `.claude/schemas/skill.schema.yaml` — leaf changed their route field descriptions without bumping top-level `version`. `extension.schema.yaml` was not flagged because an earlier leaf commit already bumped it to 1.0.1.

Edits:

- `2dedea927` — blueprint.schema.yaml `1.0.0` → `1.0.1`; skill.schema.yaml `3.0.1` → `3.0.2`.
- `cc9e7c6f9` — advanced `_schema_version` pins `1.0.0` → `1.0.1` in `phase-decomposition-rules.test.ts` and `validate-yaml-frontmatter.test.ts`. Required because validate-yaml-frontmatter.ts:186 puts docs below the schema's version into compatibility mode, which skips field rules — the bumps silently disabled the negative-validation assertions these fixtures exist for (phase missing name/skill/checkpoint, extension_points, project_binding; 9 test failures observed). Only fixture pins touched; no production or assertion logic changed.

No other blueprint or SKILL.md doc pins were advanced: compat-mode warnings are the designed mechanism for shipped docs, and no gate reads them (validateYamlFrontmatter runs only at write time, hooks/index.ts:75).

## Before/after

- Before: `bun run test:schema-version-bumps` exited 1 with `SchemaVersionBumpRequired`, `unbumped_paths: [blueprint.schema.yaml, skill.schema.yaml]` (B's merge-checks.json). After: exit 0, `unbumped_paths: []` on both index and worktree snapshots.
- Before: `bun test --isolate` on the two fixture files → 9 fail ("Missing name should be blocked", "extension_points … rejected"). After: 22 pass / 0 fail.
- Before: B's completed merge gate `bun run framework:verify` exited 1 (log `route-required-merge-B-n3xpyyui`). After: exit 0, `framework:verify:core Done in 1801.63s`, log `/tmp/fw-verify-A2.log`. Within it, `hooks:selftest` 2106 pass / 0 fail; standalone rerun also 2106 pass / 0 fail, 17211 assertions, `/tmp/selftest-A.log` EXIT=0.
- `bun run hooks:parity` + `bun run contracts:verify` re-confirmed exit 0 inside the gate.

## Do / don't echo

- Do run the merge check (framework:verify) during implement/check phases for schema-touching leaves; hooks:verify:core does not cover schema-version-bumps — it only exists in framework:verify:core.
- Do treat `_schema_version` pins in negative-validation fixtures as coupled to the schema's top-level `version`; a bump must advance the pins or the fixtures go silent-compat.
- Don't bump `_schema_version` on shipped blueprints/SKILL.md — compat mode is the designed mechanism and no gate requires it.

Deferred: none.

## Final state

- Head: `cc9e7c6f9` over target `e3b3d39b4`; branch `route-required`; working tree clean.
- Configured checks: parity 17/0, contracts:verify ok, selftest 2106/0, framework:verify exit 0.
- Self-checks: diff scoped (two schema version lines + two fixture pins); no issues/ files on branch; trailers on test-file commit cite the real defect source.
