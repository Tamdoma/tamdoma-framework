# Plan: reader-focused-copy

Outcome level: instruction-level. Whether writers, the editor and the judge obey the rule is observed at the next network's content-review, not proven here. No model stage, no paid launch, no grant.

## Decisions

- D1. The reader-focus rule is two canonical bullets added to `kit/quickref.md` "Writing brief", replacing the gap tail of the facts bullet. Canonical text (single source):
  - `- Body copy talks to the reader about the topic; it never narrates the writer's drafting inputs, missing sources or drafting constraints. Source attribution, a ranking or review method the reader needs, and the about page's research coverage stay allowed.`
  - `- A point the facts do not back is left out rather than explained.`
  The existing facts bullet keeps its prohibition half (`Anything those facts do not back is never stated as fact: no general claims about causes, risks, outcomes, costs, timelines or rules.`) and drops the tail `Write it as what the author did (from `supplied_facts`) or as something the reader should check or ask.` The two canonical bullets follow it, before the `topic_facts` bullet.
- D2. Consumers reach the rule the way the design states: `write-review-copy/subroutines/lanes/satellite.md` already reads `writer_brief_path` + `writer_brief_section: Writing brief` by reference and is unchanged; `subroutines/phases/verify.md` restates the two canonical bullets verbatim in step 2 (its existing pattern for the cross-site rule); `subroutines/targeted/repair-paragraphs.md` gains one reference sentence after its opening paragraph: rewritten passages obey the reader-focus rule in `kit/quickref.md` "Writing brief". No other instruction surface carries the rule.
- D3. The retired gap instruction is bounded by the two terms `as what the author did` and `something the reader should check or ask`. The test scans every `.md` under `write-satellite-content` and `write-review-copy` for them; `page-kind-blog_post.md`'s unrelated "check or ask about" is out of scope of the pattern (it names reader actions, not a drafting fallback).
- D4. Criterion-3 findings ride `cross_site_copy_review`. Two bullets appended under `## Rule` in `subroutines/shared/cross-site-copy-rule.md`, restated verbatim in `verify.md` step 2:
  - `- A heading or framing shape repeated across sites is a cross_site_copy_review finding, including the same heading text or a heading sequence or opening-framing pattern that recurs.`
  - `- Headings that narrate the page's drafting inputs, missing sources or drafting constraints are cross_site_copy_review findings on every site that carries them.`
  And one exemption appended under `## Exempt matches` (carried to `verify.md` by the existing verbatim agreement):
  - `- A unique, reader-useful heading about a ranking or review method or the site's sources.`
  `verify.md` step 2's mechanical-floor sentence gains `repeated heading or framing shapes` and `headings narrating drafting inputs, missing sources or drafting constraints` as things the judgment covers. `collectCopyEvidence` already carries `headings` and `heading_sequence`; no script change (design exclusion).
- D5. `page-kind-thank_you.md`: the confirmation bullet drops `and state that nothing was sent or stored`; Validation keeps `The confirmation claims no delivery, receipt, or reading` and `the confirmation`/`the onward reading` parts stay required. No anatomy or fixture change: the anatomy fixture's `confirmation`/`next-steps` section names and `PART_LABELS` are untouched.
- D6. `page-kind-about.md`: `how it researches` stays required; the line gains reader-facing framing (`state `editorial_identity.research_method` as how the site researches its coverage, in terms a reader of the page needs`) so the content-review editor does not strip it under the reader-focus rule.
- D7. Tests: one new file `test/reader-focused-copy.test.ts` (committed). No edits to `cross-site-copy-rule.test.ts` or `verify-network.test.ts`; the existing verbatim agreement keeps covering the rule file to `verify.md` for every `## Rule`/`## Exempt` bullet, so D4's additions are covered by it plus the new heading-scoped assertions.
- D8. Design "Open for the plan" resolved: the existing agreement test covering quickref.md and verify.md rule text is `test/cross-site-copy-rule.test.ts` ("the writer guidance states the rule verbatim" and "the verify phase instructions state the rule and the exemption definition verbatim"). It covers rule-file lines only; the reader-focus bullets get their own extraction in the new test.

## Read-first

- `.claude/skills/write-satellite-content/kit/quickref.md` — Writing brief section, lines ~32-45
- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` — `## Rule` / `## Exempt matches` extraction surfaces
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — step 2 Judge flat bullet list (rule file restatement + judgment paragraph)
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` — intro + `cross_site_sentence_repeat`/`cross_site_copy_review` item line
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md` — confirmation bullet + Validation
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` — `how it researches` part line
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` — rule reference at line 10 (verify unchanged)
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` lines 42-43 — `writer_brief_path`/`writer_brief_section` wiring (read only, no change)
- `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` — extraction pattern the new test mirrors
- `.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` — the committed red tests

## Needed interfaces

- `writingBrief()` section slice (same as `topic-fact-docs.test.ts`): quickref text between `## Writing brief` and the next `## ` heading.
- Rule/exempt bullet extraction from `cross-site-copy-rule.md` (same as `cross-site-copy-rule.test.ts`): `- ` lines between `## Rule` and `## Exempt`, and under `## Exempt` to the next `## `.
- `collectCopyEvidence` in `scripts/verify-network.ts` already emits `headings` and `heading_sequence` per page — relied on, not changed.

## Checklist by wave

### Wave 1 (three units, disjoint paths, no shared test resource, no interdependency)

- U1 (criteria 1, 2a): `kit/quickref.md` — replace the gap tail with the D1 canonical bullets.
- U2 (criteria 2b, 3): `subroutines/shared/cross-site-copy-rule.md`, `subroutines/phases/verify.md`, `subroutines/targeted/repair-paragraphs.md` — D4 finding bullets + exemption (rule file and verify step 2 verbatim), judgment-sentence extension, repair reference (D2).
- U3 (criteria 4, 5): `subroutines/targeted/page-kind-thank_you.md`, `subroutines/targeted/page-kind-about.md` — D5 mandate drop, D6 research-line framing.

All instruction surfaces land in one commit after U1-U3; the new test goes green only when every unit has landed, so each unit's own verification is its file's diff shape and the suite runs at the end. If workers are not dispatched per unit, A implements all three serially (the edits are small and independent).

## Verification per done-criterion

All runs use `bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` (plus the named neighbors below). Each observation is the test file's own output; size: seconds.

- Criterion 1 — proven by "the Writing brief states the reader-focus rule and drops the gap instruction" + "no instruction surface restates the retired gap instruction". Catches: rule restated wrong, gap sentence surviving on any surface. Red on base (captured). Rerun trigger: any edit to a scanned `.md`.
- Criterion 2 — proven by "the verify judge step states the reader-focus rule verbatim", "the paragraphs repair subroutine reaches the rule by reference", "the content-review satellite lane reads the Writing brief by reference", plus the gap scan. Catches: verify losing verbatim agreement, repair lacking the reference, a contradicting gap restatement anywhere. Red on base for verify/repair; lane case is a keep-green guard. Rerun trigger: edits to `verify.md`, `repair-paragraphs.md`, `satellite.md`, `quickref.md`.
- Criterion 3 — proven by "the cross-site rule file and verify.md name the same heading findings verbatim", "a unique reader-useful heading about method or sources is exempt", "the mechanical floor heading exemption stays unchanged" (green on base, guards the exemption), plus the pre-existing `cross-site-copy-rule.test.ts` verbatim-agreement tests via `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`. Catches: finding bullets missing or drifting between the two files, exemption lost, floor exemption removed. Red on base for the first two. Rerun trigger: edits to `cross-site-copy-rule.md` or `verify.md`.
- Criterion 4 — proven by "thank_you drops the sent-or-stored mandate and keeps the delivery-claim ban". Catches: mandate surviving, Validation ban deleted. Red on base. Rerun trigger: edits to `page-kind-thank_you.md`.
- Criterion 5 — proven by "the about page keeps its required research section tied to the reader-focus rule". Catches: `how it researches`/`research_method` dropped or de-scoped from reader-facing coverage. Green on base partially (keeps-required half); the reader-facing wording assertion lands with D6. Rerun trigger: edits to `page-kind-about.md` or the Writing brief.

Whole-suite evidence after all edits: `bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` green, `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` green (10/10 verbatim agreement including new bullets), `bun test --isolate ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts` green (single fact-rule statement, gap terms absent from scanned prose is covered by the new file's scan). `test:satellite-content` covers all of them inside `akrogon verify`'s merge gate.

## Condition checks (per criterion, decisions that can break its stated condition)

- Criterion 1 "no longer carries the gap instruction": D1 edits the same section. Case: gap-term scan over the brief and every scanned file — red shown on base (`check-reader-focused-copy-red-*` capture, 7 fails). No later iteration re-adds it; the scan is the standing guard.
- Criterion 2 "none keeps a contradicting version": D2 touches all four surfaces; the scan plus verbatim extraction catches a second wording. Case: same tests; a contradicting restatement elsewhere is what the scan fails on. Red on base.
- Criterion 3 "verbatim floor's heading exemption is unchanged": D4 appends only; the floor-exemption test pins the literal line on both files. Green on base, stays green. A change deleting the line fails it — the case is the assertion itself.
- Criterion 4 "Validation still forbids delivery claims": D5 edits the bullet above Validation, not the ban line; the test pins the ban verbatim. A stray edit to Validation fails it. Red on base for the mandate half.
- Criterion 5 "stays required": D6 edits the part line only; `PART_LABELS` test (`direction-instructions.test.ts`) plus the new case keep `how it researches` required. Red shown: the reader-facing wording half fails on base.

## Notes for review

- The brief's allowance "(B,C)" marks the slot votes from `sameness-rules.md`; the design corrections confirmed them. No brief/design conflict found.
- The `page-kind-anatomies.example.json` fixture names thank_you sections `confirmation`/`next-steps` while `PART_LABELS` and the subroutine use `the confirmation`/`the onward reading` — pre-existing naming divergence outside this leaf's scope; no change.
- `page-kind-blog_post.md` line 21's "steps the reader can take, check or ask about" is reader-facing guidance, not the retired drafting fallback; the gap pattern does not match it.

## Human blockers

None. `env: []` in config; no credential named by the design.
