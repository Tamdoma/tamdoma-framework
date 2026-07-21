# Seeded Framework Issue

## User Intent Snapshot

The operator rebuilds an existing, already-live website with the `local-business-website` blueprint and expects the new site to launch without breaking the old site's URLs. The desire: drive the framework's existing crawler (`test-audit-technical-seo` / Screaming Frog) against the old live site, derive the old-to-new URL mapping, and have the blueprint emit and verify a `301` redirect map as a shipped build artifact **before go-live** — so no old URL returns a 404. Today the blueprint produces no such artifact; the platform redirect file is hand-authored per project, after the fact.

## Observed Symptom

On a `local-business-website` rebuild, the launched site returned `404` on the previous site's URLs until an operator manually hand-authored `public/_redirects`. No phase, gate, or handoff in the blueprint produces or verifies an old-to-new redirect map. The crawl inventory needed to build one is collected during the `info-gathering` phase (into `.temp/info-gathering/`) but is never routed to any redirect-emitting step. Launch URL-continuity therefore depends entirely on a human remembering to run the audit and write the file by hand.

## Expected Behavior

For rebuild projects, the blueprint should, before the deploy phase, produce a verified old-to-new `301` map as a shipped artifact (the platform redirect file), covering every existing-site URL that returned `200`, and **fail the launch** if any crawled `200` URL is left with neither a redirect nor a live route. For greenfield projects (no existing site), the step is a no-op. The operator resolves genuinely ambiguous mappings at a review gate; the framework owns capturing the inventory, proposing the map, emitting the file, and enforcing coverage.

## Violated Framework Intent

The blueprint's build-to-deploy contract implicitly promises a correct production site. For a site that *replaces* an existing live one, "correct" includes URL continuity: old URLs must not 404. The blueprint owns the full build and deploy path but has **no phase that owns redirect continuity**. The deploy skill (`dev-cf-pages-deploy`) creates only the canonical-host redirect (e.g. `www` to apex); it never creates old-to-new content redirects. Separately, `dev-build-astro`'s `verify-404` gate *bans* meta-refresh redirect stubs — i.e. the framework already mandates that redirects live at the platform layer — yet nothing in the framework *produces* that platform redirect file.

## Why This Is Framework-Owned

1. **The crawl data already enters the framework's own pipeline.** `info-gathering` collects a crawl inventory into `.temp/info-gathering/`. The framework produces/accepts this data, then no downstream phase consumes it to emit redirects.
2. **The crawler exists but is walled off from the build.** `test-audit-technical-seo` performs remote Screaming Frog crawls (and drives the `seo` workspace's `technical-seo-audit` blueprint: crawl → ingest → triage → review → promote plan). No data contract carries an old-URL inventory from that capability into a redirect emitter in the `website` workspace.
3. **The platform redirect file has no producer.** It is hand-authored per consumer project. Correctness depends on manual authorship and a manual coverage audit, with no framework surface responsible for either.
4. **No verification gate checks redirect coverage.** `verify-404` confirms a 404 page exists and bans meta-refresh stubs (constraining the *format*), but nothing compares the old-URL inventory against emitted redirects plus live routes (the *coverage*).
5. **This is the emit-side sibling of an existing seed.** `ia-existing-site-coverage-reconciliation` ensures every old URL receives an explicit decision (mapped / merged / excluded / external) inside the new IA. This seed ensures those decisions are *emitted* as verified `301`s and *shipped* before launch. The mapping decisions that seed produces are the raw material this seed consumes; they are complementary, not overlapping.

## Broken Systemic Contract

No blueprint phase owns "old-to-new URL continuity" as a launch deliverable. Concretely, the pipeline lacks: an input slot for an old-URL inventory into a redirect step; a redirect-map emitter that writes the platform redirect file; a coverage verification gate; and any automatic content redirect (only the deploy-time canonical-host redirect is created). The result is that a replacement site can pass every existing gate and still launch with every old URL 404ing.

## Scope Of The Framework Problem

Affects every rebuild routed through a blueprint that deploys a replacement for an existing live site (`local-business-website`, and `technical-seo-fix` when it re-deploys). Greenfield projects are unaffected — the redirect-continuity step is a no-op when no existing-site inventory is supplied.

Concrete surfaces that need attention:

| Surface | Gap |
|---------|-----|
| `local-business-website` blueprint phases | No redirect-map / URL-continuity phase before the deploy phase |
| `info-gathering` to build handoff | Crawl inventory not passed through to a redirect emitter |
| A `dev-*` emitter skill (new or extension of `dev-build-astro`) | No producer for the platform redirect file |
| `dev-build-astro` verification gates | No coverage gate (every old `200` URL to a redirect or a live route) |
| `dev-cf-pages-deploy` | Creates only the canonical-host redirect, not content redirects |
| `skill-dependencies.yaml` | No crawl/IA-decisions to redirect-emitter dependency edge |

## Recommended Direction

1. **Reuse the crawler; do not rebuild it.** Consume the existing crawl inventory (from `info-gathering` / `test-audit-technical-seo`) rather than adding a new crawler to the website blueprint.
2. **Add an optional existing-site URL inventory input** (ideally the same input the IA reconciliation seed introduces). When present, enable a redirect-continuity phase; when absent, the phase is a no-op.
3. **Add a redirect-map step** that turns old-to-new decisions into a proposed map — identity where the path is unchanged, the IA reconciliation's mapped/merged classifications where the path changed, and anything unresolved flagged — then **stops at an operator review gate** for the ambiguous tail. This mirrors the framework's proven `technical-seo-audit` propose-to-review-to-promote shape; the judgment half (restructured slugs) is a human decision, not a silent script.
4. **Deterministically emit the platform redirect file** from the approved map, auto-doubling each rule into its trailing-slash and non-slash forms (a platform quirk this project already documents), sequenced **before** the build/deploy phases so it ships inside `dist/`.
5. **Add a coverage verification gate**: every crawled `200` URL resolves to either a redirect or a live route; otherwise the launch fails with the list of unaccounted URLs. This promotes the by-hand audit into an enforced gate. Emission must use platform redirects, never meta-refresh stubs (consistent with `verify-404`).
6. **Acknowledge the structural blind spot.** URLs that never existed on the old site (e.g. Google Business Profile or directory-invented paths) cannot appear in any crawl of that site. They are out of scope here and belong to a separate post-launch Search Console 404 feed.

## Acceptance Criteria

- [ ] An optional existing-site URL inventory input enables a redirect-continuity phase; absent input makes it a no-op.
- [ ] A redirect-map step emits a proposed old-to-new map and stops at an operator review gate for unresolved entries.
- [ ] The platform redirect file is produced deterministically from the approved map, with trailing-slash and non-slash forms, before build/deploy.
- [ ] A verification gate fails the launch when any crawled `200` URL lacks both a redirect and a live route, reporting the unaccounted URLs.
- [ ] Greenfield projects (no inventory) are unaffected.
- [ ] Emission uses platform redirects only, never meta-refresh stubs.

## Constraints And Exclusions

- Does NOT cover the Glow consumer project's own redirect file (already hand-fixed; that is consumer remediation, not framework scope).
- Does NOT re-implement crawling. Reuse `test-audit-technical-seo` / the `info-gathering` crawl inventory.
- Does NOT duplicate `ia-existing-site-coverage-reconciliation`. It consumes that seed's page-coverage decisions. If that seed is unimplemented, the two must be coordinated so the old-to-new mapping has a defined source.
- Does NOT attempt to redirect URLs that never existed on the old site (Search Console territory, post-launch).
- The framework owns inventory capture, map proposal, emission, and coverage verification; the operator still owns ambiguous mapping calls at the review gate.

## Sanitized Evidence Summary

During a `local-business-website` rebuild of an existing live site, the launched site returned `404` on prior-site URLs until an operator manually authored the platform redirect file. The crawl inventory required to build that file was collected during `info-gathering` but was never routed to any redirect-emitting phase. No gate verified old-URL coverage. The only redirect the pipeline creates automatically is the deploy-time canonical-host redirect. The platform redirect file has no framework producer, so launch URL-continuity is dependent on manual authorship and a manual audit, with no enforced coverage check.

## Grounding Anchors

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
- `.claude/skills/test-audit-technical-seo/` (remote crawl capability; `spider-findings-ingest` / `spider-findings-triage`)
- `integrations/seo-spider/`
- `.claude/skills/dev-build-astro/scripts/verify-404.js` (bans meta-refresh redirect stubs)
- `.claude/skills/dev-cf-pages-deploy/` (canonical-host redirect only)
- `issues/P-draft-ia-existing-site-coverage-reconciliation.md` (sibling page-coverage seed this one consumes)
- `website/public/_redirects` (consumer artifact; hand-authored — illustrates the missing producer)

## Doc/Code Tensions

- The `verify-404` gate bans meta-refresh redirect stubs, mandating platform-level redirects, yet no framework surface *produces* the platform redirect file. The redirect format is enforced but the artifact has no owner.
- `test-audit-technical-seo` advertises crawl workflows and the blueprint collects crawl data at `info-gathering`, but no data contract carries that inventory into a redirect (or IA) emitter. The capability is present; the wiring is absent.
