# Brief: reasoned-map

## What

- `reason` becomes required on `redirect`, `merged` and `external` rows in `.claude/skills/dev-build-redirects/schemas/mapping-decisions.schema.json`, `proposed-redirect-map.schema.json` and `approved-redirect-map.schema.json`; `excluded` keeps its reason and confirmation; `live-route` and `unresolved` need none. `materializeMappingDecisions` refuses a decisions file with reasonless rule-emitting rows in its own error listing every such source, before schema validation. (A,B,C,D)
- `propose-map.ts` and `review-and-freeze.ts` print a fan-in view in their JSON result line: for each target of a `redirect`, `merged` or `external` row (grouped by the normalized target string), its row count, its share of all old URLs and of redirected old URLs as fractions from 0 to 1, and its sources with disposition and reason, largest count first; plus the `live-route` sources. Nothing blocks on a count or share.
- The phase text (`subroutines/phases/propose-map.md`, `review-and-freeze.md`, the skill's input descriptions and rules in `SKILL.md`) and `.claude/extensions/redirect-continuity/extension.md` say the proposing agent drafts a decision with a reason for every `unresolved` row from the old path, the new route list and the built pages, the script supplies facts only, and the checkpoint approves; an existing decisions file is kept and extended, never rewritten from scratch, so a rerun keeps earlier decisions; the reviewing step reads the fan-in view. Where exclusions are judged the text states Google's site-move guidance: map old URLs one by one to the most relevant new page, consolidate only content that truly merged, and keep redirects for at least a year.

Observable outcome: a map that sends every old URL to the home page without reasons is refused at proposal, and with reasons its review shows `/` taking 100% of old URLs.

## Why

Report #599: `freezeRedirectMap` blocks only `unresolved` rows and the schemas require a reason only on `excluded`, so a map sending every old URL to `/` with no reason passed proposal, freeze, emit and verify (B ran it, 2026-11-12). The phase text calls the decisions "operator-authored" and says "Do not infer decisions", yet the same agent writes them, so nobody owns the judgment and nothing shows the reviewer that one target swallowed the site.

## Done-criteria

1. A decisions file with `redirect`, `merged` or `external` rows lacking a reason is refused at proposal with one message naming every such source; the same file with reasons proposes, freezes and emits; an `excluded` row still needs its reason and confirmation; a `live-route` row needs no reason.
2. For 10 old URLs where 8 rows redirect to `/` and 2 are `live-route`, the proposal and freeze results list `/` with count 8, share of all 0.8, share of redirected 1, and its 8 sources with their reasons, plus the 2 `live-route` sources; the freeze still succeeds.
3. With targets of different sizes, the fan-in view lists them largest count first, and an `external` target appears with its rows.
4. The proposal phase text instructs the agent to draft a reasoned decision for every `unresolved` row and to keep and extend an existing decisions file, and no longer calls the decisions operator-authored or forbids inferring them; the review text points the reviewer at the fan-in view and states the one-by-one, consolidate-only-merged-content and keep-a-year guidance.
