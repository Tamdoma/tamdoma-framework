# Focused final-shape check 5, fork website-proof, slot D

Checked against HEAD 90c634004c by reading the named files. Nothing was run against a consumer site. No `.env` file or token was read.

Summary: S5-1, S5-3 and S5-4 hold against the code. S5-2 has one defect: the compile it adds to `phases/build-verify` also runs on a route whose handoff carries none of its inputs.

## [S5-1] Verdict is the form outcome

none. The Botpoison marker is right: `_shared/libraries/formspark/INDEX.md` and `_shared/subroutines/forms/formspark.md` both name the static binding `data-botpoison-public-key` on the form. A blocked SDK script then shows as a POST without `_botpoison`, and a blocked challenge as no POST or no field, so #587 fails either way.

## [S5-2] Producer step in `phases/build-verify` and new blueprint phase

Phase placement: none. The new phase sits before `development-render-verify`, which wants a freshly rebuilt dist. `blueprint-checkpoint-cadence.test.ts` pins checkpoints only, so a non-checkpoint phase causes no drift there.

Two disagreements.

- H1. `phases/build-verify` has a third caller that the shape does not name, and its handoff carries no contribution inputs. `extensions/redirect-continuity/extension.yaml` phase `redirect-rebuild` runs `dev-build-astro` `route: build-verify` with inputs `project_path`, `schema_recommendations_path` and `meta_mapping_path` only. That extension attaches after `apply-approved-fixes` in `technical-seo-fix.md`, so it runs on live sites after go-live.
  - `write-policy.ts` is "the single author of the whole _headers file" (file header comment) and starts from `BASELINE`, `default-src 'self'`. A compile with no `--analytics` and no `--forms` writes a baseline-only policy over the site's working `public/_headers`.
  - Nothing fails afterwards. `csp-freshness` in `post-build-gate` runs "with the same contribution input flags used by the pre-build write-policy step", so it agrees with the narrow compile. Under S5-1 a blocked analytics loader is a listed violation, not a failure.
  - On a site with a hand-written `_headers` (the yalepest shape) the same run replaces the file. Shape 4 had the guard "only when `csp-policy.json` exists". Shape 5 lost it.
  - Fix with fewest parts: `phases/build-verify` compiles only when its handoff carries the contribution inputs. `redirect-rebuild` carries none and behaves as today. The new phase and `page-assembly-finalize` carry them and compile.
- H2. Two of the four inputs have no declared key. `phases/build-verify.md` declares `analytics_config_path` but no key for the forms declaration, font delivery or embed notes (its `inputs` list). `font_delivery_path` exists only on `phases/font-setup.md`. `phases/setup.md` "Pre-build CSP policy" gives a location for `forms.yaml` and none for embed notes. "The contribution inputs the blueprint already passes to its build phases" is true for analytics only. The shape must name the keys and say where embed notes live, or state that the compile takes `forms.yaml` from its canonical path and the rest from the handoff.

Consumers to update, not named in the shape: `dev-build-astro/kit/ownership-record.md` (the `phases/build-verify` row lists `development-page-assembly-finalize` as its only phase) and `workflow/scripts/run-formspark-build-wiring-proof.ts` (walks `development-forms-declaration` by name, three uses; to check whether it asserts what follows).

## [S5-3] Move to `remediation-coverage`

none. `verify/remediation-coverage.md` step 2 "INTEGRITY CHECK" has the `npm run build` line and its own EmDash branch, and `grep -rn 'route: remediation' workspaces extensions` returns only `technical-seo-fix.md`. With the redirect-continuity extension attached, the order is `apply-approved-fixes`, the extension phases, then `verify-applied-fixes`, so the check reads the last build.

One note under H1: the stated remedy "rebuild through route `build-verify`" would overwrite a hand-written `_headers` unless H1 is fixed.

## [S5-4] Placement per function

none. Verified in `deploy-core.ts`:
- `runBringUp`: `runJoinBringUp` return, `runEmdashBringUp` return, then `if (!dryRun) await assertWranglerVersion`.
- `runReviewDeploy`: `readProjectConfig`, `readRegistry`, `resolveAccount`, then `resolveTransportRemote`, then the two writes.
- `runGoLive`: the `if (!confirmed || dryRun)` return comes before `assertUploadKitWorkingBytes`, `assertMediaKitWorkingBytes` and `turnReviewModeOff`. Only `client.dnsRecords` reads run before it.

## [S5-5] Injection seam

none.

## [S5-6] Two halt codes

none.

## [S5-7] Launch and bound

none.

## [S5-8] Owned consumers

none. `test:cf-workers-deploy` exists in `package.json` and is part of `framework:verify:core`.

## [S5-9] Block changes

One addition, following H1: until it is fixed, the list should say that route `build-verify` now rewrites `public/_headers` on every caller, including post-go-live redirect rebuilds.
