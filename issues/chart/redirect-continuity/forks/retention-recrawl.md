# Retention and recrawl (#601)

## Question

This round settles what keeps redirects alive after launch and how Google learns about the old URLs, the two after-launch asks in #601.

### 1 · What stops a later build from dropping redirects?

Research: better-than-training · Google "Site move with URL changes" (keep redirects at least a year), read by B, C, D 2026-11-12; `emit-map.ts` rewrites `_redirects` from the current inventory · a date only helps if something reads it · decided the prior map (forks/url-sources.md 4a) does the job.

- **1a (recommended)** No date. The prior map enters the next inventory (url-sources 4a), so dropping a redirect needs an `excluded` row with a reason; the extension text states Google's keep-at-least-a-year guidance where exclusions are judged.
- **1b** A launch record with `launched_at` and `keep_until` one year later, bound to the map. A new record nothing enforces.

### 2 · How is Google asked to recrawl the old URLs?

Research: better-than-training · Google site-move guidance (submit old URLs in a sitemap) · needs row N8 (operator step recommended, no access needed) · decided no account access in this chart.

- **2a (recommended)** An operator step in the extension text and in the go-live summary when the map is present: submit the old URLs (inventory path named) to Search Console as a temporary sitemap.
- **2b** Write and host an old-URL sitemap file, or submit through an API. Needs hosting choices and account access (N8).

Reply `1a 2a`, or a numbered free-text answer.

Challenge check: B would keep a launch record with keep-until in the deploy record; the prior map does not cover a later build that skips the extension (B R9).

### Carries

- Signposts 2a (smallest version, name deferrals), N8.

## Findings

Merged notes slots/map-merged.md (F5); rebuttals slots/rebuttal-{B,C,D}.md. C withdrew the `keep_until` comment; D holds no date; B holds a launch record.

## Taken

A's pick, 2026-11-12, under full autopilot. A's answer, not operator words.

- 1: 1a. Decided by 3a (no part nothing reads). Rejected 1b. Standing dissent: B R9.
- 2: 2a. Decided by N8's recommendation and 2a. Rejected 2b. N8 stays pending for the operator; automation is deferred.
- Deferred, named: a guard against a build that skips the extension and drops `_redirects`; a hosted old-URL sitemap; Search Console submission by API.
- Homes: 1a's text goes in leaf reasoned-map (extension text where exclusions are judged) and the prior-map source in leaf supplied-url-inventory; 2a in leaf deployed-redirect-check.
