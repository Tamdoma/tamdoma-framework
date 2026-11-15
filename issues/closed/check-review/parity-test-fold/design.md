# Design: parity-test-fold

## Binding decisions, verbatim

From issues/chart/framework-check-review/forks/named-removals.md `## Taken` (operator 2026-11-13T12:14:55Z, door t3k, verbatim `c2 - all recommended | ...`, accepting `checks 1a 2a 3a 4a 5a 6a 7a`):

- 6: 6a. Planted-defect proof first, then delete the old-copy comparison.
- Option text as presented: "**6a (recommended)** Fold it and delete it. First, three planted defects must each turn a named current test red: a wrong page body, a wrong swapped link, a wrong client link. Then the old-copy comparison is deleted. Cost: the old program stops being a broad check of the whole output for its two sample inputs."
- Foreclosed: 6b keep it (a sure false red at the next intended output change). Raising the timeout is not the repair (A,B).
- Pitfall avoided, binding: "A current test that agrees with a bug because it shares the buggy code: where a planted defect moves the expected result with it, that test first gets a hand-written expected result."
- Merged notes Q4 (B): both the sentinel and the swap branch are covered by the plants.

Exclusions: other named-removals questions belong to other leaves. No other test in `body-binding.test.ts` or `assemble-page.test.ts` is deleted.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: "delete a duplicate only after naming the test that still catches the same bug" is criterion 1; the plants are the deliberate breaks, run in the working tree and removed, never committed, with their red output in the implementation report. Criterion 2 makes the (c) survivor independent, per "tests keep independent expected results". No model or outside call, no machinery.

## Leaf architecture

Owned surfaces:
- `.claude/workspaces/seo/satellite-network/test/body-binding.test.ts`: the test at "assembled pages and evidence drafts are byte-identical to the pre-extraction assembler" inside `describe('assemble parity (criterion 4)')`, and `parityInputs`, `writeParityContent`, `writeParityPage`. The test "the check accepts the page the real assemble just wrote" in the same describe stays.
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts`: only the (c) survivor "body-position client link replaces the sentinel and stays judged" gets a hand-written expected body. The helper `expectedFinalBody` stays: it is used at about 45 sites directly and about 35 more through `seedClean`, so rewriting it would touch most of the file. This file runs under `test:satellite-content`, not `test:satellite-network`. (D)

Named survivors (B, merged notes Q4), checked at HEAD 81ee7dd920: in `assemble-page.test.ts`, "exits 0, prints ASSEMBLY_OK, and writes page plus evidence", "body-position client link replaces the sentinel and stays judged", "a clean swap repair writes the retargeted body verbatim"; in `body-binding.test.ts`, the real-assemble acceptance and the binding cases.

Facts checked at charting (HEAD 7f6b9be9a4, 2026-11-13): both test files pass, 138 of 138 (proof P-PT1). `test:satellite-network` (`package.json`) runs `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/` and sits in `framework:verify:core`.

Open for the plan: which survivor each plant turns red; if a plant turns none red, that gap is a missing test for a real output property, added as the proof of criterion 1, not a reason to keep the old-copy test.
