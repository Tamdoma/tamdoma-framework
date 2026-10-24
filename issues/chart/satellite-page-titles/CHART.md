# Chart: satellite-page-titles

## Destination

Satellite page titles render as their sourced names: the home page H1 is not "Home", and provider_review display titles keep the provider's casing, "&" and accents.


Route: lifecycle (debate no)

## Forks taken

- [Deployed titles](forks/deployed-titles.md): snapshot-covered pages keep their recorded display_title on update; fresh pages get sourced names; checkDrift unchanged
- [Home title](forks/home-title.md): network-plan sets the drawn home display_title to the final persona business_name; renderer omits the ` | businessName` suffix when the title equals it (renderer 1.8.8)
- [Provider titles](forks/provider-titles.md): provider_review, service_city and geo_cluster take display_title from provider_name, city and geo_scope; no loader invariant

## Open forks

None.

## Fog

None.

## Off route

- Slug transliteration (`ar-e-health` stays): changes URLs, slug keys and pool matching with no redirect mechanism; not in the destination.
- Repairing already-deployed networks: their pages keep recorded titles by the deployed-titles decision; consumer-repo repair is separate work.
- Standalone generate-sitemap CLI home title: no production caller; it keeps its structural placeholder.
- #343 (duplicate H1, section-id headings) and sibling-unique business_name (#322, chart satellite-identity-spread): owned elsewhere; criteria here check hero H1 text, never H1 count.

## Pending steps

None.

## Mode record

- mode 2026-10-21T11:12:46Z wA:pMT fbab5cfa-59ff-4282-94a4-3643e2775377: handover 2026-10-21T11:12:46Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fbab5cfa-59ff-4282-94a4-3643e2775377/scratchpad/door-reset-2026-10-21T11:12:46Z.log: handed denied-dispatch-scan, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T11:13:42Z wA:pMT 5d2b4572-ca4e-4d35-8b32-9c9e009df9b1: continue autopilot (handover 2026-10-21T11:12:46Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS (codex) and C wA:pTE (pi), restored by the operator; restart both on entry with peer-restart.ts
- consultant: A (session 5d2b4572) restarted B and C at entry 2026-10-21T11:13Z, both `restarted`; both returned the opening map and rebuttal (`done`, signal proven)
- recorded only: destination check 2026-10-21 `akrogon pull` ok (27 open issues); seed #343 (duplicate H1, section-id headings) partially overlaps #323's hero H1 and stays with its own owner; #336 from the intake's unplaced list is an Astro LCP report, not a title report, and is not charted here; flaky tests and in-flight leaves from `akrogon flaky`/`akrogon status` are outside the handed list
- split (A's pick): one issue `satellite-page-titles`, one leaf `sourced-page-titles` sourcing Tamdoma/tamdoma-framework#323 and #327, no `blocked-by`; B preferred two issues and C two parallel leaves before the deployed-titles carry made both fixes share it; needs sheet: none (no keys, files or accounts); grants: none (no live changes or paid launches); proofs: none (no external operation)
- route: lifecycle, debate no (small issue)
- consultant: B and C reviewed the leaf drafts as implementers (slots/leaf-review-B.md, slots/leaf-review-C.md, `done`, signal proven); A corrected criterion 1 (conditional link-plan and schema), decided the carry placement in planSites, added modules.json, allowed re-recording older renderer expectations, and added the frontmatter criterion; changed lines carry slot tags
- friction: the leaf-review briefs lost the words "Open for the plan" to shell backtick substitution in an unquoted heredoc; both consultants still reviewed the open questions
- handed off: issues/open/satellite-page-titles/sourced-page-titles (plan.synthesis, debate no, sources #323 #327); `akrogon status` validated it 2026-10-21; it waits for the operator's watcher to dispatch
- usage: [USAGE.md](USAGE.md)

Handed off 2026-10-21
