# Intake: satellite-ops-fixes

## Scope

Destination: framework (registered). Grouped by A at open 2026-11-19 from the 19 seeds pulled that no chart or leaf held: #725, #726, #727, #728. Scope is settled by the map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#725
- GitHub: Tamdoma/tamdoma-framework#726
- GitHub: Tamdoma/tamdoma-framework#727
- GitHub: Tamdoma/tamdoma-framework#728
- Operator: door message 2026-11-19 (A's terminal t1xr)

## Source: Tamdoma/tamdoma-framework#725

# Update-cycle plan halts PROPOSAL_BINDING_MISMATCH after admin-satellite-republish adds sites to an open drip cycle: drip-proposal.json lists every site, and republish entries carry a different suggestions_sha256

Source: Tamdoma/tamdoma-framework#725
URL: https://github.com/Tamdoma/tamdoma-framework/issues/725

Origin repo: MDConsultingNY/new-beauty-company-aesthetics

Unverified intake.

## Observation

On a live 15-site network (release 4ff28447), update cycle `f53f2515` was opened by `run-drip-cadence.ts --apply` with one `dilutor_refresh` idea on site-8. The cycle then planned, wrote content and built cleanly for site-8.

To redeploy the other 14 live sites in the same cycle (new photos, renderer upgrade), `admin-satellite-republish/scripts/republish.ts <network> site-N --confirm` was run for each. Every call printed `republished site-N -> update cycle f53f2515-...` (the script's `add` placement into the open cycle).

The next `network-plan.ts --preview` then halts:

```
{"error_code":"PROPOSAL_BINDING_MISMATCH","proposal":".../drip-proposal.json","site_id":"site-1","expected":"b0d656ed...","actual":"cb50c549..."}
```

`drip-proposal.json` holds an entry for all 15 sites, with empty idea lists for every site except site-8. The expected hash is the republish entry's `suggestions_sha256` (`sha256(stableJsonForHash({ republish: siteId, baseline_revision }))`). The actual hash is that of the proposal's empty site-1 entry.

With `drip-proposal.json` moved aside, the same preview passes: all 15 sites `pages: unchanged`, `content redo: none`, `result: no change`.

## Location

- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`, `readRecordedDilutorFits` (around lines 188-210): for every proposal site whose open-cycle entry has a `suggestions_sha256`, it compares the hash with the proposal site entry and refuses on mismatch.
- Callers: `network-plan.ts` around line 1189 and `_shared/scripts/site-draws.ts` around line 828, both passing `openCycleSite(ledger, siteId)?.site.suggestions_sha256`.
- `admin-satellite-republish/scripts/republish.ts` `republishSite`: writes the republish-shaped `suggestions_sha256` when adding to an open cycle.
- `write-satellite-publish-cadence/scripts/run-drip-cadence.ts` around line 605: writes `suggestions_sha256` as the hash of the proposal's run entry.

## Reproduction

1. On a live network, open an update cycle with `run-drip-cadence.ts --network-id <id> --apply` from a proposal whose `sites` lists every site (here only one site had an idea).
2. Run `bun .claude/skills/admin-satellite-republish/scripts/republish.ts <id> <other-site> --confirm` for a site with no idea in that proposal.
3. Run `bun .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts --config <config> --control-root <control_root> --artifact-root <artifact_root> --preview`.

It fails every time on these inputs.

## Expected behavior

A site added to an open drip cycle by republish plans with the rest of the cycle. The proposal binding applies only to entries the proposal produced.

## Urgency

Any operator who opens a drip cycle and then republishes other live sites into it cannot plan that cycle. Here it blocks a full 15-site redeploy. Workaround: move `drip-proposal.json` aside for the run. That is only safe when the cycle has no `new_article` ideas, because the file carries their recorded dilutor fits.

## Suspected cause

Agent view: two writers put different kinds of value in the same `suggestions_sha256` field. `run-drip-cadence.ts` stores the hash of the proposal's site entry, and `republish.ts` stores a republish marker hash. `readRecordedDilutorFits` treats every open-cycle entry as proposal-bound and checks it against the proposal's entry for that site. A proposal that lists idea-less sites, together with a republish of one of those sites into the same cycle, makes the check fail.

Files read: `link-allocator.ts` (`readRecordedDilutorFits`), `network-plan.ts` and `site-draws.ts` (the two callers), `republish.ts` (`republishSite`, `deployedEntryPlacement`), `run-drip-cadence.ts` (`suggestions_sha256` write), and the network's `drip-proposal.json` and `ledger.json`. These are the release copies installed in the consumer, not the framework source.

Not inspected: whether `republish.ts` opening a new cycle first, with a drip apply adding to it later, hits the mirror case, and the test fixtures for these paths.

Related reports: #686 (closed; the planner fix that let this cycle plan before the republish), #624 (closed; the deployed-dilutor swap path that opens the same kind of cycle). Searched Tamdoma/tamdoma-framework, all states, limit 10, for "PROPOSAL_BINDING_MISMATCH", "PROPOSAL_BINDING_MISMATCH republish", "republish drip-proposal" and "readRecordedDilutorFits". None cover it.

## Source: Tamdoma/tamdoma-framework#726

# Operator-named homepage redesign (operator_named_sites) emits a design handoff with only the generic objective, so the designer keeps the saved package and the clash that prompted the redesign stays

Source: Tamdoma/tamdoma-framework#726
URL: https://github.com/Tamdoma/tamdoma-framework/issues/726

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

On network doctor-lanna-manhattan-ny-2026-11 (satellite-network-v2), the operator named site-2 for redesign through `00-network/homepage-design-request.json` (`{"operator_named_sites":["site-2"]}`) after the rendered-review gate flagged a look-alike logo. design-prep emitted a fresh unit whose handoff objective was only "Design the homepage for site site-2 of network <id>." with no reason. The designer ran for 55s, kept the saved package, and the next gate (r4) flagged site-2 against site-7 again for the same stepped-bars logo. Redesigns of site-7 and site-1 only produced the intended change after the operator appended the reason and guidance to the handoff `.objective` by hand with jq.

## Location

`design-satellite-homepage`, `network-homepage-design` phase, `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`.

## Reproduction

1. Write `{"operator_named_sites":["site-N"]}` to `00-network/homepage-design-request.json` for a site with a saved package.
2. `enter-blueprint.ts satellite-network-v2 --at network-homepage-design`, then `design-prep.ts <network_id>`.
3. Read `homepage-design-handoffs/site-N.json`: objective is generic, no reason or gate finding is carried.
Seen once unmodified (site-2), worked around twice.

## Expected behavior

Not provided.

## Urgency

Costs a full design + build + review + gate round per occurrence. Workaround: append the reason to the handoff objective with jq before dispatch.

## Suspected cause

`design-prep.ts:706-709` sets `repair = null` for an operator redesign, so the unit is built like a first design. `design-prep.ts:347` writes the fixed objective string, and the request file schema (`design-prep.ts:510`) carries only `operator_named_sites`, so there is no field for the operator's reason and no gate finding is attached. With a saved package present, the designer has no signal that change is required.
View: agent.
Files read: design-prep.ts (lines 340-360, 505-515, 690-730), the site-2 handoff and log from this run.
Not inspected: the design-satellite-homepage worker instructions for how a fresh unit treats an existing saved package.
Related reports: #429, #427 (operator redesign path, different defects). Searched Tamdoma/tamdoma-framework, all states, "operator_named_sites", "redesign block reason", limit 5.

## Source: Tamdoma/tamdoma-framework#727

# rendered-review-verify says the pre-gate STATUS is written to <network_root>/09-network/STATUS.html, but the render lands at <network_root>/STATUS.html

Source: Tamdoma/tamdoma-framework#727
URL: https://github.com/Tamdoma/tamdoma-framework/issues/727

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

After every `network-review-verify` gate run on network doctor-lanna-manhattan-ny-2026-11, STATUS.html existed at `seo/satellite-network/<network_id>/STATUS.html`. `seo/satellite-network/<network_id>/09-network/STATUS.html` did not exist (`ls` returned no such file), although the gate subroutine documents that path as its output.

## Location

`.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md:22`, `.claude/skills/cast-satellite-status-report/SKILL.md:86`.

## Reproduction

Run the network-review-verify gate on any satellite-network-v2 network, then list both paths. Seen on every gate round (r4-r7) this session.

## Expected behavior

Not provided.

## Urgency

Low. An operator or agent following the gate doc looks in the wrong folder for the pre-gate status page before approving. Workaround: open `<network_root>/STATUS.html`.

## Suspected cause

The gate doc output (`rendered-review-verify.md:22`, "<network_root>/09-network/STATUS.html plus .status-report.json") disagrees with the status skill's default `output_path` (`cast-satellite-status-report/SKILL.md:86`, `seo/satellite-network/<network_id>/STATUS.html`), which the gate's render uses. The fixture test (`.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:1416`) expects `NET + '/STATUS.html'` with the log under 09-network, matching the script, so the doc line looks stale.
View: agent.
Files read: the three lines above.
Not inspected: where `.status-report.json` is written.
Related reports: #615, #614 (STATUS.html content, different defects). Searched Tamdoma/tamdoma-framework, all states, "STATUS.html", limit 5.

## Source: Tamdoma/tamdoma-framework#728

# dev-cf-domain-purchase per-network has no script for the post-registration steps (zone resolve, NS activation check, terminal domain_ready log), so each run writes and deletes its own session script

Source: Tamdoma/tamdoma-framework#728
URL: https://github.com/Tamdoma/tamdoma-framework/issues/728

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

On network doctor-lanna-manhattan-ny-2026-11, `purchase-domains.ts` registered all 10 planned domains (11.17 USD each). To bring the sites to `domain_ready`, the worker had to write a temporary script on `libraries/domain-purchase-core.ts` for zone resolution, nameserver polling and the terminal purchase-log write, then delete it. The run succeeded: 10 zones active, logs schema-valid, purchase-index rebuilt.

## Location

`.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md:49-57`, `.claude/skills/dev-cf-domain-purchase/scripts/` (only `check-domains.ts`, `purchase-domains.ts`).

## Reproduction

Run the per-site-domain-purchase phase on a network with `new`-mode domains. After `purchase-domains.ts` each site's log is `registered` and the subroutine's steps 1-5 have no command. Seen once.

## Expected behavior

Not provided.

## Urgency

Medium. These steps write the terminal purchase log and site state on billed domains, and each run re-implements them in a throwaway script, so behavior can differ between runs. Workaround: the worker writes its own script.

## Suspected cause

`per-network.md:49-53` describes the post-registration sequence (`connectors/cf-zone-resolve`, `validation/verify-activation`, `writeTerminalPurchaseState`, `write-site-state domain_ready`, `validation/post-purchase`) as agent-run subroutine steps, and no script in `scripts/` runs them. Same pattern as #701 (spider-findings-ingest session script).
View: both (worker reported it, agent confirmed the scripts folder).
Files read: per-network.md, scripts/ listing.
Not inspected: the connector and validation subroutine files.
Related reports: #701 (same session-script pattern, different skill), #506 (purchase lane, different defect). Searched Tamdoma/tamdoma-framework, all states, "domain purchase zone resolution", "post-registration", limit 5.

## Source: operator door message 2026-11-19 (A's terminal t1xr, /chart-issues args)

I just pulled 30 issues. Many of them were decided by inside of the project that's consuming the framework. Use slot b consultant (fable 5.2 medium effort) and slot c consultant (agy neon high) as helpers. Consolidate all issues and chart them out. Notify w-framework watcher agent after every chart is handed off so it can start akrogon next. Full autopilot mode even with signposts. Make sure teh slot A in the lifecycle is Claude Opus 5.5 on medium effort. Go.

## Agent findings

Seed summaries (A's Explore pass, 2026-11-19) are not attributed to reporters; the map records inspected evidence.
