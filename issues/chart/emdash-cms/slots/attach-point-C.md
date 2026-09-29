This round revisits where the EmDash extension attaches. The operator's model is "review on static, EmDash after production". A proposes attaching after the last phase. The mechanism allows it, but the code says the best point is between client review and go-live. Paths under `.claude/` unless noted; EmDash clone read 2026-09-29.

### 1 · Can an extension attach after the last phase, and what does the tail need?

Research: better-than-training · `hooks/infrastructure/phase-actor.ts:423-432` (inserted phases follow any baseline phase name, no "last phase" rule), `hooks/tests/extension-verify-gates.test.ts:154-171` (only "phase exists" and "no duplicate after_phase" are checked) · `workspaces/website/blueprints/local-business-website.md:231-246` (tail is `seo-audit-offer`, `seo-audit-call`, `seo-fix-call`, `url-indexing`), `workspaces/seo/blueprints/technical-seo-audit.md:10-19,63-65` (remote Screaming Frog crawl of the live domain), `skills/dev-index-urls/SKILL.md:17-22` (submits `https://<canonical_domain>/sitemap.xml` URLs) · field report `emdash-big-picture-pitfalls.md:40` (EmDash trailing-slash bug, fixed per site with `trailingSlash: 'ignore'` plus 301s).

Attaching after `url-indexing` is legal. The cost is what the tail proves: the SEO crawl, the fixes and the indexed sitemap all describe the static site. The EmDash Worker changes URL behavior (trailing slash), sitemap shape (per-collection sitemaps, `guides/seo.mdx:131`) and response headers, so the audit evidence no longer describes the shipped site, and the fix loop would have to be re-offered after the switch.

### 2 · What does a runtime switch after go-live do to the deploy skill?

Research: better-than-training · `skills/dev-cf-workers-deploy/SKILL.md:232` (prep must not emit `routes` or `custom_domains`), `scripts/deploy-core.ts:537-545,1886` (go-live renders the config with custom domains and deploys it), `data/project-deploy.schema.json` (`go_live` holds `durability_model` and `config_sync_smoke`) · `deploy-runtime-merged.md` 1a (one `runtime` profile).

After go-live the Worker config carries the custom domain. A switch after that needs a deploy that keeps routes, adds bindings and the entry file, and re-proves liveness on the domain. None of the four actions does this: prep forbids routes, bring-up targets workers.dev, review-deploy needs review mode on, go-live mutates DNS. A's plan adds a fifth action, `runtime_switch`, on top of the profile field. Rollback is a redeploy of the stored static config, which discards every edit made in EmDash after the switch.

### 3 · Setup window and first admin

Research: better-than-training · `packages/core/src/astro/routes/api/setup/admin.ts:32-45` (setup accepts the first caller until `emdash:setup_complete` or an admin exists), `packages/core/src/transfer/format/settings.ts:36` (`emdash:setup_*` never transfers, so setup cannot be done locally and imported), `packages/core/src/api/site-url.ts:23-31` (configured `EMDASH_SITE_URL` overrides the stored one, so the field report's "write-once poison" at `:44` holds only for the stored value) · lock 4a (OAuth first admin on preview).

There is no setup token or env guard. The window closes only by completing setup. On workers.dev the window is on an unpublished random host; after go-live it is on an indexed domain. Closing it earlier means a Cloudflare Access rule on `/_emdash/*`, one more account-level object. Passkeys created on workers.dev die at cutover, which 4a already absorbs with OAuth first.

### 4 · Options

- **O1 (A)** Attach after `url-indexing` (after `deployment-go-live` for landing pages). Review, Lens, go-live and SEO stay static. Costs: `runtime_switch` deploy action, SEO evidence for the wrong runtime, setup window on the live domain, rollback loses CMS edits, and the client never sees the admin before handover.
- **O2 (current 3a)** Attach after `deployment-bringup`. Everything downstream runs on EmDash, so SEO, indexing and client review describe the shipped site. Costs: Lens must wrap the SSR `fetch` (`deploy-runtime-merged.md` 2a), client-review repairs land in `src/data` and need a re-import or the content-authority path, and the static bring-up deploy is thrown away.
- **O3 (recommended)** Attach after `site-client-review`, before `deployment-go-live`. Client review and its repairs stay static, exactly as the operator set it up, so the content is final before conversion and no re-import runs. The extension then deploys the EmDash profile to the same Worker on workers.dev, the agency admin claims setup there with OAuth (4a unchanged), imports, and checks first boot at a checkpoint. Go-live attaches the domain to the EmDash Worker once, with `EMDASH_SITE_URL` rewritten. SEO audit, fixes and indexing run on the shipped runtime. Nothing is thrown away: the static preview is today's review deploy.

Research for O3: better-than-training · `local-business-website.md:220-234` (`site-client-review` precedes `deployment-go-live` with `analytics-apply-*` before it), `phase-actor.ts:423-432` (one attach point, all phases inserted there) · O3 removes the Lens-under-SSR work and the fifth deploy action.

### 5 · Pitfalls

- O3 needs one deploy action that redeploys the established Worker with a new profile without re-wiring Builds. That is a bring-up rerun with `runtime: emdash` and idempotent trigger handling, smaller than `runtime_switch` because no routes are involved.
- Under O3 the client approves the static site and first sees the admin at handover. If the operator wants the client to approve the admin, a checkpoint after first-boot checks shows it on workers.dev.
- Landing pages: `advertising-landing-page.md` has no `site-client-review`; attach after `analytics-apply-execute`, before `deployment-go-live`.
- Every option keeps the setup window open until a human finishes the wizard; the extension hands the operator the URL in the same phase and does not proceed until setup status reports complete.

Reply `O3`, `O2` or `O1`, or a numbered free-text answer.

Challenge check
- A is right that review, Lens and repairs should stay static. O3 keeps that without moving SEO and indexing onto the wrong runtime.
- The operator's "EmDash after production" reading matches O1. Its real cost is the switch on the live domain plus a new deploy action, not the review process.
- O2's only advantage over O3 is that the client reviews the EmDash-rendered site. Content and templates are the same, and first-boot checks cover the runtime.
