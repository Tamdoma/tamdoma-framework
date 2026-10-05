# Fork: contradictions (K4)

## Question
Who decides the correct side of each contradiction, how contradictions are found across about 90 skills, what a fix commit looks like, how cross-skill, skill-vs-blueprint and test-pinned contradictions are handled, how this joins the stale-fact list (scope 5a), and in what order the pilot fixes contradictions, takes its baseline and rewrites?

## Carries
Locks: CHART.md Forks taken (contradictions fixed not kept, conservation-proof 1a-6a and round 2, scope 1a-5a). Contradiction list in CHART.md (C1-C10 and map corrections). Fog moved here: contradiction count across the surface is about 200 to a few hundred, model tier from one sample (slots/map-merged.md). IA checker pageType rule waits for C10. Carried pilot order (slots/scope-merged.md section 5): fix pilot contradictions, commit, then base commit and before-runs, then rewrite.

## Findings
- better-than-training, repository samples (model tier classification), read 2026-10-05: A write-content 22 and test-audit-technical-seo 14 true (about 5 per 100K). C three mid-size skills 22 true in 201K (about 11 per 100K). B three skills 4 confirmed. C's revised estimate 250-500 across in-scope skills. About one in four have code or test evidence on prose skills (A, C Y4). slots/contradictions-A.md, -B.md, -C.md.
- better-than-training, repository: pageType readers. `design-create-compositions/subroutines/prep/page-planner.md:51-65` reads CUSTOM/SECONDARY/uppercase TYPE. `design-create-components/kit/contracts.md:83` uppercase IA tokens. Three other consumers read a page kind (`homepage`, `service-detail`, `HOME`) under the name "IA page type" (C rebuttal X9).
- better-than-training, repository: `design-create-design-system/libraries/wcag-contrast.md:34` claims 4.5:1, computes to 3.30:1 with `test-audit-satellite-network/scripts/contrast-core.ts:186-198` (C, B reproduced).
- practitioner, Shihipar, claude.dev blog, 2026-07-24, read 2026-10-05: Anthropic found contradictory instructions inside single requests in its own transcripts. The model must think harder to reconcile them. Supports fixing. Gives no method for choosing a side.

## Round 4 (2026-10-05)
Sources: slots/contradictions-merged.md (section 4 after rebuttals), contradictions-rebuttal-B.md, -C.md. Questions 1-5 presented, then rewritten in plainer words on request.

## Answer (2026-10-05)
Operator: "1a | 2a | 3 - I'm leaning towards A but I don't want any personal approvals in the process. Of course I approve of everything automatically | 4a | 5a"
- 1a: an agent proposes a side, a second agent confirms both lines are the same case and the evidence picks that side. Rows proven by code, a test or a confirmed same-field consumer are fixed unless vetoed. Other rows grouped by topic for an answer. (Who answers no-evidence rows: see 3 and the pending clarification.)
- 2a: a skill waits only for its own open rows. The scan runs 2-3 skills ahead.
- 3 (free text): fixes may change tests, fixtures, byte-stable client text and remove unused text, in fix commits only. No per-row personal approval; operator approval is standing. Rewrite commits never touch test, fixture or code files (path filter). Final shape below.
- 4a: wrong-by-math facts are a third list kind, evidence is the formula source plus exact inputs.
- 5a: pageType keeps the layout meaning (CUSTOM, SECONDARY, uppercase TYPE). Consumers that mean "which page" read the existing TYPE column. arch-create-ia output unchanged. Final shape below (TYPE alone is not enough).

## K4 final-shape check (2026-10-05)
Sources: slots/k4-final-check-request.md, k4-final-check-B.md, k4-final-check-C.md.
Answer 3, guard replacing personal approval (B,C, A accepts):
- The second agent from 1a signs off. A row may change a test, fixture or byte-stable client text only when it is proven by code, a test or a confirmed same-field consumer (C).
- The row records: old and new expectation verbatim, evidence cite, every affected reader, retained coverage, the test command and the two results below (B,C).
- Two scripted runs, both must fail: old test on new text (proves the test had to change, otherwise the test file is not touched), and new test on old text (proves the new test still pins the fix) (C, B same intent: one case showing the defect, one rejected case proving the constraint).
- Count check on the test and fixture diff: test cases, assertions and fixture cases do not go down (C). Verifiers that pass on an empty required set do not count as proof (`verify-local-business-coverage.ts:151-159`, B).
- Byte-stable client text: the diff holds only the replacement named in the row, and any parser of that text runs its test (C).
- Dead text: standing approval cannot supply reachability evidence. The framework cannot see consumer projects. B: retain unless consumer evidence exists. C: no removal in this chart, rows kept as a K11 gap, except text a framework test already requires absent. Open for the operator (round 5).
No approvals anywhere (operator wording read as general, B):
- Wrong facts: no human, the computation is the evidence (B,C).
- Stale facts: the second agent re-reads the dated primary source and confirms the quote. No quote, no fix (B,C).
- No-evidence rows: B an adjudicating agent picks against the operator's goals and the smallest behaviour change, an auditor accepts, recorded as a policy decision with alternatives. C a scripted tie-break: later wording edit wins (`git blame -w -M`, 4 of 4 agreement on evidenced rows, 6 of 10 undecided), then contract over example, else wait. Open for the operator (round 5).
Answer 5a, TYPE alone is not enough (B,C):
- write-content: TYPE plus the page URL or slug, because About, contact, privacy and terms share TYPE SECONDARY, pricing is TYPE CUSTOM, case studies share TYPE RESOURCE. Rename the "IA Page Type" column and document the mapping. Also fix the trigger at `extract-unit-specs.md:198`. Markdown fix in this chart (B,C).
- dev-build-astro page-assembly: TYPE HOME for the root file, pageType for layout, because About is TYPE SECONDARY with pageType CUSTOM (B). Markdown fix in this chart (B,C).
- design-create-components local verifier: its tokens (`homepage`, `service-detail`, `industry-detail`) are write-content unit-spec keys, not IA values (C J4). The handoff page entry has no TYPE field (`workflow/orchestrator/handoff-schema.md:386`). The repair changes a handoff field, verifier code, a parsed contract row, five fixtures and `gap-analysis.md:170`. Local `industry-detail` has no TYPE in local scope, a separate policy row (B,C). B: narrow K4 fix commits in this chart. C: its own code leaf with a failing test first. Open for the operator (round 5).

## Answer, round 5 (2026-10-05)
Operator: "1a | 2a | 3a |"
- Standing rule: no personal operator approval anywhere in this process (operator round 4 answer 3, confirmed by not objecting to the round 5 challenge check). Overrides "operator answers no-evidence rows" (1a above) and scope 5a "operator approves one list, line by line". Stale facts: the second agent re-reads the dated primary source and confirms the quote. Wrong facts: the computation is the evidence.
- 1a: no-evidence rows are decided in two steps, nobody waits. Step 1, newer wording wins when the two lines have different `git blame -w -M` dates, kept honest against rows with evidence. Step 2, a judge agent picks the smallest change that fits the operator's goals, a second agent checks, recorded as a policy decision. Every pick is a tagged, revertable commit. Final shape below (tie-break check).
- 2a: text that looks unused is kept in this chart. Each case is recorded for K11. Exception: text a framework test already requires absent.
- 3a: the design-components local verifier repair is its own small code leaf in this chart, failing test first. In the meantime its parsed contract row and trigger sentence stay byte-stable during that skill's rewrite.

## Tie-break final-shape check (2026-10-05)
Sources: slots/k4-tiebreak-check-request.md, k4-tiebreak-check-B.md, k4-tiebreak-check-C.md. A verified B's counterexample with `git blame -w -M`.
- Step 1 ("newer wins") fails its own calibration before use. Scored rows so far: 4 right (C), 1 wrong (B): `write-draft-landing-copy/SKILL.md:88-89` (e4c2ee9ef, 2026-09-12) runs trust planning before sequencing, while the older `subroutines/prep/trust-signal-planner.md:9,17` (1b47c6a21, 2026-04-20) consumes the sequence, so the older side is right. Under the switch-off the operator accepted (round 5, 1a), step 1 is off from the start (B,C). A timestamp is history, not intent (B). If step 1 is ever re-enabled: compare the commits that introduced the disputed words (`git log -S`), in commit order, every occurrence of one side later than every occurrence of the other (C T1-T3).
- Step 2 is the decider for no-evidence rows. The judge is scored too: on every evidenced row it also picks blind, and both scores go in each skill's acceptance record. A low judge score is recorded as a gap (C R1, R4).
- Contract over example: a consideration the judge must record, not an automatic rule. Narrow form: a stated rule beats an example or template row that breaks it. File rank alone never decides (B F2, C C1-C4).
- The second agent's rejection names one of three reasons: breaks a named reader (the row becomes evidenced for the other side), not the same case (reclassed unsure, changes nothing), or a real tie (C J1, A accepts).
- Proposed point 5 (keep both after two rejections) breaks the "fixed, not kept" lock and is dropped (B,C). Replacement for real ties: round 6.
- Commit prefixes `k4-policy:` (and `k4-tie:` if needed), one row per commit. No hook blocks them (C P1).

## Answer, round 6 (2026-10-05)
Operator: "1a"
- 1a: a real tie (rejection reason 3) is decided by count. The side with more occurrences in the text injected for that route wins (smallest behaviour change). Equal counts: the first judge's pick stands. Commit prefix `k4-tie:`, one row per commit, named in the skill's acceptance record. Nothing waits. B's held objection: the more-copied side can be the wrong one. Accepted cost.

## Decided shape (summary for leaves)
- Scan before each rewrite by a non-rewriter agent, two or three skills ahead. Rows: contradiction, stale fact, wrong fact. Only true rows are fixed. Shared list for cross-skill and blueprint rows.
- Evidence decides first (code, test, confirmed same-field consumer, dated source, computation). No-evidence rows: judge agent, scored blind on evidenced rows, second agent accepts with a typed rejection reason. Real ties: count rule. No operator approval anywhere. "Newer wins" is off.
- One commit per row with every occurrence, before the skill's base commit. Tests, fixtures and byte-stable client text change only in fix commits, under the two-direction red-green proof and the no-shrink count check. Rewrite commits never touch test, fixture or code files.
- Unused-looking text stays, recorded for K11.
- C10: pageType keeps CUSTOM/SECONDARY/uppercase TYPE. write-content reads TYPE plus URL or slug. page-assembly reads TYPE HOME for the root file and pageType for layout. design-components local verifier: own code leaf, failing test first.
- Pilot order: scan arch-create-ia, fix commits, IA checker, base commit and sizes, before-runs, rewrite, audit loop, after-runs.
