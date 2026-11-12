# Intake: redirect-continuity

## Scope

A website rebuild keeps old URLs working: redirect inventory accepts supplied URL lists when the old site is gone, a map cannot silently send many old URLs to one irrelevant page, and the deployed host is checked after go-live.

Grouped by A on 2026-11-12 from the 30 reports pulled that day, after the consultants' signposts notes (issues/chart/form-delivery/slots/signposts-{B,C,D}.md); one of eleven charts of the 2026-11-12 full autopilot door session.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#598
- GitHub: Tamdoma/tamdoma-framework#599
- GitHub: Tamdoma/tamdoma-framework#601
- Operator: 2026-11-12, door pane t3k, `/chart-issues` arguments and one mid-turn message

## Source: operator 2026-11-12

Operator, 2026-11-12, door pane t3k, `/chart-issues` arguments, verbatim:

I just pulled a new set of issues. Use slot b (codex sol 6.1 high), slot c (pi, meta muse wonder full 1.0) and slot d (claude code fable 5.2 medium effort) as consultants. Your and their job is to think like systems thinkers and fix the underlying issues. Consolidate all issues, group them, and then do a full autopilot charting process (even the signposts). When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process.

Operator, 2026-11-12, door pane t3k, mid-turn message, verbatim:

The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant.

## Source: Tamdoma/tamdoma-framework#598

# redirect-continuity cannot run when the old site is no longer live: inventory comes only from a crawl of a still-live origin

Source: Tamdoma/tamdoma-framework#598
URL: https://github.com/Tamdoma/tamdoma-framework/issues/598

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

Buffalo Exterminators is a rebuild of a site whose previous version (v2, live roughly April 2024 to mid 2026) is gone. The domain now serves a temporary landing site. The old URL set (267 v2 paths) exists only as a Wayback Machine CDX export.

The redirect-continuity extension has no way to take that list. Its inventory phase only accepts a crawl of a "still-live old-site `target_url`", and it fails if the old origin can't be reached. Crawling the domain today would list the landing site, not the old site. The extension's own selection rule says to skip it when "no authoritative pre-change crawl exists". Skipping it means the rebuild ships with no redirects.

The same subroutine also forbids merging in other URL sources (Search Console, backlink exports, archives), so orphan URLs that still have links or impressions are missed even when the old site is live.

## Location

Extension `redirect-continuity`, phase `redirect-inventory-crawl` (skill `test-audit-technical-seo`, route `redirect-inventory`). Consumer project on framework release c5d1ea5ae872.

## Reproduction

1. Select the extension for a website rebuild whose old site is offline or replaced.
2. Reach `redirect-inventory-crawl`. The only input is `target_url`, the old origin must be reachable, and the crawl reflects whatever the domain serves now.

Not run end to end yet. Found by reading the phase contract before reaching it.

## Expected behavior

The inventory phase accepts an operator-supplied URL list (for example a Wayback CDX export, a Search Console export or a backlink export) as an authoritative source, alone or merged with a crawl, with its provenance recorded.

## Urgency

Blocks redirect coverage for every rebuild where the old site is already down, which is common when a client arrives after a failed rebuild or an expired host. Workaround: hand-author the redirect map outside the extension.

## Suspected cause

Supported hypothesis: the inventory contract hard-codes one source, a live crawl.

- `.claude/extensions/redirect-continuity/extension.md:5`: "requires the authoritative still-live old-site `target_url`".
- `.claude/extensions/redirect-continuity/extension.md:7`: selection is pointless "when no authoritative pre-change crawl exists".
- `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md:10`: `target_url` is "Authoritative still-live old-site origin to crawl".
- `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md:31`: "It must fail if the old origin is unreachable" and "Do not infer prior URLs from the new site, sitemap, analytics, or operator memory."
- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts:135`, `:170` (cited by the consultant, not re-read).

Whose view: both. The operator stated the old site is gone. The agent and a consultant agent (Fable 5.2) found the gap by reading the extension.

Files read are vendored copies in the consumer repo from release c5d1ea5ae872, not the framework source.

Not inspected: framework HEAD (a later release may accept supplied inventories); whether `existing_url_inventory_path` can be pre-filled by hand to bypass the crawl (issue #105 suggests the file was once treated as a pre-existing input).

Related reports: Tamdoma/tamdoma-framework#267 (closed), inventory script failures on a real crawl, a different defect. Tamdoma/tamdoma-framework#105 (closed), inventory output treated as a pre-existing input, related history. Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-11-09` (limit 30), "redirect inventory crawl", "redirect-continuity", "dev-build-redirects" (limit 8 each).

## Source: Tamdoma/tamdoma-framework#599

# redirect-continuity freezes a map that sends any number of old URLs to the home page; redirect rows need no reason

Source: Tamdoma/tamdoma-framework#599
URL: https://github.com/Tamdoma/tamdoma-framework/issues/599

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

The redirect-continuity freeze step blocks only on unresolved rows. A `redirect` row needs a target but no reason, and nothing counts how many sources share one target. A map that redirects every old URL to `/` (or to one hub) passes review, freeze, emission and verification.

The proposal step does no best-fit matching. An old path equal to a new route becomes `live-route` with no content check. Everything else is left `unresolved` for manual work.

Google's site-move guidance says not to send many old URLs to one irrelevant URL such as the home page, because such redirects can be treated as soft 404s. This consumer already shipped that pattern once outside the extension (a temporary `_redirects` sending old combo URLs to `/` with 302).

## Location

Extension `redirect-continuity`, phases `redirect-map-proposal` and `redirect-map-review` (skill `dev-build-redirects`), and `redirect-continuity-verify` (skill `test-verify`). Consumer project on framework release c5d1ea5ae872.

## Reproduction

Author `mapping-decisions.yaml` with every inventory source as `redirect` to `/`. Not run. Found by reading the freeze code and schema.

## Expected behavior

Each redirect row carries a reason. Review and verification flag a map where the home page or a single hub receives an outsized share of old sources, and flag `live-route` rows whose old and new content differ in topic.

## Urgency

Silent SEO loss on any rebuild whose mapping is rushed. No workaround inside the extension. A careful operator can still author a good map by hand.

## Suspected cause

Supported hypothesis: the freeze contract checks completeness, not quality.

- `.claude/skills/dev-build-redirects/scripts/review-and-freeze.ts:21-29`: `freezeRedirectMap` throws only when `review.unresolved.length > 0`.
- `.claude/skills/dev-build-redirects/scripts/propose-map.ts:50-57`: an inventory source equal to a route becomes `live-route`. Any other source without a decision becomes `unresolved`.
- `.claude/skills/dev-build-redirects/schemas/mapping-decisions.schema.json:50-116` (cited by the consultant, not re-read): redirect rows have no required reason.
- `verify-redirect-continuity.ts` has no target-concentration check (consultant reading).

Whose view: agent and consultant agent (Fable 5.2), judged against Google Search Central "Site move with URL changes" (https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes).

Files read are vendored copies from release c5d1ea5ae872, not the framework source.

Not inspected: framework HEAD. Whether a human review checkpoint (`redirect-map-review` is `checkpoint: true`) is meant to be the only quality control.

Related reports: Tamdoma/tamdoma-framework#598 (open), same extension, inventory source defect, different mechanism. Searched Tamdoma/tamdoma-framework, all states: "redirect map home", "dev-build-redirects", "redirect-continuity" (limit 8 each).

## Source: Tamdoma/tamdoma-framework#601

# redirect-continuity verifies redirects only in build files; nothing requests the deployed host (slash forms, http/www, one-hop 301)

Source: Tamdoma/tamdoma-framework#601
URL: https://github.com/Tamdoma/tamdoma-framework/issues/601

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

`redirect-continuity-verify` checks `public/_redirects`, `dist/_redirects` and built routes. It never sends a request to the deployed site. How the platform actually behaves is not tested: trailing-slash handling, rule order, `http://` and `www.` reaching the canonical https host, and whether every old URL gives one 301 hop to a 200.

The extension also has no step after go-live: no old-URL sitemap or Search Console submission so Google recrawls the old URLs, and no recorded keep-until date to stop a later build from dropping redirects. Google recommends keeping redirects at least a year.

## Location

Extension `redirect-continuity`, phase `redirect-continuity-verify` (skill `test-verify`, route `redirect-continuity`), and the extension phase list. Consumer project on framework release c5d1ea5ae872.

## Reproduction

Not run. Found by reading the verify script and the phase list.

## Expected behavior

After deploy, a check requests every inventory source (slash and no-slash, plus http and www samples) and asserts one 301 hop to a 200 on the canonical host. The frozen map records a keep-until date. A launch step submits the old-URL list for recrawl.

## Urgency

Platform differences (for example Cloudflare trailing-slash handling, see #593 and #193) can break redirects that pass in build files. Workaround: test by hand with curl after deploy.

## Suspected cause

Supported hypothesis: verification scope stops at build output.

- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:255-272` (consultant reading): targets are checked against `dist`, with no network request.
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md:47` (consultant reading).
- `.claude/extensions/redirect-continuity/extension.yaml:7-66`: the phases end at `redirect-continuity-verify`, with no post-deploy, recrawl or retention step.

Whose view: agent and consultant agent (Fable 5.2), judged against Google Search Central site-move and redirect docs.

Files read are vendored copies from release c5d1ea5ae872, not the framework source. Script line refs come from the consultant's reading. The agent re-read only `extension.yaml`.

Not inspected: framework HEAD; whether `dev-cf-workers-deploy` url-smoke covers redirect sources (it checks internal URLs per #593).

Related reports: Tamdoma/tamdoma-framework#598, #599 (open), same extension, different defects. Tamdoma/tamdoma-framework#593 (open), deploy url-smoke trailing-slash failure, a related platform-behavior gap. Searched Tamdoma/tamdoma-framework, all states: "redirect-continuity", "internal links redirect" (limit 8 each).

## Agent findings

Pending the opening map.

Cross-chart lock, 2026-11-12 (A, from issues/chart/link-final-url/forks/website-links.md Taken): the dev-build-astro href-gate will fail an internal link to any non-200 `_redirects` source, naming its final URL, and treats a redirect source that is also a built page as shadowing it. `redirect-rebuild` runs this gate through `build-verify`, so a migration build that still links old URLs fails until the links name the new URLs (#600's ask). Pending N4 part (3).
