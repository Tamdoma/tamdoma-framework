# Cross-audit identity, merged notes

Merged 2026-10-12 from cross-audit-identity-A.md and cross-audit-identity-B.md. B = backlink skill, T = technical SEO skill.

## Agreed
- Cause: service-page-coverage builds the technical pack path from the dotted backlink slug, while the technical side names folders with `siteSlugFromUrl` (non-alphanumeric runs become `-`, `integrations/seo-spider/shared.ts:383-390`) (A,B).
- Both conventions are live in one client repo. Robert has `backlink-portfolio-audit/robertbpayne.com` and `technical-seo-audit/robertbpayne-com`, and the June backlink coverage fell back to sitemap despite the technical pack existing (A,B).
- Do not rename either convention or try both spellings. Renaming strands paid runs, prior packs and `latest.json` pointers. Guessing hides the mismatch (A,B).
- No technical pack keeps today's route and reason precedence: sitemap is tried, and a usable sitemap can still yield `zero`. Only unavailable evidence gives `unavailable`, and it never becomes `zero` (`B/subroutines/analysis/service-page-coverage.md:110-115,128-134`) (A,B).
- A pack must be checked for the right site by declared producer provenance, not by folder name. The root `site` field is not universal: Arimed's workspace pack has `site_slug`, `manifest_path` and `crawl_root` but no `site` (`/home/ivan/Work/mutual/Arimed/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/arimed-eu/findings.json`). The provenance contract must be declared first. Foreign URLs inside a correct pack are filtered, not fatal (B).
- `siteSlugFromUrl` collides (`a.b.com` and `a-b.com` both give `a-b-com`) and includes URL paths (`callbullseye.com/plumbing/` gives `callbullseye-com-plumbing`). Observed with a read-only local call, 2026-10-12 (B).

## Disagreement
- (A) The reader asks the writer's own naming rule. The technical side exports one function from target URL to pack root, and coverage calls it with the manifest `target_url`. No new input, no handoff change.
- (B) Pass the pack explicitly. `shared_pack_root` becomes a real optional input, carried by the orchestrator through setup and analysis and recorded in the run manifest, as the website technical-seo-fix workflow already does (`.claude/workspaces/website/blueprints/technical-seo-fix.md:85-87,133-134`). A missing, unparseable or wrong-site pack that was explicitly given fails validation. The consumed pack is fingerprinted so a changed pack is noticed on replay.

## New questions (B)
- Q3: should the consumed pack's fingerprint be recorded, with replay refusing a silently changed pack?
- Q4: the technical findings list diagnostic URLs, not a full page inventory (Robert's includes a 404 `/toys-for-tots/`). Can it support a "zero service pages" verdict at all?
- The diff contract excludes `unavailable` (`B/libraries/run-diff-contract.md:46-50`), and the fixture reads `service_page_coverage` while the real writer uses `coverage_findings` (`B/scripts/verify-diff-fixture.py:88-92`).

## Rebuttal (B) and convergence
- F1: the backlink target is always the root `https://<site_slug>/` (`B/scripts/init-run-manifest.ts:82`), but a technical audit run on a page URL gets another slug (`callbullseye-com-plumbing`). A's naming-function lookup misses such a pack. An explicit selected path, validated by site identity, does not. B narrows its own pick: the owner function handles ordinary root packs (B).
- F4: Q4 is its own coverage-evidence fork in this chart (B). A agrees.
- Converged pick: setup selects the technical pack by host identity from producer provenance, not folder spelling. It considers shared technical packs whose recorded target host equals the backlink target host. One match is used. Several ask the operator. None takes the existing absence route. The selected path and a content fingerprint are recorded in the run manifest and passed to coverage as `shared_pack_root`. Coverage refuses a supplied pack that is missing, unparseable, wrong-site, or changed on replay (A,B).
