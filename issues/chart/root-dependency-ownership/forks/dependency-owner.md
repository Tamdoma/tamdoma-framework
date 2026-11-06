# Dependency owner on a shared root name

## Question

1. Who owns a root `package.json` dependency name that both the release and the consumer's own root site declare? 1a (rec) the framework, as today (operator Q39), and the refusal names the name as framework-owned and the two routes out; 1b the consumer wins on a markerless overlap and its value is kept; 1c the framework moves astro and @astrojs/sitemap out of its root manifest.

### Carries

- Signposts (forks/signposts.md, Taken): 4a a fix never widens what passes or drops a real failure signal; 5a framework code only.
- Operator decision Q39 (issues/closed/update-ownership/root-files/design.md, "Q39 A"): framework-owned keys are the `scripts` and dependency names in the installed or incoming release; consumer-only keys stay; a per-folder consumer `package.json` feature was not taken.
- Intake #565 (INTAKE.md).

## Findings

Single slot (A), read 2026-11-05 at 49c5e2f7c6. better-than-training unless marked.

- `root-files.ts` `planPackage` key loop: markerless, a differing overlapping name takes the release value only when HEAD equals a shipped value, else `refuse(... key + " consumer value never shipped")`, exit 1. Marker-backed, the same situation (HEAD present, installed missing, incoming differs) refuses `key + " newly claimed consumer name"`, exit 1. Later consumer edits of a framework name stop exit 2 and `--overwrite` takes the release value. So no path keeps a consumer value on a framework name. This is the Q39 design working, not a slip.
- One root `node_modules` holds one version per name. The framework needs `sharp ^0.35.4` at runtime (`_shared/scripts/photo-intake-optimizer.ts`, `video-intake-optimizer.ts`, `shared/favicon-marks/draw.ts`) and `astro ^7.3.3` for its own proofs (`run-internal-gate-function-proof.ts` writes an `astro/config` project). 1b would run framework scripts on the consumer's sharp 0.33 and widens what passes (4a).
- Framework-built sites never live at the root: `dev-build-astro/subroutines/phases/setup.md` writes `[output_path]/package.json` from `kit/pattern-package.json`. The 360wellness-v2 root site predates that layout. Moving the site's dependencies into the site folder's own `package.json`, or setting the root values to the release values, are the two routes that clear the refusal today.
- The printed reason says the value "never shipped", which describes the check, not the cause or the route. The reporter had to read `root-files.ts` to learn that the name is framework-owned.
- No test pins either reason string: grep for both strings under `.claude` finds only `root-files.ts`; the fixtures in `admin-factory-update/test/run-fixtures.ts` judge exit codes.
- 1c: `astro` and `@astrojs/sitemap` back framework tests and proofs at the root; moving them means new per-fixture manifests and lock handling for a single consumer layout.

## Taken

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. The framework keeps ownership of every dependency name the release declares, as Q39 decided. Both refusals for a consumer value on a framework name (markerless "consumer value never shipped" and marker-backed "newly claimed consumer name") become one reason that names the key, says the release owns that name at the root, and gives the two routes: move the site's own dependencies into the site folder's `package.json`, or set the root value to the release value. Exit 1 and `--overwrite` not applying stay unchanged. Decided by signpost 4a (nothing new passes) and by the operator's Q39. Reason: the refusal is correct, and the defect is that it gives no cause or route. Rejected 1b (runs framework scripts on another sharp, widens what passes, reverses Q39). Rejected 1c (new manifests and lock work for one legacy layout, removing nothing). Accepted cost: a consumer with a root site must move it or move to the release versions.

Correction 2026-11-05 after leaf drafting, A's, restating 1a with no new mechanism: the same two refusals also cover `scripts.<name>` keys (`collectKeys` adds scripts names to the same loop). The one reason text names the key and the release's ownership of it at the root; for a `dep.` key the routes are moving the site's dependencies into the site folder's own `package.json` or setting the release value, and for a `scripts.` key they are renaming the consumer script or setting the release value.
