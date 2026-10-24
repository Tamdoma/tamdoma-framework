# Leaf review: same-package-call-refusal (seat C)

Disagreements only, read as the implementer.

## 1. Criterion 2's extension half has no owned surface that can read `extension_points`

Design owned surfaces give the check only `.claude/hooks/tests/blueprint-call-refs.test.ts`, and exclusions bar hook infrastructure changes. But finding "every blueprint whose `extension_points` lists that extension" needs per-blueprint extension points, and no exported reader exists: `parseExtensionPoints` and `parseBlueprintDefinition` are module-private, and the exported `parseBlueprintPhases` returns only `.phases`, discarding extension points. As drafted I must either export a reader from `phase-actor.ts` (a surface the leaf does not own) or hand-parse blueprint frontmatter inside the test, duplicating the private parser. The leaf needs to own the `phase-actor.ts` export or narrow criterion 2.

Evidence: `.claude/hooks/infrastructure/phase-actor.ts:325` `function parseExtensionPoints` (not exported), `:346` `function parseBlueprintDefinition` (not exported), `:367-369` `parseBlueprintPhases` returns `parseBlueprintDefinition(blueprintName)?.phases ?? null`. Design itself flags this as "Open for the plan," but ownership, not just choice of reader, is what is missing.

## 2. Criterion 3 names the wrong proving case, and the landing gate assertion cannot survive the rename

Criterion 3 requires a `local-business-website` walk where approving `seo-audit-call` advances to `url-indexing`. No existing case does that: the approve-after-excursion case C5 runs `website/ecommerce-website`; the local-business case is C6 abort, a skip. Retargeting C5's caller to local-business is possible but is not what the design's leaf architecture describes, and it drops the ecommerce approve coverage.

Also, design says C5/C6 landings simply change from `seo-fix-call` to `url-indexing`. The existing cases assert more than the landing phase: they assert an armed checkpoint gate at the landing phase, which holds only because `seo-fix-call` is a manual checkpoint phase. `url-indexing` is a skill phase (`dev-index-urls`), and manual gate arming returns null for non-manual phases, so the gate after advancing is null. The design's stated change (landing name only) cannot pass; the gate assertions must be rewritten to expect no gate, and criterion 3's proof should say so.

Evidence: `.claude/hooks/tests/manual-phase-close.test.ts:392-393` C5 caller `website/ecommerce-website`; `:514-515` C6 abort caller `website/local-business-website`; gate assertions at `:506`, `:550`, `:573` (`getCheckpointGate()?.phase` is `seo-fix-call`). `.claude/hooks/infrastructure/hook-state-checkpoint.ts:223` arming returns null when `entered.skill !== 'manual'`. `.claude/workspaces/website/blueprints/local-business-website.md:276-279` `url-indexing` is `skill: dev-index-urls`.

## 3. Criterion 1 names a checks command as its proof

Criterion 1 ends with "(`contracts:verify` in the repo's `checks` passes)." `contracts:verify` runs inside the repo's configured checks (`framework:verify:cheap` under `checks: cheap`, and `framework:verify` under `merge_checks`). The criterion should state the outcome only (contract rows classify every phase the builders keep); the command belongs in the design's standing-design proof, where it already appears.

Evidence: brief criterion 1; `issues/config.yaml:8-11` (`checks: cheap: bun run framework:verify:cheap`, `merge_checks: verify: bun run framework:verify`); `package.json:174` `framework:verify:cheap` includes `contracts:verify`.
