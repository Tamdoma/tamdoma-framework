# Design: noindex-dist-root

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Noindex scan root (#270, no fork, A,B)
Verbatim from [merged](../../../../chart/check-accuracy/slots/forks-merged.md): "both callers use `assetsDirectoryFor` (`deploy-core.ts:409`). A missing required build root is a named failure, and zero HTML stays distinct from an indexable page. Prep must not claim a scan before a build exists (B). Fix the `project_root` wording in `emit-deploy-config.md:49-50` (A)."

### Other check-accuracy decisions
Excluded: owned by the sibling leaves coverage-roles, meta-summary-table, template-faq-headings, schema-guide-types, font-variables, mockup-dependency-kinds, motion-probe-scroll, component-loader, gate-anchors-labels, media-identity, fidelity-wrapper-root, extracted-entries, body-links.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: a real local Astro build of a small project in a repo subfolder and at the repo root, inside the test's temporary directory, read by both real callers. The deploy itself is not run, and no Cloudflare call is made.
- Synthetic, labelled: one indexable page, a missing build folder and zero HTML pages.
- Proof extends `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, whose noindex cases currently expect a missing folder to read as not all-noindex. That expectation is replaced with its reason (decision above).
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`detectAllNoindexDist`, its callers in `runPrep` and `runBringUp`, `assetsDirectoryFor`), its tests, and `.claude/skills/dev-cf-workers-deploy/subroutines/*/emit-deploy-config.md` `project_root` wording.

Literal interfaces: handoff inputs `project_root`, `output_dir`, `repo_subdirectory`.

States and their consumers: the scan result. Consumers: `assertSitemapFinalizerPair` and the `sitemap_skip` / `finalizer_contract_version` records at prep, and `verifyDeployedSitemap` at bring-up.

Exclusions: other deployment root readers.

Dependencies: none.

Phase behavior (A,B: [B leaf review](../../../../chart/check-accuracy/slots/leaf-review-B.md) F5):
- Prep may run before a local build, as documented (`emit-deploy-config.md:110`). With no build folder, or one with zero HTML pages, prep records the scan as not scanned or empty, claims no noindex skip and keeps requiring the finalizer pair (`deploy-core.test.ts:2798`, `:2808`).
- Bring-up runs after the build, so a missing build folder there is a named failure with the resolved path. Zero HTML pages there is reported as empty, claims no noindex skip and keeps the sitemap verification.
- Neither caller reads a missing or empty folder as an indexable verdict.

Open for the plan: none.
