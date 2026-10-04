# Final-shape check: leftover owners, slot C

2026-10-04, HEAD 89714d0ae. Problems only. 24a, 25a, 27a: no problems. All below are about 26b.

## P1 "Before site-client-review" fits one blueprint of four

| Blueprint | execute | next phases | emdash-cms attach point |
|---|---|---|---|
| local-business-website | 42 | site-client-review 43, go-live 44 | after site-client-review (`:254`) |
| national-brand-website | 41 | go-live 42 | after analytics-apply-execute (`:245`) |
| ecommerce-website | 41 | go-live 42 | after analytics-apply-execute (`:243`) |
| advertising-landing-page | 34 (`offer-import`) | analytics-apply-verify 35, go-live 36 | after analytics-apply-execute (`:192`) |

- Only local-business has `site-client-review`. The shape must say "right after `analytics-apply-execute`" for the other three.
- In three blueprints emdash-cms inserts its phases at "after analytics-apply-execute". Its first phases are `emdash-launch-preflight` and `emdash-convert`. The shape does not say whether the install runs before or after them. Move those three attach points to the new phase, or the order is undefined.
- Landing page: `analytics-apply-verify` runs a live tracking check against the published site (`offer-import-verify.md:63-76`, `verify-offer-tracking.ts --base-url {live_url}`). The install and its deploy must sit between execute (34) and verify (35), or verify fails.

## P2 Nobody in the shape can push and wait for the build

- dev-build-astro has no commit or push step. No `git push` or `git commit` text exists in the skill.
- dev-cf-workers-deploy pushes in two places. Bring-up pushes HEAD (`scripts/libraries/repo-provision.ts:237`). `phases/review-deploy` does "exact-file commit scope, remote production-commit equality before build trigger, build success" (`review-deploy.md:29`, `SKILL.md:194,296`), but it also enables the Lens wrapper and probes Lens injection.
- `phases/review-deploy` is in no route. The skill's routes are `default`, `prep`, `bring-up`, `go-live` (`SKILL.md:160-170`).
- `phases/go-live` says it "remains blocked until the config-sync durability model is settled" and has no commit step in its text. I found no "commit-and-await-build" there.
- So "the push rebuilds the preview" has no owner. A dev-build-astro phase can edit and build locally. The push and build wait need a dev-cf-workers-deploy step. Either the new phase is two phases (install on dev-build-astro, then a deploy phase), or the deploy skill gets a route for a plain source push without Lens. In national-brand and ecommerce nothing between execute and go-live pushes today.

## P3 The ID is not recorded, and the gate after execute already expects it

- Route `execute` is `[apply/execute-api-sequence]` (`arch-create-analytics-config/SKILL.md:171-172`). Its outputs are `created_resources`, `trigger_id_map`, `published_version` (`execute-api-sequence.md:23-32`). It returns text and writes no file.
- `outputs.json` is written by `output/write-deliverables` step 7 (`write-deliverables.md:141-157`), which is only in `default` and `plan`. The template has the IDs: `container.public_id`, `data_stream.measurement_id` (`kit/templates/outputs.json.j2:10,20`).
- The existing gate `analytics-apply-output` between execute and site-client-review fails when apply was elected and `outputs.json` is missing (`verify-analytics-apply.js:93`, contract row `local-business-website.md:1503`).
- Fix that fits the taken rules: add `output/write-deliverables` to the `execute` route. Then apply-config's ladder reads `outputs.json` first, as written today (`apply-config.md:130-148`). No new record is needed.
- The public ID comes from `api/resolve-target` (`resolve-target.md:109,160`), which is in no route either. The catalog says it runs "at the head of Phase 5 (apply)" (`SKILL.md:195`). The `execute` route needs it too, or there is no ID to write.

## P4 "The ID exists when the code goes in" is false on two branches

- Declined branch: the operator has no API credentials. No `outputs.json` (`contracts.md:273-274`). The ID is in the branch artifact when the operator put it in the integrations file (`check-credentials.md:118,273-274`). D&R was this case and has a real ID.
- Declined with no ID: the operator ships without analytics. apply-config then asks the user and halts with `MISSING_ANALYTICS_ID`. That blocks go-live for a site that is meant to ship without analytics.
- The shape names the integrations file for the landing page only. It is needed for every blueprint. apply-config's ladder must read `analytics-apply-branch.json` after `outputs.json`, and the phase must end as not applicable when the branch is `declined` and no ID exists. Q28 is closed only with that rule.

## P5 Offer runs on the landing page

- A bound offer joins an existing hub site (`advertising-landing-page.md:844`). The shared container is the hub's (`:910,915`), so the hub already has the component.
- The taken rule from the component-build split says offer runs leave shared `BaseLayout.astro` and `app.css` alone (`font-setup.md:61-63`). The install phase must end as not applicable on a bound offer with a recorded hub.
- Landing step 5 still says "Implement analytics hooks ... place a per-offer privacy page" (`:805`). The per-offer privacy page is not analytics install. It stays in page assembly when the prose is trimmed.

## P6 Event markup has no owner once page assembly drops analytics

- The click handler needs `data-track-cta` and `data-cta-location` attributes on buttons (`gtm.md:219-229`).
- That rule appears only in the analytics subroutines and in arch-create-analytics-config. No component or page subroutine has it.
- The recheck says the markup is "independent of the ID". True, but with 26b the only worker that receives the rule runs after every component and page is built and verified. It would edit shared components after render-verify.
- The shape needs one line: who adds the attributes. The cheapest is a short rule in component-build, read from `analytics_config_path`.

## P7 The step's own check needs a build, and the route has none

- `verify-consent-lifecycle.js` and `verify-analytics-id.js` read built HTML in `dist` (`:49-51` in both).
- The `analytics` route has four analytics entries and no build step. The phase must build before it checks, and before the push, or a broken BaseLayout edit is first seen in the remote build.
- `verify-analytics-id.js` is referenced only from apply-config. Under 26b it is the one check that proves the real ID is in the built pages. Name it in the shape next to the consent check.

## P8 Checks that run before the phase

No blocker found. Three notes:

- render-verify: no analytics check in test-verify subroutines.
- seo-validation: `validation/security-audit` checks CSP completeness against `security.csp_hints` in the config (`security-audit.md:151-161`), and deployment-prep copies `security.headers` into `public/_headers` (`emit-deploy-config.md:111`). Both read the config, not the component. They pass before the install and stay correct after it.
- Post-build gate: the consent check passes when no analytics output exists (`verification-gates.md:308-309`). Under 26b that is the correct result at that point. But nothing after the install re-runs render-verify or seo-validation, and the install changes the `<head>` of every page. The phase's own build, consent check and ID check are the only proof.

## P9 Smaller items

- Contract rows `local-business-website.md:1502-1503` pair `analytics-apply-execute` with `site-client-review`. A phase between them changes both rows.
- dev-build-astro requires `component_library_path`, `composition_maps_path` and `writer_content_path` for any phase in the three website blueprints (`SKILL.md:113-127`). The install phase's handoff must carry them though it uses none.
- Size is fine: route `analytics` with four entries is about 80,900 chars.

## Most important

P2 and P3. As recorded, the new phase cannot push, and the ID it should read is written by a subroutine the `execute` route does not deliver.
