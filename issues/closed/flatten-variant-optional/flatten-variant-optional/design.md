# Design: flatten-variant-optional

## Binding decisions, verbatim

From issues/chart/small-truths/forks/small-truths.md `## Taken` (A's picks under Full autopilot, 2026-12-02, not operator words):

- Q1 b. Flatten every live `variants[].optional` entry (SKILL.md and subroutine manifests) into top-level `inputs.optional`; delete entries duplicating an existing top-level key, merging their scope wording into its description; remove variant objects left with no `required`. `validate-handoff-schema.ts` `validateManifestStructure` and the `scan-skill-shape.ts` variant walk each refuse a variant key other than `when` and `required` (C final check: the scan is the only reader of subroutine manifests). `ManifestVariant` stays `when` and `required`. The test cast and `variants.optional` branches in `validate-handoff-schema.test.ts` go. The two path keys now get the resolver's overlay path check; proven route-less against SKILL.md's manifest, since a `redirect-inventory` route already resolves the subroutine manifest that declares them top-level (B final check). Reason: the variant field changes no validation outcome, so it is pure complexity, and removing it removes the type gap. Rejected: a (five walks for no outcome, two ways to say optional), c (live split truth). Dissent: none.
- Split: three standalone issues in framework, parallel, no blocked-by: `flatten-variant-optional` (#993), `status-lead-seed` (#979), `small-truth-fixes` (#960, #968, #971, #976, #980, #985).

Signposts (A's under Full autopilot), issues/chart/issue-loops/forks/signposts.md `## Taken`: "1a 2a 3a 4a 5a 6a 7a." 1a: "Keep a report when current code on a live path still has the defect, and fix it by changing or deleting that code." 6a (A's summary): delete a legacy surface with no live caller; fix a live one only when the fix replaces hand-written scanning with less code.

Operator 2026-12-02 door message 2, verbatim: "We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code."

Operator 2026-12-02, verbatim "test in the backgroun" and "this is annoying"; A's reading: no probe or test opens a visible window.

Exclusions: the siblings `status-lead-seed` and `small-truth-fixes` own every other small-truths change; this leaf touches no file they name.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

How it applies here:

- Criteria 1, 2 and 4 are bug fixes and show red on the base first.
- The scan test builds its own scratch skill folder; no test keeps a hand-copied list of the 15 manifests.
- Writer and checker share one rule: the validator and the scan state the same allowed variant keys, and the type `ManifestVariant` already names them.

## Leaf architecture

Owned surfaces:

- the 15 manifests listed by `grep` for `optional:` inside `variants:` under `.claude/skills/` (on 2026-12-02: `dev-cf-pages-deploy/SKILL.md`; `dev-cf-workers-deploy/SKILL.md` and `subroutines/prep/resolve-deploy-target.md`, `prep/emit-deploy-config.md`, `validation/preflight.md`; `test-audit-technical-seo/SKILL.md` and nine subroutines under `planning/` and `validation/`)
- `.claude/hooks/validation/validate-handoff-schema.ts` (`validateManifestStructure`)
- `.claude/hooks/scripts/scan-skill-shape.ts` (`checkSubroutineInputShape`, the section list built from `manifest.optional` and `variants[i].optional`)
- `.claude/hooks/tests/validate-handoff-schema.test.ts`, `.claude/hooks/tests/scan-skill-shape.test.ts` (the `variant_opt` fixture flips to a refused case) and `.claude/hooks/tests/handoff-resolver.test.ts` (B,C)

Validator. `validateManifestStructure` already walks `manifest.variants` and checks `when` and `required`. Add the key refusal in that loop. Its one production caller passes the handoff skill's manifest only, which is why the scan also refuses.

Scan. Replace the `variants[${i}].optional` section with a refusal for any variant key other than `when` and `required`. `checkSubroutineInputShape` walks subroutine manifests only; a `SKILL.md` variant key is refused at handoff by `validateManifestStructure`, and criterion 3's grep shows the three `SKILL.md` files are clean today. (B,C)

Resolver. `handoff-resolver.ts` `allManifestEntries` lists top-level `optional`, and `applyRemainingOverlayInputs` runs `checkOverlayEntryPath` for each key in that map (C, final check). A handoff with `route: 'redirect-inventory'` resolves `subroutines/prep/redirect-inventory.md`, which already declares both path keys at top level, so criterion 4's test resolves with no route (B, final check).

Unchanged: `ManifestVariant`, `buildInputTypeMap`, `activeVariantInputs` and `activeManifestEntries` (no production caller; recorded for the operator, not this leaf).

Lesson kept: learnings/LESSONS.md 2026-09-13 line ("a scan written against the declared TS type misses manifest sections the type under-models"). Its pattern stays reachable: on 2026-12-02 two manifests carry top-level `required_in_production_mode` and 20 entries carry `embed_as`, neither declared in `contracts.ts` (C). This leaf does not touch the line.
