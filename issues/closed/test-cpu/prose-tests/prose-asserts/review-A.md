# Review A — prose-asserts

Base: `d79a6b8f7` (post-refresh). Reviewed head: `c33e2695b`. Diff: 26 files, +51/-1049, three commits, all `Test-Change:` trailers present and correctly cited (22 trailers; 4 unmatched-by-rule files carry none — `verify-shape.ts`, `verify-canonical-pull-fixture.py`, `verify-canonical-data-source-fixtures.js`, `scan-skill-shape.ts`, all under `scripts/`).

## Evidence checked

- `akrogon verify` green receipt on `c33e2695b` (`verify leaf c33e2695b…: green`); `hooks:selftest` 3707/0; `verify-aliases` 17/0; all touched-lane file-level runs green (report lists commands + pasted results).
- Diff vs plan: every planned P-site is deleted; kept F/L/H sites verified in `seo-spider-subroutines` (frontmatter/table parity intact), `run-fixtures.ts` (SKILL.md pins minus '11 or more'), `deploy-core.test.ts` (:359 reduced to the two ledger-state tokens), `scan-skill-shape.ts` (check + findings kinds removed, all other checks intact, `skills:scan` green, compliant=92).
- `spec-contracts.test.ts` re-anchor (D5): `renditions=` tail of `coverage_basis` is genuinely unparsed — `verify-spec-contracts.ts` requires only the `coverage_basis: scope=census; surface=…` prefix — so the reworded probes still prove wording-insensitivity with an anchor that exists. Acceptable resolution of the design's "replace anchor or delete case".
- DC1 evidence: ~50 committed md files reword-probed green and reverted across the three units; none committed.
- DC2: `implementation/prose-classification.md` enumerates kept asserts with consumers.
- DC3: `package.json` untouched; no lane emptied (verified: every touched lane still holds F/L/H asserts); `verify-aliases` green.
- Dead code check: `crossSkillCalls`, `analyzeCrossSkillLane`, `CROSS_SKILL_LANE_SENTENCE`, `cross_skill_lane`/`cross_skill_lane_orphan` finding kinds have zero remaining references outside the contract doc.
- AREA.md: none in the diff; no index pointers touch the deleted test files.

## Findings

### Fix

**F1 — `skill-shape-contract.md` still claims scanner enforcement of the deleted lane-sentence check.**
`.claude/workflow/skill-shape-contract.md` §Cross-Skill Lane Annotation (:32-42) states the lane sentence "must carry the following sentence verbatim" and "The scanner matches the sentence exactly; a paraphrase is a violation"; :188 lists "cross-skill lane annotations" in the scanner's owned surface. The diff deleted `checkCrossSkillLane` wholesale, so the doc describes enforcement that no longer runs.
- Realistic source: a skill author or reviewer reading the contract — a real consumer of the doc.
- Consequence today: an author paraphrasing the sentence believes a blocking check will catch it (it won't); an author removing the sentence believes they break a contract (they don't). The contract's normative claim is false.
- Criterion/gap: plan §Docs affected said "none"; the diff makes this doc stale. Hits the review rule "a doc page describing changed behavior with a wrong claim".
- Repair: soften §Cross-Skill Lane Annotation from contract to convention (keep the recommended sentence as guidance, drop "must carry…verbatim"/"a paraphrase is a violation"/scanner-ownership wording), or drop the section; also drop the annotation claim at :188. Match the TOC entry at :212 to whatever remains. Care: many SKILL.mds still carry the sentence verbatim — say plainly it is now guidance, not enforced.

### Nits

- **N1**: nine committed docs still carry the canonical-lane sentence verbatim (`_template/SKILL.md`, `admin-satellite-*`, `meta-create-skill` kit templates, contract doc quote). Without enforcement these are drift-risking guidance copies. Deferred: leaf scope is assertions, not doc content; evidence to promote: an author complaint or a doc audit criterion.
- **N2**: `client-voice-spine.test.ts` FORBIDDEN_WRITER_TEXT deletion asserted on generated briefs/recorded transcripts, not committed md — strictly out of this leaf's scope, but consistent with the leaf's purpose (absence-of-wording pins). No consequence; recorded for completeness.

## Reusable lesson

None new (the reconcile-cleans-detached-worktrees behavior is an akrogon defect candidate, recorded in the report for seeding, not a framework lesson).

## Verification evidence

`akrogon verify` on c33e2695b: green. `bun run hooks:selftest`: 3707 pass/0 fail (post-repair head). `bun .claude/hooks/scripts/scan-skill-shape.ts`: compliant=92, failures=0. `bun test ./.claude/hooks/tests/verify-aliases.test.ts`: 17/0.

## Verdict

fix — F1 is a stale contract claim introduced by this leaf's deletion; everything else is faithful to the plan.
