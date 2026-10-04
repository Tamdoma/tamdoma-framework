# Q29 who publishes the analytics install: slot C

2026-10-04, HEAD 89714d0ae.

## Answer

29b, with one change: move preflight and execute to before `page-assembly-prep`, not only before `deployment-prep`. Then page-assembly-prep installs the component with the real ID (the original 26a), and no install phase or publish phase is added.

## Evidence for 29b

- E1 Nothing in preflight or execute needs a live site.
  - Route `preflight` is `[api/check-credentials]` (`arch-create-analytics-config/SKILL.md:169-170`). It reads env vars and the integrations file.
  - Route `execute` uses the URL once, as the GA4 stream `defaultUri` (`resolve-target.md:172`). A agrees.
  - The "live" criterion (`local-business-website.md:1433`) comes from the prerequisite "Website is live (for GSC site verification, optional but recommended)" (`:1164`). The subroutine for that, `api/gsc-site-check`, is in no route.
  - The criterion already contradicts its own input. It says "production URL" and the input is the `workers.dev` URL (`:1428`).
- E2 The production domain is known before the build in every blueprint. dev-build-astro requires `site_url`, "Canonical site URL ... written to `<output_path>/.env` as SITE" (`SKILL.md:76-78`). local-business also records `custom_domains` and `canonical_host` at `deployment-intake`, phase 27 (`:949,970-971`). national-brand and ecommerce have no deployment-intake phase, so `site_url` is their source.
- E3 The production domain is the better value. Today the GA4 stream is created with the preview URL.

## Problems with 29b as written

- P1 "Install right after execute, before deployment-prep" still puts the install after render-verify, seo-validation and the post-build gate. It still needs its own build and checks, and it is a second writer of `BaseLayout.astro` outside the 9a owner. Moving execute before page-assembly-prep removes all three. The post-build consent check then covers the real output (`verification-gates.md:308-309`), and bring-up's first push publishes it.
- P2 Position per blueprint, if moved before page-assembly-prep: local-business after `deployment-intake` (27). national-brand and ecommerce after `analytics-config` (26). In all three it sits before `page-assembly-prep` (33, 32, 32).
- P3 The `:1433` criterion and the `:1164` prerequisite must be removed, and `website_url` in the handoffs (`:1131,1428` and the same lines in the other blueprints) becomes the production URL. Otherwise preflight blocks.
- P4 emdash-cms attaches "after analytics-apply-execute" in national-brand (`:245`), ecommerce (`:243`) and the landing page (`:192`). After the move its launch phases would insert before the site is built. Retarget to after `deployment-bringup` in national-brand and ecommerce. `emdash-cms/extension.md:5` names the old points.
- P5 Landing page. Its three analytics phases are operator console imports into a shared container, not API creation (`advertising-landing-page.md:902-960`). The public ID is in the integrations file before the build (`:915`). `analytics-apply-verify` checks live offer routes (`offer-import-verify.md:63-76`). So nothing needs to move there. Leave its order as it is, and page-assembly-prep reads the ID from the integrations file. On a bound offer that joins a hub the install is not applicable (my final-shape P5).
- P6 Gate and contract rows move with the phases: `analytics-apply-output` and rows `local-business-website.md:1502-1503` pair execute with `site-client-review`.
- P7 Real Google resources are created before the site exists and before the client has seen it. An abandoned build leaves a published container. The credentials checkpoint also comes earlier. The declined branch works the same as today.
- P8 Still open from my final-shape check under either option: the `execute` route must also deliver `api/resolve-target` and `output/write-deliverables` (P3 there), apply-config must read the branch artifact and end as not applicable when declined with no ID (P4 there), and the event markup needs an owner (P6 there).

## Problems with 29a

- It adds two phases to four blueprints and a new dev-cf-workers-deploy route.
- The installed `<head>` is never seen by render-verify or seo-validation.
- In national-brand and ecommerce the new publish phase is the only thing between execute and go-live, and `phases/go-live` "remains blocked until the config-sync durability model is settled".

## Most important

Nothing in preflight or execute needs the live site (E1), and the production URL is known at build time (E2). So the accounts can be created before page-assembly-prep, and the install goes back to the one phase that already owns `BaseLayout.astro`.
