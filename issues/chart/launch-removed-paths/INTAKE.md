# Intake: launch-removed-paths

## Scope
Launch commits the files a conversion removed, so a converted site with a deleted static page serves the collection route and first-boot passes. One standalone issue, completion owner for #119. Unblocks emdash-offer-join (with #120 and the prep-compare chart).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#119
- Operator: 2026-10-02 "Also, check the new issues that were just pulled. Let's chart them out so we can unblock the issues that are blocking currently", split answer "go"

## Source: Tamdoma/tamdoma-framework#119
# EmDash launch commit leaves out files removed by conversion, so /about serves an empty page and first-boot fails

Source: Tamdoma/tamdoma-framework#119
URL: https://github.com/Tamdoma/tamdoma-framework/issues/119

Unverified intake.

## Observation
In the emdash-offer-join U7 live run 1 (2026-10-02), launch committed only the conversion receipt's `written_paths` and never its `removed_paths`. `write-profile` deletes the static `src/pages/about.astro`, but the launch commit leaves the deletion out. The stale file takes priority over `[slug].astro`, so `GET /about` returns 200 with an empty body and first-boot fails with `FIRST_BOOT_COLLECTION_DRIFT`.

## Location
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts`, around lines 587-599 (reads `written_paths` from the conversion receipt).
- Workflow: EmDash conversion, then launch, then first-boot.
- Merged owner leaf: `emdash-launch`.
- Evidence: `issues/open/emdash-cms/emdash-landing/emdash-offer-join/implementation/hub-run/run1-launch-core-removed-paths-mismatch/`.
- Report: `issues/open/emdash-cms/emdash-landing/emdash-offer-join/implementation/report.md`, section "U7 live run, Run 1".

## Reproduction
Convert a site whose conversion removes a static page (for example `src/pages/about.astro`), launch it, then run first-boot. Seen in U7 run 1. Frequency: Not provided.

## Expected behavior
The launch commit includes the files the conversion removed, `/about` serves the collection page, and first-boot passes.

## Urgency
Blocks `emdash-offer-join` (failed at check.fix), criterion 1 of its live U7 run. Workaround used in run 2: a scratch fixture without `about.astro`, not committed (`hub-run/scratch-fixture.diff`).

## Source: operator 2026-10-02
Also, check the new issues that were just pulled. Let's chart them out so we can unblock the issues that are blocking currently

Split answer: "go" (A1 #119 handoff, A2 capture-hang next, A3 #120 chart, A4 prep-compare chart).

## Agent findings
- (A,B) launch-core.ts:587-599 reads only `written_paths` and passes them to `commitExactFiles` (dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:183-201). `removed_paths` (export.ts:248) is never read. write-profile deletes src/pages/about.astro (write-profile.ts:520-535,633-635).
- (B) Owner: merged emdash-launch. Its brief criterion 4 names a written-path-only commit (emdash-build/emdash-launch/brief.md:33-34). New fix leaf, no reopen (akrogon failed-leaf-routing fix-routing.md Q2-A).
- (B) The recorded receipt lists 20 removed paths, mostly untracked `dist/` build output (hub-run/run1-launch-core-removed-paths-mismatch/evidence/conversion-receipt.json).
- Territory map shared with the #120 and prep-compare charts: slots/map-B.md, map-merged.md, map-rebuttal-B.md.
