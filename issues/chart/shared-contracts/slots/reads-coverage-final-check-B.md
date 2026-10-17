# Slot B: final-shape check

## D1 — The prose-call check must match the data argument too

Item 2 satisfies the finding through a body-scanned call “naming the declared schema.” That admits validating an unrelated example against the right schema while consuming an unchecked file. Require the recognized invocation to bind both arguments to the `reads:` entry: its data location and its schema, with a documented base for resolving relative paths/placeholders. A schema name appearing elsewhere in the body is not a call. Keep the explicit limit that this checks authored instructions, not runtime execution or whether the agent obeyed their order.

Evidence: proposed final shape item 2, read 2026-10-16 (**operator-proposed contract**), and locked reads-declaration Taken 1a (**operator**, read 2026-10-16), which pairs both location and schema. This completes the chosen command mechanism rather than changing the operator's answer.

## D2 — Some seed paths have no literal suffix

Item 1 defines a placeholder tail as the literal suffix after the placeholder, but existing `outputs_written` includes paths consisting entirely of a placeholder. Those normalize to an empty tail. Only unresolved `produces` entries explicitly become findings, leaving these other seeds undefined.

Apply unresolved-location handling to every seed form. Resolve these outputs from their owners before pairing, or report the unresolved location. Never drop them or pair on an empty tail. Item 3's inventory should count unresolved locations for all forms, not only `produces`.

Evidence (**better-than-training**, 2026-10-16): `.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md:11` declares `[output_path]`; `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md:21` declares `[manifest_path]`.

## D3 — SKILL.md needs its own schema integration

Item 1 says the new subroutine schema “also allows outputs_written in SKILL.md.” Merely extending a subroutine schema does not make the existing SKILL.md validator use it. Explicitly add the writer-contract field to the skill schema and reuse the same entry definition/check in both validation paths.

Evidence (**better-than-training**, 2026-10-16): `.claude/hooks/validation/validate-yaml-frontmatter.ts:20` maps SKILL.md to `skill.schema.yaml`; `.claude/schemas/skill.schema.yaml:3` identifies that separate frontmatter contract. `contracts-verify.ts:254` applies the current subroutine conformance checks only to Markdown under `subroutines`.

## D4 — Specify the validator's schema dialect and formats

“Validates with ajv” leaves a consequential choice unspecified. The motivating schema uses draft 2020-12 and URI/date-time formats. Require the shared command to honor those features, using the repository's existing Ajv2020 plus formats pattern. Missing files and parse/compile failures should produce file-specific diagnostics and a non-zero exit, not be described as Ajv data-validation errors. If the inventory finds other dialects or referenced schemas, settle their handling before handoff rather than silently weakening validation.

Evidence (**better-than-training**, 2026-10-16): `.claude/skills/write-network-link-plan/dilutors.schema.json:2` declares draft 2020-12 and `:13`, `:41`, `:44` use date-time/URI formats. `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts:12`–`:13` and `:115`–`:116` already use `Ajv2020` and `addFormats`.
