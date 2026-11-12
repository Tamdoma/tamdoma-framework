# Map judgment (#599)

## Question

This round settles who picks each redirect target and what the review sees, because today a map that sends every old URL to the home page passes every step.

### 1 · Who chooses where each old URL goes?

`propose-map.ts` `buildProposedMap` marks unchanged paths and leaves the rest `unresolved`; `propose-map.md` says "Do not infer decisions", yet the same agent then writes the decisions file.

Research: better-than-training · Google Search Central "Site move with URL changes", read by B, C, D 2026-11-12 · map old URLs one by one to relevant new pages; consolidation of truly merged content is fine · decided that relevance is a judgment, not a string score.

- **1a (recommended)** The proposing agent drafts a decision with a reason for every unresolved row, using the old path, the new route list and the built pages; the script supplies facts only; the checkpoint stays.
- **1b** The script scores slugs and picks targets. Confident wrong matches, judged by string.

### 2 · What must a row say, and what does the review see?

A `redirect` row needs a target but no reason (`mapping-decisions.schema.json`), and nothing counts how many old URLs share one target.

Research: better-than-training · B ran an all-to-`/` reasonless map through proposal, freeze, emit and verify: PASS (B F4, 2026-11-12) · decided both a reason and a fan-in view are needed.

- **2a (recommended)** `reason` required on `redirect`, `merged` and `external` rows in all three map schemas; proposal and freeze print each target with its count, its share of all old URLs and of redirected ones, and its sources with reasons, largest first, plus the `live-route` rows; nothing blocks on a share (needs row N4 item).
- **2b** Block when one target takes more than a fixed share. Legitimate merges exist.

Pitfalls avoided: a dead URL with no fitting page is an `excluded` row with a reason (no rule emitted); its live answer is observed by the deployed check.

Reply `1a 2a`, or a numbered free-text answer.

Challenge check: B notes `excluded` does not guarantee a 404 (a single-page `not_found_handling` answers 200); D adds the live check reports excluded statuses. C keeps script candidate targets as a later option only if a real run proves drafting slow.

### Carries

- Signposts 4a (judgment stays with the producing or reviewing agent; no thresholds), N4 redirect-continuity item.

## Findings

Merged notes slots/map-merged.md (F2); rebuttals slots/rebuttal-{B,C,D}.md. All four slots agree on drafting by the agent, required reasons, fan-in shown, no threshold. B R10: B asked for counts, shares and grouped sources and reasons, not the separate live-route listing (A,C,D). EmDash reads approved maps in `dev-build-emdash/scripts/lib/redirect-split.ts` without schema validation (A grep, 2026-11-12); whether its fixtures validate against the approved schema is open for the plan.
- Existing frozen map against the reason rule, A, 2026-11-12: All American `approved-redirect-map.json` (forks/url-sources.md Findings, prior-map input) has 0 redirect, merged or external rows without a reason, so the required reason refuses none of its rows. Limits: one consumer map; other consumer maps not read.

## Taken

A's pick, 2026-11-12, under full autopilot. A's answer, not operator words.

- 1: 1a. Decided by 4a. Rejected 1b. The "operator-authored" and "Do not infer decisions" wording becomes "the agent drafts; the checkpoint approves".
- 2: 2a. Decided by 4a and the N4 item's wording. Rejected 2b. A no on N4 cuts the required-reason criterion; drafting and the fan-in view still ship.
- Binding avoidance mechanisms: reasons required (N4); fan-in table at proposal and freeze; extension text states Google's many-to-one and keep-at-least-a-year guidance where exclusions are judged.
- Deferred, named: script candidate targets; topic checks of `live-route` rows.
