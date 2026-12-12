# One-office path

## Question

1. Tied volumes (#1054). In a small town almost every search volume is 0, 10 or unknown. What decides which terms survive the 300-term cut in `cutIdeas`, and through it which ten services competition research reads?
2. Page office and parent (#1056, #1057). A one-office site's service pages carry `pages: [city/<city>/<service>]`, no `parent` and no `office`, and no `service/<service>` page exists. How do `officeOf` (plan-units.ts) and `siblingParent` (carry-wireframe-briefs.ts) get the right answer for every layout: one office, several offices in one city, offices in different cities, merged services, and a geo_service page on a one-office site?
3. Refused names (#1055). #936 item 3 settles that plan-keywords refuses a bad service name before any paid call, names the line and never strips. What exactly counts as bad, from which named source, and which texts are checked?

### Carries

- Seed decision #936 item 3, verbatim in issues/chart/local-landing-services/forks/seed-936.md: binding on question 3. The homepage-only scope in that item stays with that chart.
- Session signposts: forks/signposts.md (1a fix it where it is made and delete guards, 2a, 3a keep settled rules, 4a).
- Session map and rebuttals: issues/chart/verify-signal/slots/map-merged.md, map-rebuttal-B.md, map-rebuttal-C.md (R4, R5, R6).
- Operator, 2026-12-10: "Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on."
- Settled rules in the keyword code (D4 to D9, #696, #697) stay: per-office volumes, head-term rules, region pick.

## Findings

Returns: slots/one-office-path-A.md, -B.md, -C.md, merged in -merged.md, rebuttals -rebuttal-B.md and -rebuttal-C.md. B and C dropped their earlier map positions (state volume, IA writes `office`) after reading the saved answers.

- Cut order, measured 2026-12-10 on a small-town site's saved answers (34 services, 300 kept). Of 19 operator-pinned terms present in the answers: A to Z 1, state volume 1, place in own answer 13. The order DataForSEO returns is relevance at the head and A to Z only in the tail.
- Recorded test data, tried in a scratch clone of 73294f72b9: the new cut gives Buffalo 432 candidates, all inside the recorded 606, none added; national and e-commerce do not change. No head term changes. So the recorded candidates and groups stay valid as they are, and only the equality check in `replayCase` (.claude/hooks/tests/ia-spine.test.ts) is too strict.
- C's "keep every seed" (P1b) was accepted by A, B and C in the merged notes, then dropped by A: it adds 6 terms to the national recording and would force a paid model re-recording for a small gain.
- geo_service pages on a one-office site halt the same way as #1057. Not in the report.

## Charting proofs

Budget: --max-cost 0.20 per call, spent $0.27 in all. Reason: one smallest call per question. Standing approval (operator, 2026-11-23, 3b).

- operation: DataForSEO search-volume live. command: `akrogon run-check --name dfs-ok -- bun run integration dataforseo search-volume --input issues/chart/one-office-local/direct/probe/ok.json --out .../out-ok --max-cost 0.20`. identity: framework repo DATAFORSEO_LOGIN. Observed 2026-12-10: status 20000, $0.09, "niagen / nad+" volume 10, "vitamin b12 & iron" volume unknown. limits: proves these characters in these words only.
- same operation, parens.json and star.json: task 40501 "Keyword text has invalid characters or symbols", $0, exit 1. limits: proves `(`, `)` and `*` only.
- operation: DataForSEO keyword-ideas live at the state, area.json: $0.18, two answers. limits: one site, one state.
- cleanup: nothing to clean, reads only.

## Taken

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a.

- 1a: DataForSEO's own order breaks volume ties in the cut. Reason: the measurement. Rejected: 1b state volume (1 of 19, paid), flat concatenation (first batch fills 287 of 300), raising the cap (the grouping model reads every term).
- 2a: both readers derive the office and the full page from page keys the plan already holds. Reason: signpost 1a read against the evidence, since the maker already wrote the fact. Rejected: 2b IA writes `office` (a second copy, existing plans rerun), an only-one-office fallback, a layout test. The `parent` walk stays, after the page key (C). The full-page fallback counts only when exactly one city_service entry lists the service (B).
- 3a: allow-list of letters, marks, digits, space and `& ' + - . /`, at most 80 characters and 10 words, over every text the plan will send, all refusals listed at once by file and line. Reason: #936 item 3 and the calls. Rejected: 3b the seen characters only; refusing `/` and `+` (both accepted).

Standing dissent: none. Open limit (A,B,C): which ten services competition research reads still follows grouped volume, so a broad noun with real local volume leads. Not proven that the fairer cut fixes that order.

Drawing of 1a:

```
1a  tie ──> most relevant first ──> 13 of 19 good terms
1b  tie ──> biggest in the state ──> 1 of 19 good terms
```

Addition 2026-12-10 (A, not operator words): 2a covers a third reader, `plan-audit.ts` in test-audit-live-site, which copies the office lookup (C, leaf review). One shared lookup replaces both copies. On the recorded Buffalo plan no audit row changes its office.

C's leaf-review ask for a script-written list of expected terms in the replay is not taken: it is a kept test no reason was shown for. The leaf's plan decides under the keep rule.
