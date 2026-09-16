# Brief: derived-schema-placeholder

## What
In `.claude/hooks/validation/validate-placeholders.ts`, make `shouldEnforcePlaceholders` (:133-137) return false for the exact root artifact `.spec/schema.md` (normalized, root-scoped: `<root>/.spec/schema.md` only, not any nested `schema.md`). Every other `.spec/` path keeps the deliverable placeholder mode. `classify-spec-bash-mutation.ts` is unchanged.

## Why
`admin-select-blueprint` Step 3 (`SKILL.md:71`) copies a blueprint to `/.spec/schema.md` with a derived header. Blueprints legitimately contain `[YYYY-MM-DD]`, `[workspace]` and example text, so the deliverable placeholder gate blocks the canonical Write/Edit path and the skill only completes through a `cp` workaround.

## Done-criteria
1. Hook test: a Write of `<root>/.spec/schema.md` containing `[YYYY-MM-DD]` and `lorem ipsum` is allowed by the placeholder check.
2. Negative tests: a Write of `<root>/.spec/workspaces/website/deliverables/x/schema.md` with the same content is blocked; a Write of `<root>/.spec/config.md` with a placeholder is blocked.
3. The existing test at `write-lane-reachability.test.ts:687` for `spec-bash-write-unresolved` still passes unchanged.
4. `bun run hooks:parity && bun run contracts:verify` exit 0.
