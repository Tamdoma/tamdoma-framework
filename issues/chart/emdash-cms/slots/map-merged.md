# Merged territory map: EmDash CMS extension (2026-09-29)

Inputs: map-A.md, map-B.md, map-C.md (blind). Attribution = slots whose maps state the point.

## Shaping facts
- EmDash runs inside the Astro app, needs output:"server" + Cloudflare adapter + React; prerendered pages lose edits until rebuild, and lose preview/drafts/visual editing (A,B,C; docs concepts/architecture, PR #3281).
- dev-build-astro is static-first: pages import one JSON from src/data (verify-astro-architecture.js check #3), gates read dist HTML (verification-gates.json, build-verify.md:137, verify-page-map.js:34) (A,B,C).
- Extensions can only insert phases after one after_phase; contributions never dispatch or merge; only an explicit route on an inserted phase loads non-default subroutines; inject-context.ts:129-140 cannot find inserted phases without handoff.route (A,B,C). One extension_points entry per after_phase (C; extension-verify-gates.test.ts:165-174).
- Deploy skills are assets-only: prep rejects main, go-live proves main_absent/assets_binding_absent (deploy-core.ts ~559, :1754); project-deploy.schema.json has no bindings; Lens review wrapper delegates to env.ASSETS.fetch (kit/lens-review-worker.mjs:31) (A,B,C).
- Batch workers map unit_type to fixed static subroutines and ignore routes (dev-extract-batch/SKILL.md:13, dev-assemble-batch/SKILL.md:24, inject-context.ts:157-177) (B,C).
- EmDash 1.0.1 released 2026-09-28; 1.0.0 is a deprecated mispublish; pin exact (C).

## Forks (order to take)
1. runtime-shape: SSR vs prerender+rebuild (SSR: A,B,C); convert finished static site vs EmDash-shaped from scaffold (convert: A,C; B wanted model settled before extraction but concedes mechanism); attach point (A: after development-forms-declaration; C: after seo-validation / landing pre-deploy-validation); cache policy (A,C: Workers Cache day one; B: no full-page cache until proven).
2. extension-routing (separate chart): inserted phases resolve their route in inject-context (C L1) vs orchestrator overlay setting handoff.route (A); schema/doc truth for contributions and phase subroutines (C L2), meta-create-extension test path (C L3, A agent).
3. content-model: pages+blocks mirroring composition-data-v1 (A,C) vs code-owned layouts with field-only editing (B); what editors may create/rename/delete (B F6); singleton guard (A F3, C P26); chrome to menus/settings/widget areas + custom site fields beyond fixed settings keys (A,C).
4. content-authority: D1 authoritative after first seed (A,B,C); post-launch targeted edits (apply-change, site annotations, missing-fields, seo-fix) through EmDash API in scope (A) vs fog (C G4).
5. media: R2 media library (A,B,C); seed $media rejects local paths (#3606) -> CLI upload + id patch (B,C); delivery cache (/_image max-age=0, #3159) (A).
6. verification: crawl a locally booted seeded preview into dist-shaped HTML (A) + diff against archived static dist (C) without weakening static checks (B).
7. deploy-runtime: config-driven worker.runtime in dev-cf-workers-deploy (C, A) vs CMS deploy path (B); Lens review under SSR (B); review vs prod D1 and site_url cutover (A,C P20,P22); per-client account and D1 10-per-account free cap (C P25).
8. editor-access: passkeys, agency first admin, client Editor (A,C) plus transactional email for invites/recovery (B) vs copied invite links (C); setup takeover guard (A,C); post-bringup phases (C G6).
9. admin-branding: admin {logo, siteName, footerLabel, favicon}; whose brand (A); accept #3599/#3476 gaps (B,C).
10. seo-surfaces: EmDash owns sitemap/robots (C), homepage missing from sitemap #3426 (A,C); _redirects/_headers under a main Worker unproven (A,C G7); CSP hash for toolbar (A,C).
11. scope: landing blueprint (B,C include; A deferred); ecommerce boundary (B,C); blog when IA has none (A); technical-seo-fix out (A,B,C).
12. operations: backup/restore proof, EmDash upgrades and core migrations ownership (B F12, C Q4).

## Off route
- Satellite networks (operator 2026-09-29).
- Ecommerce selling (operator lock).
- technical-seo-fix retrofits of existing sites (A,B,C).
- Sandboxed plugins / Workers Paid requirement (A,C).

## Fog
- Local image bytes into R2 at first boot (C G2).
- Markdown to Portable Text fidelity (C G3).
- Local preview command for verify (C G5).
- _redirects/_headers precedence under a main Worker (C G7).
- National-brand many-locations query limits (C G9).
- Forms declaration under SSR (A, C Q5).
