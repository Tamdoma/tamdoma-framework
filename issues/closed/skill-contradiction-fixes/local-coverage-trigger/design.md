# Design: local-coverage-trigger

## Binding decisions, verbatim

### From issues/chart/skill-model-rewrite/CHART.md, Forks taken
- Contradictions (operator 2026-10-04): every contradiction found inside a skill is fixed, not kept. Each needs the correct side chosen.
- No personal approvals (operator 2026-10-05): the operator gives standing approval. No step in this process waits for an operator answer.
- Rewrite dropped (operator 2026-10-05, "o1"): no bulk rewrite. Reason: Anthropic says existing prompts work on 5.5 unchanged, no 5.5-harmful pattern exists in the skills (forks/model-style.md), and under rounds 1-11 the rewrite only shortens wording (estimate 10-15%, unmeasured) at about 110 leaves and 10M-55M tokens with a real risk of silent loss. Kept: contradiction, stale-fact and wrong-fact fixes, the tooling leaves that repair real tests and silent readers, the components verifier code leaf. Dropped: rewrite and prep leaves, IA checker, auditor calibration, taught-style leaf, `rewrite-proof-harness` (removed from issues/open by the operator), `model-run-harness` (left failed, not resumed). Forks above that govern only the rewrite (conservation-proof, protected-text register enforcement, leaf-shape, model-style, shared-text, audit-calibration) stay as record and bind no leaf. Contradiction rules (forks/contradictions.md) still bind fix commits.

### From forks/fix-scope.md
#### Answer (round 12)
Operator 2026-10-05: "1a | 2a |"
- 1a: fix every written row (C1-C11, S1-S2, W1 wcag), and re-scan and fix the five sampled skills (write-content, test-audit-technical-seo, design-create-design-system, test-verify, arch-create-wireframe). About 70 rows. No scan of other skills. A row met later outside this set becomes a seed. Reason: honours "found is fixed" without a full hunt, which would repeat the cost the rewrite drop avoided.
- 2a: one issue, parallel leaves. L1 arch-create-ia (C1-C8, S2, S1 lines in arch-create-ia). L2 pageType across skills (C10). L3 arch-create-analytics-config (C9). L4 write-satellite-publish-cadence canned files (C11). L5 remaining S1 lines and W1. L6-L10 one per re-scanned skill. Components verifier leaf per its fork. Each leaf scans its own scope first (C3, C4, C6, C7, C9 re-classed there), look-alikes change nothing. No blocked-by from file overlap.

### From forks/scope.md (round 3 answers that still bind a fix)
- 1a: blueprints and workflow docs are reference only, not reworded. A contradiction or stale-fact fix may edit a blueprint line in its own commit. `workspaces/global/blueprints/_template.md` is in scope as authoring surface (read in a fork by meta-create-blueprint). Reason: 713K characters with exact test pins and no judge.
- 3a: text copied into an output a person reads, or parsed downstream, is byte-stable: deliverable skeletons, quoted question strings, fenced output examples. Each leaf lists it per skill before the rewrite, and the independent auditor checks the list. Reason: the audit checks propositions, not how a client question reads.
- 4a: skill `description:` values are byte-stable. Other model-read files are in only with a named first-party reader, listed in the first leaf. Model text inside code (hook messages, injector headings) is out, recorded as a named gap. Reason: no test covers skill selection.
- 5a: stale facts are fixed in this chart. Each fix is its own commit with a dated outside source, before that skill's rewrite. The operator approves one list, line by line, each line one fact with every occurrence (e.g. rel=next/prev: arch-create-ia, test-audit-technical-seo, ecommerce-website blueprint). A model's memory is not a source. Reason: a fix inside a rewrite diff cannot be told apart from a loss.
#### Amended (scope.md) (2026-10-05)
Operator standing rule from forks/contradictions.md (round 4 answer 3, round 5): no personal operator approval anywhere. 5a's "operator approves one list, line by line" is replaced: the second agent re-reads the dated primary source and confirms the quote, and a row with no confirmed quote is not fixed.

### From forks/contradictions.md
- 4a: wrong-by-math facts are a third list kind, evidence is the formula source plus exact inputs.

#### K4 final-shape check (2026-10-05)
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
#### Answer, round 5 (2026-10-05)
Operator: "1a | 2a | 3a |"
- Standing rule: no personal operator approval anywhere in this process (operator round 4 answer 3, confirmed by not objecting to the round 5 challenge check). Overrides "operator answers no-evidence rows" (1a above) and scope 5a "operator approves one list, line by line". Stale facts: the second agent re-reads the dated primary source and confirms the quote. Wrong facts: the computation is the evidence.
- 1a: no-evidence rows are decided in two steps, nobody waits. Step 1, newer wording wins when the two lines have different `git blame -w -M` dates, kept honest against rows with evidence. Step 2, a judge agent picks the smallest change that fits the operator's goals, a second agent checks, recorded as a policy decision. Every pick is a tagged, revertable commit. Final shape below (tie-break check).
- 2a: text that looks unused is kept in this chart. Each case is recorded for K11. Exception: text a framework test already requires absent.
- 3a: the design-components local verifier repair is its own small code leaf in this chart, failing test first. In the meantime its parsed contract row and trigger sentence stay byte-stable during that skill's rewrite.
#### Tie-break final-shape check (2026-10-05)
Sources: slots/k4-tiebreak-check-request.md, k4-tiebreak-check-B.md, k4-tiebreak-check-C.md. A verified B's counterexample with `git blame -w -M`.
- Step 1 ("newer wins") fails its own calibration before use. Scored rows so far: 4 right (C), 1 wrong (B): `write-draft-landing-copy/SKILL.md:88-89` (e4c2ee9ef, 2026-09-12) runs trust planning before sequencing, while the older `subroutines/prep/trust-signal-planner.md:9,17` (1b47c6a21, 2026-04-20) consumes the sequence, so the older side is right. Under the switch-off the operator accepted (round 5, 1a), step 1 is off from the start (B,C). A timestamp is history, not intent (B). If step 1 is ever re-enabled: compare the commits that introduced the disputed words (`git log -S`), in commit order, every occurrence of one side later than every occurrence of the other (C T1-T3).
- Step 2 is the decider for no-evidence rows. The judge is scored too: on every evidenced row it also picks blind, and both scores go in each skill's acceptance record. A low judge score is recorded as a gap (C R1, R4).
- Contract over example: a consideration the judge must record, not an automatic rule. Narrow form: a stated rule beats an example or template row that breaks it. File rank alone never decides (B F2, C C1-C4).
- The second agent's rejection names one of three reasons: breaks a named reader (the row becomes evidenced for the other side), not the same case (reclassed unsure, changes nothing), or a real tie (C J1, A accepts).
- Proposed point 5 (keep both after two rejections) breaks the "fixed, not kept" lock and is dropped (B,C). Replacement for real ties: round 6.
- Commit prefixes `k4-policy:` (and `k4-tie:` if needed), one row per commit. No hook blocks them (C P1).
#### Answer, round 6 (2026-10-05)
Operator: "1a"
- 1a: a real tie (rejection reason 3) is decided by count. The side with more occurrences in the text injected for that route wins (smallest behaviour change). Equal counts: the first judge's pick stands. Commit prefix `k4-tie:`, one row per commit, named in the skill's acceptance record. Nothing waits. B's held objection: the more-copied side can be the wrong one. Accepted cost.
#### Decided shape (summary for leaves)
- Scan before each rewrite by a non-rewriter agent, two or three skills ahead. Rows: contradiction, stale fact, wrong fact. Only true rows are fixed. Shared list for cross-skill and blueprint rows.
- Evidence decides first (code, test, confirmed same-field consumer, dated source, computation). No-evidence rows: judge agent, scored blind on evidenced rows, second agent accepts with a typed rejection reason. Real ties: count rule. No operator approval anywhere. "Newer wins" is off.
- One commit per row with every occurrence, before the skill's base commit. Tests, fixtures and byte-stable client text change only in fix commits, under the two-direction red-green proof and the no-shrink count check. Rewrite commits never touch test, fixture or code files.
- Unused-looking text stays, recorded for K11.
- C10: pageType keeps CUSTOM/SECONDARY/uppercase TYPE. write-content reads TYPE plus URL or slug. page-assembly reads TYPE HOME for the root file and pageType for layout. design-components local verifier: own code leaf, failing test first.
- Pilot order: scan arch-create-ia, fix commits, IA checker, base commit and sizes, before-runs, rewrite, audit loop, after-runs.

### From forks/components-verifier.md
#### Answer (round 13)
Operator 2026-10-05: "1a |"
- 1a: the check fires when `business_scope` is PLB or SAB, `industry` is one of plumbing, hvac, electrical, roofing, and at least one page has pageType `SERVICE` (normalized `service`). The homepage and industry-detail conditions are removed, because for local IA they are always true and always false. The changes are the trigger cell in `design-create-components/kit/contracts.md:123-124`, the sentence at `:110`, `subroutines/analysis/gap-analysis.md:170`, the verifier, and the four fixtures, which switch to the IA pageType forms (`CUSTOM` home, `SERVICE` detail). The handoff format is unchanged. The leaf is blocked-by L2 (C10). It needs a failing test first and the two-direction proof and no-shrink count from contradictions.md.

### From forks/contradictions.md
- 3a: the design-components local verifier repair is its own small code leaf in this chart, failing test first. In the meantime its parsed contract row and trigger sentence stay byte-stable during that skill's rewrite.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- The rewrite is dropped, so every "before each rewrite", "before the skill's base commit" or "rewrite commit" clause above means: the scan runs as this leaf's first step, and every commit in this leaf is a fix commit. "Recorded for K11" means listed in the implementation report.
- Later answers bind over earlier text on the same point: rounds 5 and 6 close every "Open for the operator" line in the K4 final-shape check, and round 13 (forks/components-verifier.md) replaces the K4 5a components line (no handoff field change, no `industry-detail` row).
- The forks conservation-proof, protected-text, leaf-shape, model-style, shared-text and audit-calibration governed only the rewrite and bind nothing here. This leaf does no rewording beyond the replacement a row names. Skill `description:` values stay byte-stable (scope 4a).
- The proposing agent, the second agent and the judge are separate subagents. Neither the second agent nor the judge proposed the row.
- No vanity tests. A prose-only fix needs no new test. Proof is the row record (both sides quoted, class, evidence or judge decision, accepting second agent) plus the existing checks passing.
- A test or fixture changes only under the K4 two-direction proof: old test on new text fails, new test on old text fails, both recorded with commands in the implementation report, and cases, assertions and fixture cases do not go down.
- No model call, outside call or live run is needed. No secrets are read.
- A check that already fails at this leaf's base commit is not this leaf's to fix. Record it in the implementation report with the base-commit result. This leaf must not make any check worse than at its base.

## Leaf architecture
Owned: `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, `kit/contracts.md` local-business section, `subroutines/analysis/gap-analysis.md` step 3.7, `kit/fixtures/local-business-coverage/**`, and the trigger sentence at `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:198`.
Excluded: ecommerce coverage, the handoff schema, IA templates (pagetype-forms).
Writer and checker share one rule: the contract row is the definition the verifier parses. The prose sentences restate it with the same condition.

Proof commands, run at base and head: the destination blocking checks (`bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest`), `bun run test:local-business-coverage` and `bun run test:ecommerce-coverage` pass.
