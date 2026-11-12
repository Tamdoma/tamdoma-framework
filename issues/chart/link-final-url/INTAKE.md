# Intake: link-final-url

## Scope

Internal links in satellite and website builds point at the exact final URL the platform serves, so no internal link answers with a redirect after go-live.

Grouped by A on 2026-11-12 from the 30 reports pulled that day, after the consultants' signposts notes (issues/chart/form-delivery/slots/signposts-{B,C,D}.md); one of eleven charts of the 2026-11-12 full autopilot door session.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#593
- GitHub: Tamdoma/tamdoma-framework#600
- Operator: 2026-11-12, door pane t3k, `/chart-issues` arguments and one mid-turn message

## Source: operator 2026-11-12

Operator, 2026-11-12, door pane t3k, `/chart-issues` arguments, verbatim:

I just pulled a new set of issues. Use slot b (codex sol 6.1 high), slot c (pi, meta muse wonder full 1.0) and slot d (claude code fable 5.2 medium effort) as consultants. Your and their job is to think like systems thinkers and fix the underlying issues. Consolidate all issues, group them, and then do a full autopilot charting process (even the signposts). When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process.

Operator, 2026-11-12, door pane t3k, mid-turn message, verbatim:

The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant.

## Source: Tamdoma/tamdoma-framework#593

# Internal body link with a trailing slash ("/contact/") passes assembly, audit, rendered review and deploy readiness, then fails deploy url-smoke URL_SMOKE_FAILED (307) under html_handling drop-trailing-slash

Source: Tamdoma/tamdoma-framework#593
URL: https://github.com/Tamdoma/tamdoma-framework/issues/593

Origin repo: MDConsultingNY/younger-you-aesthetics

Unverified intake.

## Observation

An internal body link written with a trailing slash, `[contact form](/contact/)`, appeared on all 10 about pages of a satellite network. It passed assembly, the per-site audit, rendered review and deploy readiness. Deploy then halted `URL_SMOKE_FAILED` ("https://midtowntestosteroneguide.com/contact/ answered 307") after the Worker was already live. The Workers config uses `html_handling: "drop-trailing-slash"`, so `/contact/` answers 307 to `/contact`. All canonicals and sitemap entries use no trailing slash.

## Location

- Assembly: `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (line 662 strips a trailing slash only from the brief's own `url_path`, not from links in the body).
- Audit reachability: `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` `normalizedRoutePath` (~line 175) strips a non-root trailing `/` from link targets, so the reachability check treats `/contact/` and `/contact` as the same page.
- Deploy: `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` (fetches with `redirect: "manual"`, requires a direct 200) and `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` (`html_handling`).
- Workflow: satellite-network-v2, network `younger-you-sacramento-2026-11`.

## Reproduction

1. Write a body link to an internal page with a trailing slash, for example `/contact/`.
2. Run assemble, audit, rendered review and deploy readiness: all pass.
3. Run `network-deploy`: url-smoke halts `URL_SMOKE_FAILED` on that URL with 307.

Seen on 10 of 10 about pages of this network.

## Expected behavior

A trailing-slash internal href is normalized or rejected before deploy, at assembly, audit or render, not after the Worker is live.

## Urgency

Late failure after the Worker is live, costing a rewrite and redeploy cycle. Workaround: edit the 10 bodies to `/contact`, fix the `anchor_judgments` `target_url` and body hash in evidence, re-assemble, photo-gate keep, rebuild and redeploy.

## Suspected cause

Supported hypothesis (agent, from file reads): no pre-deploy check rejects or rewrites a trailing-slash internal href in a body. Inspected: `assemble-page.ts` normalizes only the page's own `url_path`. The audit's route normalization strips the slash for matching, which makes the link count as valid and hides the mismatch. The only check that requests the URL with redirects off is deploy url-smoke, which runs last. The renderer was grepped for trailing-slash handling of hrefs and none was found.

Files read: the four paths above, in the consumer copy. These are not the destination source.

Not inspected: renderer link rewriting beyond a grep for trailing-slash handling, and the rendered-review kit. A case that would disprove this: a renderer or audit step that rewrites or flags `/x/` hrefs on the current source.

Related reports: #193 (closed): canonicals, sitemap and links pointing at 307 because the Workers config lacked `html_handling`. Same redirect behavior, but a different defect (the config fix is what created the `drop-trailing-slash` behavior this report hits). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-08 (limit 30), "trailing slash" (limit 10), "html_handling" (limit 10), "URL_SMOKE_FAILED" (limit 10, none).

## Source: Tamdoma/tamdoma-framework#600

# Website href-gate passes internal links that resolve through a _redirects rule; links should point at the final URL

Source: Tamdoma/tamdoma-framework#600
URL: https://github.com/Tamdoma/tamdoma-framework/issues/600

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

The dev-build-astro post-build `href-gate` accepts an internal href when it reaches a built page through a `_redirects` chain. A link to an old URL that 301s to a new page passes. After a migration with many redirects (this project plans 230), pages can keep linking to redirected URLs and the build stays green.

Google's site-move guidance says to update internal links to point to the new URLs.

## Location

Skill `dev-build-astro`, post-build gate `href-gate`, used by the website blueprint build and by the redirect-continuity `redirect-rebuild` phase. Consumer project on framework release c5d1ea5ae872.

## Reproduction

Add `/old/ /new/ 301` to `public/_redirects`, build `/new/`, and link to `/old/` from any page. The gate reports ok. Not run. Found by reading the gate.

## Expected behavior

An internal href that matches a redirect source fails the gate (or at least warns), naming the final target to link to instead.

## Urgency

Extra redirect hops on every internal click and crawl, slower consolidation of signals after a migration. Workaround: manual link review.

## Suspected cause

Supported hypothesis: the gate treats a redirect to a built page as a valid target by design, to prevent 404s (#201), with no rule against redirected links.

- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js:108-134`: `followRedirect` returns `{ status: 'ok' }` when the chain ends at a built target.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md:120`: the gate accepts "a `_redirects` chain whose final target exists".

Whose view: agent and consultant agent (Fable 5.2).

Files read are vendored copies from release c5d1ea5ae872, not the framework source.

Not inspected: framework HEAD. Whether some redirect sources are meant to stay linked (for example external vanity paths).

Related reports: Tamdoma/tamdoma-framework#593 (open), internal trailing-slash link fails deploy url-smoke on a 307, a related redirected-link symptom on satellites with a different gate. Tamdoma/tamdoma-framework#193 (closed), satellite internal links pointing at 307 redirects, same class on another lane. Tamdoma/tamdoma-framework#201 (closed), origin of the gate. Searched Tamdoma/tamdoma-framework, all states: "internal links redirect" (limit 8).

## Agent findings

Opening map, 2026-11-12, HEAD 84e53c1e11, A with B, C, D (slots/map-merged.md):
- Both reports are true at HEAD. One cause on both lanes: each lane already has one record of the final URL (satellite sitemap `url_path`; website `fileUrl` over `dist/.build-origin.json`), but the free href producers (satellite body writer; website contracts) do not derive from it, and the checks before go-live compare through normalizers that fold the redirected forms onto the final one (audit `normalizedRoutePath`; href-gate `routeKey` and `followRedirect`).
- Not in #600: `write-content/kit/contracts.md` tells website writers `route: "/[path]/"` (trailing slash) while the kit builds `never`+`file`; a real consumer ships 597 slashed internal hrefs and its live host answers 308 (forks/final-url-rule.md O2, O3). The href-gate also folds case and `.html`.
- Observations O1-O3 are recorded in forks/final-url-rule.md.
