# Chart: emdash-listing-links

## Destination

A static section bound to `child-listing` converts to EmDash with the same ordered flat items and headed groups, exact titles, hrefs and optional content, on custom pages and on both template paths. The causes go: the child-listing text-only carve-out (`generate-emdash-block-map.ts`), the definition-only nested flatten, and the template paths that read the doc root instead of `sections` (`build-seed.ts`).

Route: lifecycle

## Forks taken

- [role-scope](forks/role-scope.md)
- [groups-encoding](forks/groups-encoding.md)
- [split](forks/split.md)

## Open forks

none

## Fog

none

## Off route

- Real-browser render proof: signpost 4a.
- Older hubs adding a grouped child-listing offer keep their copied adapter and Sections: forks/groups-encoding.md. Existing `previewCompare` (`add-offer.ts:1007-1010`) stops a broken preview before publish.
- Template sections whose lookup key differs from the extracted consumer key: different mechanism (slots/merged/leaf-review-1.md F1). Filed https://github.com/Tamdoma/tamdoma-framework/issues/1069 (created).
- content-update edits of packed `groups` rows go by stored dot path (`content-update.ts:221-240`), a separate edit path: slots/merged/groups-encoding-notes-1.md N14.
- Migrating already-converted sites' stored block types: no framework block-type migration exists, and new conversions carry the fix. Reopen if a live site reports it.
- related-links and service-area-grid array loss: forks/role-scope.md. Filed https://github.com/Tamdoma/tamdoma-framework/issues/1068 (created).

## Waiting steps

- none

## Done steps

- none

## Mode record

- mode 2026-12-14T18:29:32Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f0d283d9-9925-489f-9bb8-0fc9601e506e.jsonl: on full autopilot (operator words in INTAKE.md `## Source: operator door message 2026-12-14 (switch-on)`; signposts: A); handed update-dropped-paths (#1065), emdash-listing-links (#1064); consultants B door-created pi openai/gpt-6.3-astra high (not yet started)
- mode 2026-12-14T18:36:25Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f0d283d9-9925-489f-9bb8-0fc9601e506e.jsonl: handover 2026-12-14T18:36:25Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/update-dropped-paths/door-reset.log: handed update-dropped-paths (next, signposts boundary; map by fresh A), emdash-listing-links; consultants B t69q fw-slot-b-t4vv (pi openai/gpt-6.3-astra high), door-created, every turn collected, restart on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/update-dropped-paths/forks/signposts.md; instructions operator, this door 2026-12-14, scope both handed charts, verbatim in each INTAKE.md `## Source: operator door message 2026-12-14 (switch-on)`: "yes, chart both, full autopilot. Slot b: pi gpt astra 6.3 high effort. Akrogon next when you're done with each chart."; operator, same door 2026-12-14, scope every chart: "ok, make sure to run akrogon next when you're done with each chart and notify the w-framework watcher agent." (watcher w-framework t1xw: after each handoff run `akrogon next`, then `hc send t1xw`); operator, earlier door 2026-12-12, scope every chart: "For testing failures, see if we got rid of those tests before you start fixing and adding them. We removed a lot of garbage test in the past 2-3 days. I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view."; operator, earlier door 2026-12-10, scope every chart: "what's the problem? Why is my CPU burning?" (A's reading: run no full test suite while charting); operator, earlier door, scope all closes: "the resolved issues should always close, and never be deleted on Github."; operator, earlier door, scope every chart: "you don't have to refix what's already been actually fixed"; operator, earlier door, scope every probe and test: "test in the backgroun", "this is annoying" (no visible window); A's notes: the signposts research (slots/signposts-research-B.md) covers both charts and serves as map input: #1065 never-shipped dev paths are kept silently by `planUpdate`'s retired loop (run-factory-update.ts) while getting-started.md installs by cloning main; #1064 loses names, links, groups and featured lines in the in-memory EmDash conversion (B E2); exchange.ts writes seats.yaml in flow style with unquoted timestamps, so rewrite it with ISO strings after each collect; flaky `cheap release build drops the scoreboard folder` (akrogon flaky, 2026-12-06) touches #1065's area; #1065 arrived with the 2026-12-14 pull, nothing else outside the two charts
- mode 2026-12-14T18:53:40Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7b20ad9d-74d4-4506-8e68-bdf81c677086.jsonl: handover 2026-12-14T18:53:40Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-listing-links/door-reset.log: handed emdash-listing-links (next, chart switch; map by fresh A; update-dropped-paths handed off 2026-12-14); consultants B t69s fw-slot-b-t4vv (pi openai/gpt-6.3-astra high), door-created, every turn collected, restart on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/update-dropped-paths/forks/signposts.md; instructions operator, this door 2026-12-14, scope both handed charts, verbatim in each INTAKE.md `## Source: operator door message 2026-12-14 (switch-on)`: "yes, chart both, full autopilot. Slot b: pi gpt astra 6.3 high effort. Akrogon next when you're done with each chart."; operator, same door 2026-12-14, scope every chart: "ok, make sure to run akrogon next when you're done with each chart and notify the w-framework watcher agent." (watcher w-framework t1xw: after each handoff run `akrogon next`, then `hc send t1xw`); operator, earlier door 2026-12-12, scope every chart: "For testing failures, see if we got rid of those tests before you start fixing and adding them. We removed a lot of garbage test in the past 2-3 days. I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view."; operator, earlier door 2026-12-10, scope every chart: "what's the problem? Why is my CPU burning?" (A's reading: run no full test suite while charting); operator, earlier door, scope all closes: "the resolved issues should always close, and never be deleted on Github."; operator, earlier door, scope every chart: "you don't have to refix what's already been actually fixed"; operator, earlier door, scope every probe and test: "test in the backgroun", "this is annoying" (no visible window); A's notes: the signposts research (update-dropped-paths/slots/signposts-research-B.md) covers #1064 and serves as map input; exchange.ts writes seats.yaml in flow style with unquoted timestamps, so rewrite it with quoted ISO strings after each collect; #1067 filed from update-dropped-paths (release workflow guard), outside the handed list
- mode 2026-12-14T18:54:22Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8b2d4403-cbfe-4415-bf05-8c6a45117f5e.jsonl: continue full autopilot (handover 2026-12-14T18:53:40Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-12-14 (switch-on)`
- consultant: B pi openai/gpt-6.3-astra high, door-created
- signposts: A — original in issues/chart/update-dropped-paths (forks/signposts.md)
- route: lifecycle
- handed off: framework/template-section-source, framework/child-listing-round-trip (issues/open/emdash-listing-links, sources Tamdoma/tamdoma-framework#1064), 2026-12-14T19:15:07Z
- recorded only: seed 1064 full match, owned by both leaves; seeds 1066 and 1067 outside the handed list; flaky `cheap release build drops the scoreboard folder` outside this chart
- filed: https://github.com/Tamdoma/tamdoma-framework/issues/1068 (related-links, service-area-grid array loss), https://github.com/Tamdoma/tamdoma-framework/issues/1069 (template consumer-key lookup)
- consultant: B restarted on chart entry (t69w) and before leaf review (t69y), no drops
- friction: exchange.ts restart needs the seat's recipe in this chart's seats.yaml; a handover-created chart has none until A copies it
- usage: chart emdash-listing-links - operator wait 20.8 min, operator turns 1; A=64501 (subagents 0), B=24557 (subagents unmeasured) output (USAGE.md)

## Left open

- none

Handed off 2026-12-14
