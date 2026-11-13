# Focused final-shape check 4, fork website-proof, slot D

Checked against HEAD 90c634004c by reading the named files. Nothing was run against a consumer site. No `.env` file or token was read.

Summary: the deploy attachment reaches every pre-go-live path, and it resolves my E1 to E6 from check 3. Two things still fail: S4-5 leaves no route that produces a passing first build, and S4-6 cannot handle its own #587 case.

## [S4-1] One shared product

none.

## [S4-2] Attachment in `deploy-core.ts`

Reach: none. `bring-up` uploads the local assets directory with `wrangler deploy`, `review-deploy` ends every fix-loop round, and `go-live` is the cutover. Render-verify repairs (my E1) run before `deployment-bringup`, so bring-up now covers them. No website blueprint dispatches `dev-cf-pages-deploy`.

Two disagreements on placement and consumers.

- G1. The placement rule "after the join and EmDash branches return and before the first external call" does not describe two of the three functions.
  - `runReviewDeploy` has no join branch and no EmDash branch. After `readProjectConfig`, `readRegistry` and `resolveAccount` it calls `resolveTransportRemote` (an injectable dependency), then writes `deploy.yaml` with `review.mode: on` (`writeYamlAtomic`) and the wrangler config (`writeFile`), then `expectedReviewCommit` and `client.triggerBuild`. The check must run before `resolveTransportRemote` and before the two local writes, or a halt leaves `review.mode: on` written.
  - `runGoLive` has no early EmDash return. EmDash is handled inline (`configDeclaredEmdash`). The skip must be a runtime test at the call, as S4-7 says, not a position.
  - `runBringUp` and `runGoLive` call `assertWranglerVersion`, which runs the local wrangler binary, before any network client. The leaf criterion says "before any ... wrangler call", so the check goes before that call too.
- G2. Existing tests are all in scope. `test/deploy-core.test.ts` builds its fixture with `projectConfigPath: path.join(root, ".spec", "workspaces", "website", "infrastructure", "deploy.yaml")`, and `grep -c 'runBringUp(\|runReviewDeploy(\|runGoLive(' test/deploy-core.test.ts` returns 155. Each static call now needs a passing dist or an injected check. The shape should bind that the check is an injectable dependency on `BringUpDependencies`, `ReviewDeployDependencies` and `GoLiveDependencies`, and name the test file as changed.

Also to check, not proven a defect: `dev-cf-workers-setup/scripts/setup-core.ts` emits smoke bring-up handoffs that run `run-bring-up.ts` with an operator-supplied `project_config_path`. A smoke project under `.spec/workspaces/website/` would enter the check.

Blocks a working consumer: unproven either way. K6 states "no browser run of the check against their dists". Stopsol has a local `website/dist` and `node_modules/@playwright/test` (checked by `test -d`), so a prototype run is possible now. Without it, signpost 6a rests on a read of two header lines.

## [S4-3] Registry gate dropped

none.

## [S4-4] `apply-site-annotations` attachment dropped

none.

## [S4-5] Producer reshaping dropped

One disagreement. G3: dropping the route merge is right, but dropping the producer fix with it leaves no route that builds a passing dist on a first build.

- `forms.yaml` is written by `development-forms-declaration`, after `development-page-assembly-finalize` has built (`finalize/page-assembly-finalize.md`: "Never write `forms.yaml` here").
- The only CSP compile is in `phases/setup.md` "Pre-build CSP policy". `phases/build-verify` and `finalize/forms-declaration.md` name no compile and no rebuild.
- `write-policy.ts` `BASELINE` is `default-src 'self'`. The Botpoison `script-src` and `connect-src` grants come only from `formsContributions`, which needs `--forms`.
- So the dist that reaches `bring-up` on a new site with a Botpoison form lacks those grants. Under S4-2 that is a certain `FORM_DELIVERY_FAILED` halt, and the remedy "run the canonical build" does not fix it, because no build route recompiles.

K6 does not answer this. It reads two sites deployed in October. Stopsol's headers were "compiled at deployment-prep", a step that no longer writes `_headers` (`emit-deploy-config.md` step 2: "Prep never writes `public/_headers`").

Option that keeps the closed decision: `phases/build-verify` runs the compile of `phases/setup.md` immediately before `astro build` (shape 3 had this and nobody contested it), and the three build blueprints add one `build-verify` route phase after `development-forms-declaration`. No handoff gains a second root.

## [S4-6] Post-go-live step in `targeted/apply-change`

Three disagreements.

- G4. The condition "a static site whose dist has a form" fails the #587 case. #587 was a targeted edit that added forms. Before that edit the dist has no form, so the step is skipped. The condition must be read on the dist built after the change, which means the build always runs, or the condition must be on the source.
- G5. `phases/setup.md` "Pre-build CSP policy" gives a canonical path only for `--forms`. For the others it says "`--analytics` for `analytics-config.yaml`", "`--font-delivery` for `_font-delivery.json`" and "one `--embed <note path>` per provider-embed note", with no location. The analytics path is a blueprint phase input, which the `apply-change` handoff does not carry. A compile with fewer inputs narrows the policy on a compiler-owned site (my E7).
- G6. A form added by `apply-change` is not in `forms.yaml`. `finalize/forms-declaration` is its single writer and reads the assembly log. On a compiler-owned site the compile cannot grant the new form's origins, so the check fails and the step has no producer to fix it.

## [S4-7] Scope from `project_config_path`

none. The deploy test fixture uses the same path convention.

## [S4-8] EmDash skipped

none.

## [S4-9] Block changes

One disagreement. The list omits the new halt for a missing or empty local dist on all three routes, dry run included. clinique-la-roya meets it on its next deploy (K6). Under G3 the list should also say that a first build with a Botpoison form halts at `bring-up` until the producer is fixed.
