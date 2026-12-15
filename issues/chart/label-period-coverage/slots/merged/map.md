# Merged opening map

Skipped batch (one consultant return, no relabelling). A: t4vv, session 4a1015be-44bf-4866-b215-dfd4b32e3375. B: t6dp, session d8fa1aff-16e7-4b47-aaaf-9d96492211f5. Collected 2026-12-15. Shared by label-period-coverage, release-workflow-guard and emdash-section-data.

## Chart 1: label-period-coverage

- P1 [A M2, B F1] "Marine G.:" and "John D.:" reach the matcher whole and fail only the punctuation test in labelBodyPair. One definition, two callers (mockup and render coverage).
- P2 [B P1] Deleting the whole test turns real misses green: typed "Adults only. Price: $49" against a page showing "Price $79 ... Child price $49" in the render path, and a quoted question in both paths. Reproduced by A.
- P3 Options for the test:
  - O1 [A M3] delete it. Smallest, but opens P2.
  - O2 [B] narrow the period ban, and protect title and initial dots inside the label before splitting, so "Dr. Smith" stays whole.
  - O3 [A, after P2] narrow it to `/[!?]|\.\s/`: a period refuses the label only when whitespace follows it, which is the splitter's own sentence boundary. Tried in memory 2026-12-15: both reported names match, a dropped name or body still misses, both P2 cases still miss.
- P4 [A M7, B F2] "Dr. Smith:" already passes in mockups, but the short piece "dr." is skipped by the prose floor, so a mockup that drops "Dr." also passes.
- P5 [A M6, B] Proof: steps in the kept split-label-body fixture and its CLI test. [B] Typed render cases in .claude/hooks/tests/composition-spine.test.ts stage 12.
- P6 [A M8, B] INDEX.md step 10 changes with the rule.

A's leaning: O3, one leaf, with P4 filed on its own.

## Chart 2: release-workflow-guard

- P7 [A M10, B] Job-level condition on the full repository name, before any step. No open fork.
- P8 [A M11, B] Owner-only, fork status, step or shell guards each leave a case open. Removing the file through the updater was rejected on 2026-12-14.
- P9 [A M12, B] A rename skips the job and reports Success, so releases stop silently. A: assert the literal in the kept workflow-shape section, plus a step after merge reading the first run and the new release commit.
- P10 [B] The proof checks the condition against canonical, same owner with another name, and same name with another owner.

A's leaning: one leaf, P7 with the workflow-shape step and the after-merge step.

## Chart 3: emdash-section-data

- P11 [A M15, B F5] Extraction writes each section under its consumer ID. The seed infers the key from source, mapping or role instead, for hero and for blocks.
- P12 [A M15] binding.consumer_id is recorded by contract on every section, dataSource sections included (design-create-compositions/kit/contracts.md).
- P13 [B F5, F6] The emitted page data is the only complete source, because a slice-derived ID exists only there. Join explicit IDs directly, and an implicit slice through the existing heading helpers with a unique match, else stop.
- P14 [B F8, P3] Use the consumer ID as the block `_key`. Installed EmDash keeps supplied keys and checks they are unique. fill-local then reads the key, and the positional pairing goes.
- P15 [A M16] Write a separate seed-time file of block key to section ID.
- P16 [A M20, B F6] A legitimately absent conditional section stays absent. Any other missing section stops with page and section.
- P17 [A M17, B F9] Remove both roles from the text-only carve-out. Leaves inside items are optional except href.
- P18 [A M18, B F10] Sections fed by dataSource never reach the seed. Options: store the exact static dataset in the block where the prop contract is known and stop otherwise [B O1], stop for every dataSource section [B O2], or keep source imports or menus [rejected by both].
- P19 [A M19, B S2, Q4] The service-area grid has three different shapes in the repo: county with cities, county with links, and flat office-towns links. No contract names its collection prop.
- P20 [B] Leaves: identity, writer lists, canonical data. Identity and writer lists are independent.

A's leaning: P12 first, then consumer, then a single source; no slice rebuild, a section that still resolves to nothing stops by name. P14. P17. P18 B O1 for related-page-routes. P19 stop by name until a contract exists.

## Not carried

- A M3, O1 deletion: P2 is a concrete wrong pass.
- A M15 sub-claim that the old inference is enough for sections with no binding: a slice-derived ID is not covered by it (B F5).
- A M16, P15 separate file: duplicate of P14 with one more file.
- A M21 claim that list data depends on identity: B shows writer lists are independent.
- B O2's label protection before splitting: needs a maintained list of titles, and the reported outcome is met without it. Its failure, P4, is a different rule and gets its own report.
- B P5 typed render cases: the shared matcher is the only place that changes, so one kept test at the CLI reaches it. The P2 guard still needs one kept negative.
- B F6 heading-helper join: adds a second reconstruction of extraction's rule. The contract makes it unnecessary, and the stop catches the rest.

## Points where positions differ

- P3: O3 against B's O2.
- P12 and P13: the contract field plus a stop, against a unique heading join.
- P18 and P19: how much canonical data to carry now.

## Rebuttal: map-rebuttal, 2026-12-15

Skipped batch, seat B: t6dp, session d8fa1aff-16e7-4b47-aaaf-9d96492211f5 (slots/map-rebuttal-B.md).

- R1 against P3 O3 (a full stop before a closing quote is missed): carried. The rule treats any period followed by non-letters and whitespace as a sentence end.
- R2 against P3 and P5 ("Dr. Smith" with words in between still misses in the render check, and a mockup test cannot reach it): carried. Single-letter initials and the five titles already rejoined in humanizer-validator/scripts/lib/paragraph-splitter.ts do not end a sentence inside a label. Render cases join the kept composition-spine stage 12.
- R3 against P9 (a guard-only merge changes nothing in the stripped release, so no new commit appears): carried. The after-merge step reads that the publish job ran, not skipped.
- R4 to R7 against P12, P17, P18 and P19: carried into emdash-section-data's forks: compositions without a binding stay supported, dataSource is told apart before any writer lookup, a flat office-towns grid is a known supported form, and the related-links row is decided once for writer and canonical items.
- No standing dissent on charts 1 and 2.
