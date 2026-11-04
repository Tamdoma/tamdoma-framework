# Intake: site-identity

## Scope

A newly planned satellite site gets a brand name that matches its planned domain, with one source for both (#512, #518). Split from chart satellite-walk-unblock (forks/scope-split.md correction 2026-11-01): the default changes the drawn names in the satellite fixture network, whose committed recordings (sites/site-1/04-content/chrome.json, the built dist, the paid homepage-chain recording transcript) may need re-recording, possibly with paid model runs that need an operator grant. Starting record: issues/chart/satellite-walk-unblock/forks/site-identity.md (picks and corrections carry).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#512
- GitHub: Tamdoma/tamdoma-framework#518
- Operator: door pane wA:pMT, 2026-11-01T05:55:35Z (autopilot switch-on)

## Source: Tamdoma/tamdoma-framework#512

# Satellite network shipped live with every site brand name unrelated to its purchased domain: after #280 the override is optional and no phase checks name against domain

Source: Tamdoma/tamdoma-framework#512
URL: https://github.com/Tamdoma/tamdoma-framework/issues/512

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

`satellite-network-v2` on `sbb-scarsdale-ny-2026-q4` ran end to end (network-plan 2026-10-19/20, after the #280 fix merged on 2026-10-17) and deployed 5 live sites on 2026-10-30. Every site's visible brand name is unrelated to the domain it was bought and deployed on:

| Site | persona business_name | domain |
|---|---|---|
| site-1 | Practical Press Injectables Notes | scarsdaleskinjournal.com |
| site-2 | Ledger Horizon Observer | westchesterglowguide.com |
| site-3 | Bronxville Ny Glow Journal | bronxvillebeautynotes.com |
| site-4 | Hartsdale Ny Wrinkle Journal | westchestermedspacompare.com |
| site-5 | Atelier Compass Ledger | eastchestertreatmentreviews.com |

`business_name_override` was null on all 5 config sites. The name reaches 16-20 built files per site (header, logo wordmark, footer, titles, JSON-LD, about page). No phase between network-plan and network-deploy (homepage design, build, rendered review, review verify, human gate, domain purchase, deploy) flagged the mismatch. The operator noticed it on the live sites.

## Location

`arch-define-entity/scripts/generate-persona.ts` (`renderNameCandidate`: name drawn from descriptor/stem/topic/geo/suffix pools), `arch-plan-satellite-network/scripts/network-plan.ts` (`domain_name` used only as `siteBaseUrl`; `business_name_override` forwarded per #280), config `sites[].domain.preferred_name` and `sites[].business_name_override`.

## Reproduction

1. Write a network config with `domain.preferred_name` set and `business_name_override` omitted (the default).
2. Run the blueprint through network-plan.
3. Compare `site-N/01-persona/persona.json` `business_name` with the domain.

Every site in this network; expected on every network that omits the override.

## Expected behavior

Not provided.

## Urgency

High once domains are bought: renaming live sites needs an update cycle across persona, copy, logos, favicons, build, review and redeploy, and the purchased domains cannot change for free. Workaround: set `business_name_override` per site before network-plan (operators must know to).

## Suspected cause

#280 identified the two unconnected sources. Its fix (b8d61283a, "forward site business_name_override to persona", 4 lines in network-plan.ts) makes a manual override possible but keeps the random draw as the default, adds no derivation from the domain, and adds no check at any later gate. Contributing: the human gate and rendered review never surface name and domain side by side as a pass/fail item.
Whose view: both.
Files read: `generate-persona.ts` (`renderNameCandidate`, `loadNamePoolData`), `network-plan.ts` (`effectiveSite`, `domain_name`, override handling), `_shared/scripts/site-draws.ts` (override and kept-name paths), the network config and persona files. Copies read are the operator repo's vendored framework snapshot, not the destination source.
Not inspected: whether a newer release adds a name/domain check; the human-gate STATUS page content.
Related reports: Tamdoma/tamdoma-framework#280 (closed completed 2026-10-18, same two-source defect; its fix was delivered and the defect recurs by default). Searched Tamdoma/tamdoma-framework, states all, "business_name domain", "persona name domain", "preferred_name" limit 8 each and author @me since 2026-10-29 limit 20.


## Source: Tamdoma/tamdoma-framework#518

# No sanctioned way to replace an unpurchased satellite site's planned domain after network-plan: config, ledger, config_hash and schema.json must be hand-edited

Source: Tamdoma/tamdoma-framework#518
URL: https://github.com/Tamdoma/tamdoma-framework/issues/518

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network cvva-pbn-2026-q4 was at network-human-gate on framework release 985ab996c. Its ledger has no update cycle. The operator saw that each planned domain came from the plan-time `working_title`, while the rendered site name came later from the persona name draw. Examples:

- site-3 `milfordlegveinnotes.com` vs "District Cedar Wire".
- site-7 is named "Oak Lawn ..." but sits on `swsuburbsveinguide.com`, while site-8 has `oaklawnveinanswers.com`.

All 10 sites mismatched. The operator chose to change the domains to match the names, before approval and purchase.

No script or subroutine replaces a planned, unpurchased domain:

- `dev-cf-domain-purchase` buys only the planned ledger name. `plannedDomainCandidate` in `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` says "a 'new' site has exactly one candidate, the planned ledger name".
- On a pre-cycle ledger, `arch-plan-satellite-network/scripts/init.ts` and `network-plan.ts` halt `CONFIG_HASH_MISMATCH` once the config changes.
- Each site's `02-schema/schema.json` embeds the domain in every JSON-LD URL (89 to 181 references per site).

Workaround used, with operator approval, as a one-off script:

1. Set config `sites[].domain.preferred_name` and ledger `sites[].domain.name` to the new names.
2. Rewrite the `https://<old>` URLs in each `02-schema/schema.json`.
3. Recompute `ledger.config_hash` as `sha256(stableJsonForHash(config))` from `.claude/hooks/infrastructure/hash-canonical`. The hash matched the config before the edit.
4. Rebuild all sites and rerun the rendered review.

## Location

The `satellite-network-v2` path from network-plan to network-human-gate and per-site-domain-purchase. Files:

- `.claude/skills/arch-plan-satellite-network/scripts/init.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`
- `<site>/02-schema/schema.json`

## Reproduction

1. Plan a network and run it to network-human-gate.
2. Try to change a site's planned domain before purchase.

There is no command for it. Editing the config alone desyncs the ledger hash and leaves the old domain in the ledger and schema.json.

## Expected behavior

Either the planned domain matches the drawn site name, or an operator command replaces an unpurchased planned domain. That command would update config, ledger, `config_hash` and schema together.

## Urgency

Every network whose drawn names differ from its working titles reaches purchase with mismatched domains, or needs unsanctioned hand edits. The workaround leaves a risk: persona and name draws were seeded from the old config hash, so a later re-plan would draw different identities.

## Suspected cause

The planned domain is fixed at init from config `preferred_name`, and the name is drawn independently later. That gap is described in #512 and #280. Nothing after network-plan treats the planned domain as editable. The config-hash guard and the single-candidate purchase rule both assume the domain never changes.

Whose view: both.

Files read:
- `domain-purchase-core.ts` (`plannedDomainCandidate`, `assertPlannedDomainPurchasable`)
- `init.ts` (config hash guard)
- `render-sites.ts` (`siteUrlFor` reads the ledger domain, else config)
- `arch-plan-satellite-network/SKILL.md`
- `dev-cf-domain-purchase/subroutines/phases/per-network.md`

Not inspected: whether an update cycle (0.4.0 ledger) offers a domain change for unpurchased sites.

Related reports:
- Tamdoma/tamdoma-framework#512 (open): the same name/domain mismatch, reported after deploy. That report covers name derivation, not changing a planned domain.
- Tamdoma/tamdoma-framework#280 (closed): the original mismatch report.

Searched Tamdoma/tamdoma-framework, state all: author @me created since 2026-10-28 (limit 20), "planned domain preferred_name" (limit 8), "domain site name mismatch" (limit 8).


## Source: operator door pane wA:pMT 2026-11-01T05:55:35Z

I've pulled all new issues. Consolidate them and chart them out. Think about it from the systems perspective. How can we do the least to fix the most without breaking anything else? Analze stocks and flows, and analyze all reinforcing and balancing loops. Use slot b (codex) and slot c (pi) consultants in the same tab as separate panes. Do it on autopilot mode.

## Source: operator door pane wA:pMT, mid-turn message 2026-11-01

when you're done, nudge watch-framework tab agent (watcher).

## Agent findings

Starting record: issues/chart/satellite-walk-unblock/forks/site-identity.md, with shared map rows site-identity in issues/chart/satellite-walk-unblock/slots/map-merged.md and rebuttals map-rebuttal-B.md, map-rebuttal-C.md (no domain segmenter exists; working_title is required on every config site and is not read by production code).
