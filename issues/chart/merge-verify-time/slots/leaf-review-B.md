# Slot B leaf draft review

Evidence below is inspected draft or decision text, 2026-10-28. No implementation measurements were run for this review.

## chain-recorded-audit/brief.md

- F1. Criteria 1 and 7 prescribe proof mechanics, a fixed historical call count and specific test files. Criterion 7 also says “about three times,” leaving its pass boundary unclear. State the required behavior and cost outcome in the brief. Put PATH stubs, the seven-call baseline, named test timeout edits and the measured multiplier in the design or plan. Evidence tier: primary contract text, criteria 1 and 7. The review brief explicitly asks to flag criteria naming test files, assertions or counts.
- F2. Criterion 5 requires a capture with a font that fails to decode **or apply** to refuse, but the design still leaves its detection source undecided. A console decode error does not establish that a valid font was applied. The criterion needs a settled detection contract covering both cases before implementation. Evidence tier: primary contract and decision text, criterion 5 and design “Open for the plan”; chain-evidence correction acknowledges recorded contrast has no font family.

## chain-recorded-audit/design.md

- F3. The correction adds a capture-time font mechanism without settling what observes successful loading and application. Specify that contract and how both refusal cases are demonstrated. Reading computed family alone can report the declared family while fallback glyphs render, so the two listed detection alternatives are not established as equivalent. Evidence tier: primary decision text, “Font proof moves to capture time” and “Open for the plan”; historical observed failure, cutover review-B F2, 2026-10-27, already described in this review context.
- F4. The total fixture-process timeout lacks a child-termination contract. State that expiration fails the command and terminates its active child work. Evidence tier: primary design text, owned surfaces name both child `Bun.spawnSync` and a main-process or package-script time limit; lanes-and-loop correction adds that limit to prevent a future live phase from extending the merge lane. Timing out only the parent while children continue would preserve the resource cost.

## chain-recorded-audit/readiness.yaml

None.

## verify-lane-balance/brief.md

- F5. Criterion 1 measures only core below 226 s, whereas the chart and corrected binding decision require total `framework:verify` below 4.01 min. Subtracting a historical cheap-stage duration does not prove the current total, because cheap duration and wrapper overhead can change. Keep the core target as diagnostic evidence and require before/after full-command timing for completion. Evidence tier: primary contracts, criterion 1, CHART Destination, and lanes-and-loop “Lane target” correction, 2026-10-28.
- F6. Criterion 2 prescribes exactly-once script execution rather than preserving base behavior. Make the invariant that the base checks and their multiplicities are preserved, with no dropped checks and unchanged results. The plan can compare the expanded base and head command graphs. Evidence tier: primary contract text, criterion 2; leaf-review-brief-B.md explicitly asks to flag criteria naming counts.

## verify-lane-balance/design.md

- F7. Standing design and the owned proof currently carry the 226 s derived target but omit a required current full-verify measurement. Align them with the corrected total-command criterion in F5. Evidence tier: primary design text, Standing design and “Lane target” correction.

## verify-lane-balance/readiness.yaml

None.

## Correction after final check: chain-evidence.md

- F8. The capture-time font check can replace my proposed merge-time check for the fixture defect if F2/F3 are settled and proven. Machine-runtime drift remains explicitly unproven because Chrome and blepsis versions are provenance only. Do not retain the superseded Taken statement that binding Lighthouse and blepsis versions covers browser runtime changes. Evidence tier: primary decision text, Taken Q3 versus Correction after final check, 2026-10-28. The correction deliberately does not enforce either machine-level version.

## Correction after final check: lanes-and-loop.md

None. The scope correction and total target are clear. The total-time regression trigger remains recorded off route rather than implemented here, as explicitly decided.

## CHART.md

None.
