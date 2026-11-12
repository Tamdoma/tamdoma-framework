# Design: reasoned-map

## Binding decisions, verbatim

From issues/chart/redirect-continuity/forks/map-judgment.md, "## Taken" (A's picks under full autopilot, 2026-11-12):

- 1: 1a. Decided by 4a. Rejected 1b. The "operator-authored" and "Do not infer decisions" wording becomes "the agent drafts; the checkpoint approves".
- 2: 2a. Decided by 4a and the N4 item's wording. Rejected 2b. A no on N4 cuts the required-reason criterion; drafting and the fan-in view still ship.
- Binding avoidance mechanisms: reasons required (N4); fan-in table at proposal and freeze; extension text states Google's many-to-one and keep-at-least-a-year guidance where exclusions are judged.
- Deferred, named: script candidate targets; topic checks of `live-route` rows.

The options those answers chose, from the same fork's Question:

- 1a: the proposing agent drafts a decision with a reason for every unresolved row, using the old path, the new route list and the built pages; the script supplies facts only; the checkpoint stays. Rejected 1b: the script scores slugs and picks targets (confident wrong matches, judged by string).
- 2a: `reason` required on `redirect`, `merged` and `external` rows in all three map schemas; proposal and freeze print each target with its count, its share of all old URLs and of redirected ones, and its sources with reasons, largest first, plus the `live-route` rows; nothing blocks on a share (needs row N4 item). Rejected 2b: block when one target takes more than a fixed share (legitimate merges exist). A dead URL with no fitting page is an `excluded` row with a reason (no rule emitted); its live answer is observed by the deployed check.

From issues/chart/redirect-continuity/forks/retention-recrawl.md, "## Taken": 1: 1a, "the extension text states Google's keep-at-least-a-year guidance where exclusions are judged"; home of that text is this leaf.

From the session signposts (issues/chart/form-delivery/forks/signposts.md, A's picks): 4a (judgment stays with the producing or reviewing agent; no thresholds; the operator decides every change to what blocks). Needs row N4, redirect-continuity item (pending): "a redirect row needs a reason; the freeze shows the share of old URLs per target for the reviewing agent to judge, with no fixed threshold (#599)". This leaf waits on that answer; a no cuts done-criterion 1 and the schema change, and criteria 2 to 4 ship.

Exclusions, each owned elsewhere: the inventory sources and the prior-map source (leaf supplied-url-inventory, #598); exact final URLs and slash twins in the proposal (leaf exact-final-urls, #601); the live check that observes `excluded` answers and the recrawl step (leaf deployed-redirect-check, #601). No script picks or scores targets.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: no model or outside call. Criteria 1 to 3 are proven at the CLI boundary of `propose-map.ts` and `review-and-freeze.ts` on synthetic decisions and pages in the existing `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` suite; criterion 1 is the bug reproduction (the all-to-`/` reasonless map passes at the base, red first). Criterion 4 is a text change checked by reading the named phase files; no test pins wording. Fixtures use `example.com` paths (N6 default).

## Leaf architecture

Owned surfaces: the three schemas named in the brief; `dev-build-redirects/scripts/propose-map.ts` `materializeMappingDecisions` (the listing refusal); `dev-build-emdash/test/fixture/inputs/approved-redirect-map.json` (reasons only); `.claude/skills/dev-build-redirects/scripts/propose-map.ts` (result line), `review-and-freeze.ts` (result line and its halt payload keep their current fields), one fan-in helper next to them (in `redirect-contract.ts` or `propose-map.ts`, the plan's choice) used by both; `subroutines/phases/propose-map.md`, `subroutines/phases/review-and-freeze.md`, `SKILL.md` (input descriptions "Operator-authored mapping-decisions.yaml" and the rules list), `kit/quickref.md` where it restates these rules; `.claude/extensions/redirect-continuity/extension.md` (proposal and review sentences); the fixture suite.

Literal interface: the result line gains `fan_in: [{ target, count, share_of_all, share_of_redirected, sources: [{ source, disposition, reason }] }]` and `live_routes: [source]`; targets are grouped by the normalized target string; shares are fractions from 0 to 1 of the proposal's entry count and of its redirect, merged and external rows. Existing fields stay. (A,C)

States this change alters and their consumers:
- Approved maps without reasons on rule-emitting rows stop validating. Consumers that validate approved maps: `emit-map.ts` `emitRedirects`, `verify-redirect-continuity.ts` `verifyRedirectContinuity`, and `dev-build-emdash/test/fixture-structure.test.ts`, which validates `dev-build-emdash/test/fixture/inputs/approved-redirect-map.json` against the approved schema; that fixture has 4 reasonless rule-emitting rows of 6 (A read, 2026-11-12) and gets reasons here (C). `dev-build-emdash/scripts/lib/redirect-split.ts` reads maps without validation and is unaffected. A real frozen map (All American, forks/map-judgment.md Findings) has no reasonless rule-emitting row. Open for the plan: any other committed map that a test validates (fixture suite, hook fixtures) gets reasons.
- A consumer's persisted `mapping-decisions.yaml` written before this change may hold reasonless rule-emitting rows; its next run stops at proposal with the listing above, and the way forward is the agent adding reasons (D).
- The decisions file the agent writes now carries reasons on every rule-emitting row; `materializeMappingDecisions` validates it through the decisions schema, so the refusal lands at proposal before any freeze.

Dependencies: none. Waits on needs row N4 (redirect-continuity item) before handoff. Shared files with leaves supplied-url-inventory (`extension.md`, `redirect-contract.ts`) and exact-final-urls (`propose-map.ts`) are overlaps, not prerequisites.
