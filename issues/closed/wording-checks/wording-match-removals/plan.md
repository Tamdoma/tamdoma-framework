# Plan: wording-match-removals

Slot A synthesis, 2026-11-17. Removes four sourceless wording checks under signposts W1/W2 and design V13, V14, V15, V17. No paid calls; no grants, inputs, produces or env names on the leaf.

## Decisions

- D1 Blank-section rule (V13, criterion 1): in `validate-body-blocks.ts` a section is blank only when zero non-whitespace lines sit between its heading and the next heading of the same or higher level. Any non-whitespace line — image, HTML, list, table, bold lead, code, horizontal rule, a lower-level heading — counts as content. `BODY_BLOCK_PATTERNS`, `hasBodyBlock` and the frontmatter/metadata/navigation title-word skip are deleted; the kept name list drops their entries and the block message is rewritten to the blank rule. The heading set stays H2 (the module's declared scope); "same or higher" for H2 means H1 or H2. Why no source for the old check: audit-C C4 — admitted-shape list and title-word skip decide sufficiency with no evidence.
- D2 Proximity reject removal (V14, criterion 2): the 12-word benchmark-word block, the percentage-interval pattern and the `UNSUPPORTED_PERCENTAGE_TARGET` case are removed from `source-citation-check.md` and `verify-validation-fixtures.py`. The literal folklore list, placeholder list, claim-class scan and citation resolver stay. The subroutine gains one line: each written `source-citation-<side>.json` records the checker's sourcing call per evaluated claim with `call`, `reason` and `evidence` fields. Why no source: audit-C C5 — proximity is not evidence a range is unsourced.
- D3 Conflict-word removal (V15, criterion 3): `check-variant-count-proofs.ts` drops `prepLog.toLowerCase().includes('conflict')`; the `prepLog.includes(conflict.requirement)` line stays. The script header comment is updated to match. Why no source: audit-C C7 — the requirement id on the next line already checks the substance; the English word is a wording pin.
- D4 Angle-gate removal (V17, criterion 4): every "must clear/score 80+" gate in the owned files is reworded to carry the weighted score as selection evidence. The scorecard, weights, kill rules and per-option WEIGHTED SCORE fields stay. Exact edits in the checklist below.
- D5 Scope notes for review: (a) the 40-80 word description counts named in design V17 live only in `_template/SKILL.md`, `meta-create-skill`, agent templates and docs — all owned by sibling leaf S11 authoring-quotas (widened.md:40), which names "C3, 40-80 words" as its scope; this leaf's owned files contain no such counts, so none are touched here. (b) "80+" residue outside the owned list: `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md:130` (QA gate, reconciled under open leaf 07s per the library provenance map) and `.claude/workspaces/seo/data-led-pr-campaign/examples/angle-options.example.md` — flagged, not edited.
- D6 Test files: new `.claude/hooks/tests/validate-body-blocks.test.ts` (criterion 1), new cases appended to `.claude/hooks/tests/variant-count-proofs.test.ts` (criterion 3, `Test-Change` trailer on the commit), updated fixture expected/INDEX files for `06-unsupported-target-range` (criterion 2 input). No test exists for the citation record's function checks (D2): no run or recording produces `source-citation-*.json`; the report states the sourcing call is unproven and names what the reviewing seat reads (the subroutine text and any run artifact the leaf makes). Criterion 4 is a model-choice reading: "reviewing seat reads the text" is the named proof; no text-match test is added.
- D7 Unit ordering: U1, U2, U3 touch disjoint paths and share no resource — wave 1 together (3 units). U4 (angle prose) follows in wave 2 alone so prose edits and test runs stay separate; nothing depends on it.

## Read-first

- `docs/reference-index.md`; `.claude/hooks/AREA.md` (validator wiring); `issues/chart/framework-proxy-gates/slots/audit-C.md` (C4, C5, C7, C10); `issues/chart/framework-proxy-gates/forks/{signposts,widened,scope-and-remedy}.md`; `/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md` (interpretation lines in design.md); `learnings/LESSONS.md` lines 2026-11-12 (sibling-test grep) and 2026-11-04 (masked deliberate breaks).

## Interfaces used

- `validateBodyBlocks(filePath, content) -> { allowed, message }` — signature kept (callers: `.claude/hooks/index.ts:132`, profile `body-blocks`); `shouldValidate`, `extractH2Sections` kept.
- `verify-validation-fixtures.py` — runner: `python3 -I <script>`; fixture `expected.json` shape `{verdict, validator, failures[]}`; INDEX tables keyed by `| group | case | verdict |`.
- `check-variant-count-proofs.ts --recording <dir>` — replay assertions over committed recordings; `.claude/hooks/tests/variant-count-proofs.test.ts` drives it.

## Waves

### Wave 1

- U1 body-block validator. Owns `.claude/hooks/validation/validate-body-blocks.ts`, `.claude/hooks/tests/validate-body-blocks.test.ts`. Test commit first (shown red), then the validator rewrite.
- U2 citation-check proximity. Owns `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/source-citation-check.md`, `.../scripts/verify-validation-fixtures.py`, `.../kit/fixtures/validation/source-citation-check/06-unsupported-target-range/{expected.json,INDEX.md}`, `.../kit/fixtures/validation/INDEX.md`.
- U3 conflict-word. Owns `.claude/workflow/scripts/check-variant-count-proofs.ts`, `.claude/hooks/tests/variant-count-proofs.test.ts`. Test commit first, then script edit.

### Wave 2

- U4 angle prose. Owns `.claude/skills/_shared/libraries/digital-pr-angles/{digital-pr-angle-library.md,pr-angle-agent-checklist.md,INDEX.md}`, `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/{angle-options.md,selected-angle.md}`. Depends on nothing; runs after wave 1 per D7.

## File/criterion checklist

- `validate-body-blocks.ts`: delete `BODY_BLOCK_PATTERNS`, `hasBodyBlock`, title-word skip; rewrite `extractH2Sections`/`validateBodyBlocks` to the D1 rule; update doc comment and block message. → criterion 1.
- `validate-body-blocks.test.ts` (new): 10 cases below. → criterion 1.
- `source-citation-check.md`: remove the benchmark-keyword code block, interval pattern and `UNSUPPORTED_PERCENTAGE_TARGET` enum entry; add the sourcing-call record line (D2). → criterion 2.
- `verify-validation-fixtures.py`: remove `PERCENTAGE_KEYWORDS`, `PERCENTAGE_RANGE`, their load assertion and the window scan in `source_failures`. → criterion 2.
- Fixture 06 `expected.json`, fixture `INDEX.md`, root `INDEX.md` row: verdict pass, coverage reworded. → criterion 2.
- `check-variant-count-proofs.ts`: delete the word test; fix header comment. → criterion 3.
- `variant-count-proofs.test.ts`: add `prep log drops requirement id` (deliberate break, fails) and `passes without the word conflict` cases. → criterion 3.
- `digital-pr-angle-library.md:740`: drop "should score 80+ before writing a press release"; keep the scorecard and state the score is recorded as selection evidence.
- `pr-angle-agent-checklist.md:177`: drop "Lead angle should score 80%+"; the scorecard rows above stay.
- `INDEX.md:31` (library): remove "80+ gate" from the merged-status wording.
- `angle-options.md`: line 20 scorecard FILL drops "must clear 80+ / if no candidate clears"; line 48 Recommendation drops "only after ... the 80+ gate is met".
- `selected-angle.md:16`: drop "clears the 80+ library scorecard gate".

Doc line: no other agent or human doc names the removed checks (greps for body-block shapes, UNSUPPORTED_PERCENTAGE_TARGET and 80+ find only owned files plus the un-owned residue in D5b).

## Verification

| Criterion | Observation (boundary, before → after) | Command | Red shown | Size / rerun trigger |
|---|---|---|---|---|
| 1 | `validateBodyBlocks` on real section shapes: blank-only blocked; image/HTML/sub/bold/number/rule allowed; empty nav-titled and H1-bounded sections blocked | `akrogon run-check --name body-blocks-planned -- bun test ./.claude/hooks/tests/validate-body-blocks.test.ts` | check-body-blocks-planned-1794951638769-4057237.log: 4 fail on today's code — bold-lead line expected allow got blocked; horizontal rule expected allow got blocked; H1-boundary expected blocked got allowed (today the H1 counts as content); empty '## Navigation' expected blocked got allowed (title-word skip) | seconds; rerun after `validate-body-blocks.ts` edits |
| 2a | Fixture script verdict on 06 flips fail→pass when `expected.json` says pass; fixtures 02, 03, 07 (unbound claim) and 04, 05 (folklore) stay fail | `akrogon run-check --name citation-fixture-planned -- python3 -I .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py` | check-citation-fixture-planned-1794951650754-4058198.log: 06 reports expected pass got UNSUPPORTED_PERCENTAGE_TARGET fails | seconds; rerun after `.md`/`.py` removals |
| 2b | Sourcing-call record: function checks only — record exists, keys valid, reason not blank. No committed run artifact produces `source-citation-*.json` and no recording replays this validator; report states the choice unproven and names the subroutine text + any run artifact the leaf makes as what the reviewing seat reads | — (model-choice line; no test, no paid call) | — | — |
| 3 | Replay of committed recordings: passes with the word removed; fails when `req-1` is dropped from `prep-log.md` | `akrogon run-check --name variant-count-planned2 -- bun test ./.claude/hooks/tests/variant-count-proofs.test.ts` | check-variant-count-planned2-1794951662819-4058527.log: "passes without the word conflict" expected 0 got 1 (word test still active); req-drop case passes green as FAIL conflict (deliberate break) | seconds; rerun after script edit |
| 4 | Owned files no longer gate a score below 80; score remains as evidence. Model-choice criterion: proof is the reviewing seat reading the text; no mechanical test added (text-match prohibition) | — | — | — |

Removed-check registry (standing-design): C4 shape list + title-word skip — nothing else catches blank sections; it was a proxy (blankness itself is the kept function). C5 proximity reject — a proxy for sourcing; the literal lists, resolver and claim scan stay. C7 word test — the requirement-id assertion on the next line catches the same bug. C10 gate — a proxy for selection quality; the score stays as evidence.

Operator blockers: none. Credentials: `env_names: []`, nothing missing.

## Implementation notes

- 2026-11-17 (B, check.repair): Remove the blueprint QA's remaining 80+ instruction under brief criterion 4 and design V17, and align the source-citation Purpose with the retained resolver and literal-folklore checks under brief criterion 2 and design V14.
- 2026-11-17 (A, check.fix): Review-B F1 — `check-analysis-completion.ts` rejects the new `sourcing_calls` key; repair requires the consumer to accept and function-check the record (brief criterion 2's record line) and `verify-analysis-completion.ts` to cover it, keeping real captures unchanged and no paid call. Also correct the plan/report claim that no recording produces `source-citation-*.json` — `kit/fixtures/recordings/pass-two-review-notes/` does.
