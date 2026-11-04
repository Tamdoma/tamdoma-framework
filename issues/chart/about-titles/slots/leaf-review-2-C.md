# Slot C leaf review round 2, 2026-11-03

## D1: both leaves still declare no grant

`leaf-draft/fixture-weave-recorder/readiness.yaml:3` and `leaf-draft/about-identity-title/readiness.yaml:3` keep `grants: []` while K8 names grant-draft-2.md as the covering grant (approval pending). The recorder leaf's criterion 1 is a paid session and the product leaf's criterion 5 runs up to 4 batch sessions; without a declared grant entry each seat hits the operator-blocker stop. Precedent shape: `issues/chart/custom-page-unit/slots/leaf-drafts/readiness.yaml:3-15`.

## D2: criterion 2's "grant literal matching an approval" names no mechanism

Summit recorder hardcodes `GRANT` (record-satellite-write-stage.ts:63) and G23 matches a `--grant` flag against an approved literal (fixture README Command inventory). The draft names neither, so "matching" is unverifiable at review; name which of the two mechanisms the new recorder uses.

## D3: recorder design omits weave-manifest ownership

Design "State altered" says only `04-content` units "and their weave-manifest entries". Criterion 1's "every other unit's bytes unchanged" is testable, but whether a re-recorded unit updates weave-manifest bytes in place or rewrites the file is unstated; the spine reads weaveManifestSlugs (audit-core.ts:583-597), so a manifest rewrite that changes ordering or unrelated fields would pass the slug check while breaking byte-stability of sibling recordings. Pin: manifest rewrite limited to the named unit's entry.

## D4: product criterion 1 tests preview/plan agreement but not the stub path

site-draws.ts:857-858 passes `{persona_id, brand_archetype}` and generate-sitemap.ts:756 prefers `input.persona`; the K3 fix must either load the drawn persona record (site-draws already draws it) or keep titleize in preview and post-check. Criterion 1's "preview and committed plan agree" holds either way, but a preview that silently titleizes about pages while agreeing-by-happenstance is not caught: name the mechanism (persona record carried to generateSitemap) or add the negative check that preview title equals identity about_title, not titleize output.

## Accepted

Split into machinery leaf plus product leaf, K1/K2/K4/K5/K6/K7 disposition, fork quotes verbatim, blocked-by wiring, no named test files or counts.
