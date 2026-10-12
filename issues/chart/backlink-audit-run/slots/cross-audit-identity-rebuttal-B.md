# Cross-audit identity rebuttal, Slot B

Disagreements only. Sources inspected locally on 2026-10-12. No outside calls.

## F1. The writer's naming function does not supply the writer's original input

A's path/`www` pitfall assumes both audits supply the same URL. That is not the current contract. Backlink setup constructs `https://<site_slug>/` (`.claude/skills/test-audit-backlink-portfolio/scripts/init-run-manifest.ts:82`). The technical integration accepts the supplied URL without stripping its path, derives its slug from that URL, and records that original URL as `site` (`integrations/seo-spider/shared.ts:263-268,383-390,628-639,691-695`).

A read-only call to the actual `siteSlugFromUrl` returned:

| Input | Producer slug |
|---|---|
| `https://callbullseye.com/plumbing/` | `callbullseye-com-plumbing` |
| `https://callbullseye.com/` | `callbullseye-com` |

Both URLs have the same host. This measures the production transform, not a real path-scoped client crawl or promotion. The reader calling the owner's function with its root URL still cannot find a pack produced from the path URL. Checking `site` and recording a fingerprint happen after locating a pack and cannot repair that selection failure. Reporting `shared-pack-missing` leaves existing evidence unread.

An explicit producer path prevents this missed lookup if the selected pack passes site-identity validation. Crawl scope remains a separate coverage-evidence question. If validation instead requires exact equality of the two complete target URLs, explicit input cannot make this pack admissible either. The contract must distinguish site identity from crawl scope rather than assuming they coincide.

I narrow my original pick: the owner function can handle ordinary canonical-root packs, including the reported dot/hyphen mismatch. A supported explicit reference is still needed for an admissible pack whose producer input differs, unless the operator restricts technical targets to the backlink canonical root. That restriction changes the producer contract and does not recover existing alternate-input packs. Neither option recovers an overwritten pack merely by recording its fingerprint.

A's rejection of explicit handoff also assumes the handoff must calculate a name. It can carry an actual selected path. `.claude/workspaces/website/blueprints/technical-seo-fix.md:85-87,133-134` already enumerates producer packs and carries the selected shared path. This is evidence for selection, not a proposal to add automatic discovery to the backlink workflow.

## F2. The merge attributes a guaranteed root `site` field to B

The merged content-check line narrows my recommendation from validating producer target/crawl provenance to requiring `findings.json.site`. Robert's pack has that field. Arimed's local workspace pack at `/home/ivan/Work/mutual/Arimed/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/arimed-eu/findings.json` has root keys `schema`, `site_slug`, `manifest_path`, `crawl_root`, `url_count`, and `findings`, with no `site`.

That workspace artifact does not prove a promoted Arimed pack exists. It does show that the assumed metadata shape is not universal in inspected outputs. The producer's finding-model contract lists row shapes without declaring this mandatory root field (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:45-52`). Declare the writer/reader provenance contract and treatment of legacy packs before relying on it. Do not substitute folder spelling for missing provenance. This requirement affects both picks, so it is not an advantage of explicit input.

## F3. The absence wording changes today's status and reason rules

The merged “no technical pack ... never `zero`” line is tagged `(A,B)`. My claim is that **unavailable evidence** must never become `zero`. A usable sitemap can still yield `zero` for a cluster under the existing rule (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md:128-134`). Missing technical evidence alone does not force `unavailable`.

A's “sitemap, then unavailable with `shared-pack-missing`” is also not unchanged behavior. That same contract at `:110-115` says sitemap-prefixed reasons win when sitemap was attempted. Preserve the actual reason precedence.

## F4. Q4 belongs in this chart as a separate coverage-evidence fork

Do not leave Q4 implicit in the identity repair. The backlink consumer builds candidates from diagnostic finding addresses (`service-page-coverage.md:87`), then turns counts into statuses and missing-page recommendations (`:132-134`). Robert's real shared technical findings include `/toys-for-tots/` with HTTP 404 evidence. A correct source binding does not establish that every candidate is a live service page or that absence from diagnostic findings proves absence from the site.

This chart owns the backlink audit's resulting findings, so it should settle what evidence supports its coverage claims separately from pack lookup. Record the question before handoff rather than making the identity implementer choose. If the answer requires a new producer inventory, that producer work becomes an explicit prerequisite with its own owner. No deeper-page matching change, new crawl, or inventory implementation follows merely from raising Q4.
