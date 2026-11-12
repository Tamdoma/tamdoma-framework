# Intake: in-flight-plan-upgrade

## Scope

A network still being built must be able to receive a fix made after it was planned. A live network stays as it is. One of six charts split from the 2026-11-09 session map in issues/chart/framework-systemic-wins.

## Provenance

- Operator: 2026-11-09 door pane t3k, `/chart-issues` note
- Operator: 2026-11-09 door pane t3k, mid-turn scope correction
- Operator: 2026-11-10 door pane t3k, split answer
- GitHub: Tamdoma/tamdoma-framework#592
- Operator: 2026-11-11 door pane t3k, scope round answer 3a (import of #592)
- Operator: 2026-11-11 door pane t3k, autopilot switch-on and the no-new-issues instruction

## Source: operator 2026-11-09 note

I need you to go through the framework, and find me some wins that will resolve the systemic issues from the past week that we've had and had to fix. Check the merges, and see if there's an underlying issue somewhere. Think about the problem as a systems thinker (feedback loops, reinforcing, balancing, stock and flow analysis). Is there something we can change or fix to make the framework more elegant, faster, more efficient (tokens, speed) without removing the core functionality or by making the functionality even better?

## Source: operator 2026-11-09 scope correction

In fact, you don't even have to look at the past weeks merges, look at the entire framework, and check if you can suggest something.

## Source: operator 2026-11-10 split answer

1a, 2b, 3 - this repo only. Seed the issue into akrogon if needed

## Source: Tamdoma/tamdoma-framework#592

# Changing a planned site domain through the ledger leaves old hosts in rendered JSON-LD: schema.json bakes the base URL at plan time and no check catches it (suspected)

Source: Tamdoma/tamdoma-framework#592
URL: https://github.com/Tamdoma/tamdoma-framework/issues/592

Origin repo: MDConsultingNY/younger-you-aesthetics

Unverified intake.

## Observation

On network `younger-you-sacramento-2026-11`, the operator changed the planned domains of sites 2, 4 and 7 before purchase with `satellite-ledger-cli.ts write-site-domain --mode new --status planned`, then rebuilt. The rendered JSON-LD still carried the old hosts. Nothing before review flagged the stale hosts. Workaround: host-only substitution in each affected `02-schema/schema.json`, then rebuild.

## Location

`<site>/02-schema/schema.json`, `arch-plan-satellite-network/scripts/network-plan.ts` (line 1059), `arch-plan-satellite-network/scripts/schema-mapper.ts` (line 344), `dev-render-satellite/scripts/render-sites.ts` (`siteUrlFor`, line 197) and `site-dist.ts` (`fillSchemaPayload`).

## Reproduction

1. Plan a network.
2. Run `write-site-domain --mode new --status planned` for a site with a new name.
3. Rebuild and inspect the rendered JSON-LD for that site.

Frequency: 3 of 3 changed sites.

## Expected behavior

Not provided.

## Urgency

Stale hosts would ship in structured data on the live sites if review had not caught them. Workaround: host-only substitution in schema.json, then rebuild.

## Suspected cause

`network-plan.ts:1059` passes `siteBaseUrl: 'https://' + site.domain_name` (from config) into `renderSiteSchema`. `schema-mapper.ts:344` binds `site.base_url` to it, so the host is baked into `02-schema/schema.json` at plan time. At render, `render-sites.ts` `siteUrlFor` reads the domain from the ledger first, then config, and passes it as `site_url`. `site-dist.ts` `fillSchemaPayload` uses that `siteUrl` only for URLs it builds itself (child ListItems, provider review URLs). URLs already baked in schema.json are used as written. So a ledger domain change updates `site_url` but not the baked schema URLs. A grep of `test-audit-satellite-network/scripts/audit-core.ts` for host checks found only a client-host check on local QA answers, and no check comparing JSON-LD hosts with the ledger domain.

Whose view: both.

Files read: the five files above, and #518 (closed, domain replacement after network-plan, including its correction comment that `config_hash` must stay unchanged).

Not inspected: the whole audit and rendered-review rule set beyond that grep; whether a newer release rewrites schema.json on a ledger domain change. A case that would disprove this: a renderer step that rewrites schema hosts from `site_url`, which I did not find.

Related reports: Tamdoma/tamdoma-framework#518 (closed completed 2026-11-06 "delivered by working-title-name", reports the same baked schema.json URLs when replacing a planned domain; this report is a recurrence through the ledger CLI path). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-08 (limit 30), "schema.json domain" (limit 10), open "JSON-LD" (limit 20). No open report covers this.

## Source: operator 2026-11-11 autopilot switch-on

"1a | 2a | 3b | From now on, do these on autopilot."

Sent while the door was recording that answer: "Don't pull any new issues, finish these first."

A's reading, not operator words: "these" is the rest of this session's chart list in its recorded order (in-flight-plan-upgrade, unnamed-verify-reds, batch-library-selection, humanizer-occurrence-count, directions-duplicate-site, review-metadata-suffix, framework-check-review, topic-theme-fit). The first three picks answer the replan-contract round of in-flight-plan-upgrade and stay the operator's. Nothing new is imported this session.

## Agent findings

Candidate W3 of the session map, copied 2026-11-10 from issues/chart/framework-systemic-wins/slots/map-A.md. Evidence marked (A) was read or run by the door. Evidence marked (agent) came from a read-only fact agent and is not rechecked.

- Class: a network planned before a fix cannot receive it. Chain E, 6 issues (#523, #524, #543, #546, #547, #574). Recorded plan values are locked by PLAN_DRIFT (network-plan.ts:322-331, agent; LESSONS.md:268).
- Pile: 45 renderer version folders, 41.5 MB (agent).
- Change: one plan upgrade step that rewrites an old recorded plan to the current shape, in one place, instead of each reader tolerating each old shape.
- Open: signpost 6 is unanswered. Under 6a this candidate is off route.
