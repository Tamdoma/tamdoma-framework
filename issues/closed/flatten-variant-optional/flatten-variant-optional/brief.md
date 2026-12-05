# Brief: flatten-variant-optional

## What

Remove `variants[].optional` from skill and subroutine input manifests, so there is one way to declare an optional input.

1. Move every live `variants[].optional` entry into the manifest's top-level `inputs.optional`. On 2026-12-02 that is 15 manifests: `SKILL.md` of `dev-cf-pages-deploy`, `dev-cf-workers-deploy` and `test-audit-technical-seo`, plus 12 of their subroutine manifests. An entry whose key already exists at top level is deleted, and its scope wording is merged into the top-level description. A variant left with no `required` is removed.
2. `validate-handoff-schema.ts` `validateManifestStructure` refuses a variant key other than `when` and `required`.
3. The `scan-skill-shape.ts` subroutine variant walk (`checkSubroutineInputShape`) refuses the same keys instead of reading `variants[i].optional`.
4. `.claude/hooks/tests/validate-handoff-schema.test.ts` loses its JSON cast and `variants.optional` branches. The `.claude/hooks/tests/scan-skill-shape.test.ts` fixture whose subroutine variant carries `variant_opt` and expects a clean scan flips: it becomes criterion 2's refused case. (C)

Observable result: a manifest that declares `variants: [{ when: {...}, optional: [...] }]` fails the scan or the handoff check naming the key, and every optional input is visible to every reader that reads top-level `inputs.optional`.

## Why

`ManifestVariant` types only `when` and `required`, but 15 manifests carry `optional` inside variants (#993). The validator never reads it, so the field changes no outcome. Each reader that walks manifests has to know about the extra spot or miss entries: a scan written against the type missed a live `type: object` until review (lesson 2026-09-13). Removing the field removes the gap instead of teaching more readers about it.

## Done-criteria

1. `validateManifestStructure` refuses a manifest whose variant holds `optional` or any key other than `when` and `required`, naming the skill, the variant index and the key. Proof: own test, red on the base.
2. `bun run skills:scan` refuses a subroutine manifest whose variant holds such a key, naming the file and the key. Proof: the flipped `variant_opt` case in `scan-skill-shape.test.ts`, red on the base. (C)
3. No manifest under `.claude/skills/`, `SKILL.md` or subroutine, holds a variant key other than `when` and `required`, and `bun run skills:scan` passes on the repo. Each moved entry keeps its name, type and description wording at top level. Proof: `skills:scan` run (subroutine manifests) and a repo grep covering the three `SKILL.md` files, in the implementation report.
4. A handoff to `test-audit-technical-seo` with no `route`, so the resolver uses the `SKILL.md` manifest, carrying `url_lists_root` or `approved_redirect_map_path` with a value the overlay path check refuses (for example `../outside/escape`), is refused with `invalid_overlay_path_security` the same way the `redirect-inventory` route refuses it today. Proof: own test in `.claude/hooks/tests/handoff-resolver.test.ts`, red on the base (B probe: no refusal on the base). (B)
5. The existing handoff-schema, resolver and scan tests pass with the `variants.optional` branches and the JSON cast removed. Proof: those test files run.
