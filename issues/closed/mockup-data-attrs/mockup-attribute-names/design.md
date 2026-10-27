# Design: mockup-attribute-names

## Binding decisions, verbatim

From `issues/chart/mockup-data-attrs/forks/data-attribute-refs.md` `## Taken` (A's pick under autopilot, 2026-10-26):

> 1a: an attribute is a file reference only when its exact name, preceded by whitespace inside a tag, is one of `src`, `href`, `poster`, `action`, `srcset`, `xlink:href`; `data-src` is a file reference only on a `<video>` element. Every other attribute, all other `data-*` included, is ignored by collection and left byte-identical by import rewriting. `navigationReference` classification and the missing/outside refusals are unchanged. Reason: exact names remove the suffix class, and the video rule keeps the framework's own background-video contract working. Rejected: 1b reporter's lookbehind patch (drops background video, still matches after `:`/`.`); 1c data-src/data-srcset/data-poster on any element (JS hooks fail again); HTML parser rewrite (B O4, work beyond the defect). `imagesrcset` loses accidental coverage; no producer emits it.

> 2a: both scanners read one exported attribute rule from `mockup-dependencies.ts`; each keeps its own skip and stage logic. Reason: same defect class on a variant-reading path, and one definition prevents drift. Rejected: 2b leave `localAssetRefs` (recorders keep failing on `data-href="/x/"`).

Operator locks, scope every chart this session and the handed list: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."; "You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there."

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation: no model, outside or live Lens stage. Every criterion is deterministic and proven by the cheapest own test at the function boundary (`readMockupDependencies`, `mockupDependencyFiles`, `mapMockupReferences`, `localAssetRefs`) with temporary-directory fixtures; criterion 1 is the bug fix and shows red on the base. The test reads the exported rule rather than keeping a copied list of names. No machinery is built.

Held disagreement carried from `issues/chart/lens-gallery-restyle/CHART.md` and repeated in this chart's leaf review R3 (`issues/chart/mockup-data-attrs/slots/leaf-review-B.md`): B reads the operator lock as no automated tests at all; A keeps no live or model runs, own deterministic tests allowed, as in the earlier handed leaves of this session. (A)

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/scripts/mockup-dependencies.ts`: the exported attribute rule; `mapMockupReferences` HTML scalar and `srcset` passes use it; the `<video data-src>` resource case sits beside `navigationReference` as element-scoped classification.
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` `localAssetRefs`: its scalar and `srcset` matches use the same rule; its skip and stage logic stays.
- A new test file for these functions, placed where the plan finds it runs under an existing blocking suite.

Changed preconditions and their consumers:
- The dependency set no longer holds `data-*` values other than `<video data-src>`. Consumers: `stage-publish-set.ts` (variant staging), `check-review-evidence.ts`, `check-refine-freshness.ts`, `.claude/workflow/scripts/select-mockup.ts`, `active-set.ts` `selectedArtifactDeps` (review `files[]` hashes), `.claude/workflow/scripts/lib/mockup-import.ts` `copyClosure` (import snapshot and rewriting). Each gains only the removal of false data-hook entries; background video stays.
- `localAssetRefs` output loses data-hook entries. Consumers: gallery `index.html` staging, `check-review-evidence.ts` gallery classification, `record-mockup-video.ts` and `record-mockup-bundle.ts` variant checks (which fail on skipped refs and on staged refs outside `assets/`).
- `.claude/hooks/tests/media-intake-spine.test.ts` comments that data-src is found "via the same src= match"; its `pageAssetRefs`/`pageRefViolations` helpers keep their own media rule and are not changed. Criterion 3 keeps the video binding true in the owned scanners. (A,B)
- `<video data-src>` is a resource, so `copyClosure` rewrites a root-absolute value exactly as it rewrites `src` (criterion 2). (A,B)

Open for the plan:
- The exact shape of the exported rule (name list plus element-scoped `data-src` check) so `localAssetRefs`'s `matchAll` loop and `mapMockupReferences`'s replace callback both use it without a second copy of the names.

Exclusions: the `url(...)` pass over HTML text in `mapMockupReferences` (CSS references in inline styles and `<style>` stay collected; a `url()` inside a data-* value is not reported and stays as today). (A,B) The recorders' own media guards `assertVariantPhotoRefs` (`record-mockup-bundle.ts`) and `assertVariantMediaRefs` (`record-mockup-video.ts`): they check every media-extension value whatever its attribute, a deliberate wider net that keeps all media inside the bundle, so they stay unchanged and the leaf claims only the `localAssetRefs` reference check for the recorders. (A,B) The JS branch `\bsrc\s*[:=]` in `mapMockupReferences` (no reported failure; off route). `record-mockup-video.ts` own background-video markup checks (separate contract, unchanged). Lens app upload validation (`integrations/lens/shared.ts` already checks exact parsed names; no change). Unquoted attribute values (out of scope).
