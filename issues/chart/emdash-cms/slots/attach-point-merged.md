This round revisits where the EmDash steps plug in. The operator asked whether client review runs on the static site ("Am I correct?") and whether EmDash should come after production. All three slots checked three points. Paths under `.claude/` unless noted, read 2026-09-29.

### 1 · Where do the EmDash steps plug in?

Any attach point works mechanically, including after the last phase (hooks/infrastructure/phase-actor.ts:423-432, hooks/tests/extension-verify-gates.test.ts:145-173) (B,C). The difference is what runs after the switch. The website tail is: SEO audit offer, a live crawl of the domain, SEO fixes, then submitting the sitemap URLs for indexing (workspaces/website/blueprints/local-business-website.md:229-246, workspaces/seo/blueprints/technical-seo-audit.md:10-19, skills/dev-index-urls/SKILL.md:17-22). Only local-business has a `site-client-review` phase (local-business-website.md:218-228). The other three go analytics, then go-live.

Research: operator · "The initial review process will be before the site goes live, so everything will be done on static content" (2026-09-29) · better-than-training · phase order above, deploy-core.ts:537-545,1660-1675,1754,1886, packages/core/src/astro/routes/api/setup/admin.ts:32-69 (no setup token or env guard), packages/core/src/transfer/format/settings.ts:36 (setup state never transfers) · A's end-of-blueprint idea was rejected by B and C. The recommendation moved to the middle point.

- **O1 (A's idea, rejected by B,C)** After `url-indexing` (landing: after go-live). Review, go-live and SEO stay static. But the SEO crawl, fixes and indexed sitemap then describe the static site, not the one shipped. The deploy skill must switch the live site's runtime and prove it in a second production release (B,C). Rollback keeps D1 edits but serves stale static content, so two content sources conflict (B). The setup page opens on the live, indexed domain.
- **O2 (recommended, A,C; B's pick if static review is firm)** After client review, before go-live: after `site-client-review` in local-business, after `analytics-apply-execute` in the other three. Client review, Lens and the review repairs stay static, so content is final before conversion and no re-import runs. EmDash then deploys to the same Worker on the workers.dev address, the agency admin claims setup there, content is imported and first-boot checks run. Go-live attaches the domain once, to the EmDash site. SEO audit, fixes and indexing run on the site that ships.
- **O3 (current lock, B's first choice)** After `deployment-bringup`. The client reviews the real EmDash site and admin before launch. But Lens must work on live pages, review repairs must go through the CMS, and the first static deploy is thrown away.

Pitfalls:
- O2 still needs the deploy skill to redeploy the existing workers.dev Worker with the EmDash profile. That's a bringup rerun with `runtime: emdash`, smaller than O1's live swap (C).
- The extension turns off the static review wrapper before converting (B).
- Under O2 the client approves the static site and first sees the admin at handover. An editor-acceptance checkpoint inside the extension (sign in, edit, publish, check the page) covers that for all four blueprints, including the three without a client-review phase (B,C).
- SEO fixes after go-live then edit an EmDash site. That's the content-authority question.
- EmDash has no setup token. Anyone can claim the empty site until setup completes (setup/admin.ts:34-69). An unpublished address is not protection. A verified access gate must cover every reachable hostname and setup route before the empty site is exposed (B). The gate design is settled in editor-access.
- Rollback keeps D1 and R2 and needs an explicit recovery policy, because a static rollback serves stale content (B).

Effect on answers already given:
- Deploy round 2a (Lens under live pages) is no longer needed under O2.
- 3a (one Worker, one database, site-URL switch at go-live) stays.
- Lock 4a (GitHub or Google first admin on workers.dev) stays. Moving EmDash later doesn't require passkey-first (B).

Reply `O2`, `O3` or `O1`.

Challenge check
- B's first choice is still O3: the client reviews the exact thing that ships. C and A answer that content and templates are identical, and first-boot checks plus the editor-acceptance checkpoint cover the runtime.
- The operator's "EmDash after production" reading matches O1. Its real cost is a live-domain runtime switch and SEO evidence for the wrong site, not the review process.
- Rebuttals (`attach-point-rebuttal-{B,C}.md`) corrected: setup gate is access control, not obscurity (B), rollback keeps D1 edits (B), no extra deploy action proven necessary (B), static review is the operator's question, not a settled decision (B). C had no disagreements.
