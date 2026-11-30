# Review A: excerpt-allowlist-names

Base reviewed: `650f863be5dbc7eea683a231a2edb2ded989a0a1` (merge-base of HEAD with origin/main `650f863be5`; the implement refresh base `70c01326cb` is an ancestor, main moved during the leaf). Reviewed head: `ed4d95e468`. 76 files in the leaf diff, all confined to `write-satellite-content` sources/tests/docs, `fixture-network` fixture trees and `renderer-expectations` fixtures. No AREA.md in the diff.

## Evidence read

- brief.md, design.md, plan.md incl. Implementation notes, implementation/report.md, all four test files' new cases, the contract helper and four call sites, recording diffs (allowlist deltas verified exact against plan D4), recording-meta.json (grant literal, 8 sessions, 3.45 USD, source_revision bound to the U1 commit's pre-rewrite twin — same tree), refresh logs u3-refresh-write/-2/-recheck, expectations pre/post, all criterion check logs, commit messages and Test-Change trailers.
- Verify receipt: `verify leaf 9281f5ba0b: green` reused for tree-identical head `ed4d95e468` (reuse printed; tree identical proven by A's `git diff` 0 lines; I verified the same diff is empty independently).
- Paid usage: one invocation, 8 of 16 sessions, cost 3.45 USD — within grant bounds and consistent with the sizing reason in plan D4/report. No unexplained paid activity; the plain-`bun` recording slip was corrected by re-running inside run-check and the kept log exists.
- Spine flake: e-compat red twice under host load average 24-55 as a 5000 ms test timeout, green isolated in 3.9 s and green in the final full-file run on head. The leaf diff cannot plausibly affect wall-clock timing; accepted as environmental, final proof green.

## Findings

### Fix

**F1 — The sentence-opener skip never fires at standard sentence spacing inside multi-sentence excerpts, so criterion 2's skip rule does not hold exactly where the design's `. ! ?` clause exists to operate.**

- Realistic source: real user content — the capture/freeze pipeline (`topic-facts.ts --freeze`) binds excerpts verbatim to captures and imposes no sentence-count bound, so a captured excerpt containing two sentences is an ordinary input. Representative real output of an input from that source (probe on head): `excerptProperNouns('Alpha solutions exist. Three filtration stages follow.')` returns `["Three"]` — the plain Title-case opener of the excerpt's second sentence enters the allowlist — while the whitespaceless chain `'...solutions.Three filtration...'` returns `[]` (skip fires). After `. ` the character before the token is a space, `opensSentence` is false, and the skip never evaluates.
- Consequence today: for any fact whose excerpt runs past one sentence, every common sentence-opening word ("The", "Three", "However", "After") becomes an allowlist entry and is erased from scans on that page, exactly the "lets common sentence words in" pollution the fork rejected 1b for. The design's own `. ! ?` clause is dead code at standard spacing: it can only ever fire in the typo shape `word.Next` with no space, while the brief's What line states the rule as "skipping a plain Title-case word that opens a sentence" with no spacing condition. An alternative posterior reading (any token after a `.` anywhere upstream) is absurd — it would skip mid-sentence proper nouns — so sentence-initial-after-whitespace is the only sensible reading, and the implementation satisfies it only for zero-space continuations.
- Criterion hit: brief criterion 2 ("The skip rule holds exactly"). plan.md records the raw-character reading as an implementation choice, but the choice resolves an ambiguity the wrong way against the design text and the brief, so the deviation stands for repair regardless of where it was introduced.
- Repair note for the fixer: the repair is fixture-neutral — all 45 fixture excerpts and both byte-baseline excerpts are single-sentence (verified: zero `[.!?]\s+[A-Z]` continuations), so no re-record or fixture move follows from correcting the boundary detection (skip whitespace backward to the preceding non-space character; excerpt start or `. ! ?` there). New cases showing red before repair: a `. `/`! `/`? ` continuation opener is skipped, mid-sentence tokens after commas/colons stay.

### Nits

**N1 — Verbatim repetition of a marked multi-token excerpt name is rejected.** `Botox® Cosmetic` in an excerpt yields entry `Botox Cosmetic` (marks stripped by locked decision), the scan regex matches `Botox® Cosmetic` as a run in prose, and the alphanumeric-boundary erasure of `Botox Cosmetic` does not match because the internal `®` breaks the boundary; the page's own verbatim copy is flagged. Probe on head: `unknownProperNoun('Botox® Cosmetic was applied.\n', ['Botox Cosmetic'])` → `"Botox® Cosmetic"` while the unmarked repetition passes. Deferred because: no committed excerpt carries a marked multi-token name (scan of all 45: none), the design locks both marks-stripped entries and no scan-side mark strip, so the interaction is a designed-in stated-limit-shaped behavior until a real excerpt exhibits it. Promotion evidence: any real captured excerpt with a marked multi-token brand name (e.g. a medical-aesthetics network sourcing "Botox® Cosmetic", "Juvederm® Voluma") — precisely the industry #922 came from.

**N2 — The comment above the allowlist union in assemble-page.ts (~line 354) is stale**, still describing "each topic fact's publisher" as the fact contribution with no mention of excerpt names after the duplicate spread was deleted. Deferred: comment-only, costless to misread since the builder's own doc comment is correct. Promotion: none — cosmetic.

## Test-adequacy check

- All five pinned skip-rule cases are present and red-demonstrated at planning with exact kept outputs; three violating-edit reds demonstrated (skip absent, strip-then-check, tokens one-by-one). Negative controls green at implement end. F1's input shape (multi-sentence excerpt) has no test — consistent with the finding.
- Test-Change trailers: each branch commit carrying test/fixture paths has them (verified counts: 22 on the recording commit, 34 on expectations, 10 on the re-render, 1 on the README, per-file lines present); the rewrite to add them is tree-identical.
- No planned test was skipped or filtered; proof commands match plan.md; the U3 proof-command correction meets the equivalence guard (same sites/inputs, deliberate input rejection hard-fails, byte-deterministic recheck green).

## Documentation check

Behavior changed: the proper-noun evidence surface. SKILL.md line 123 updated correctly (verified sentence). fixture-network/README.md line 66 updated correctly. No other doc page describes the changed surface; kit/quickref.md untouched as designed. The assemble-page comment staleness is N2. Otherwise no documented behavior changed beyond what these cover.

## Verdict

`fix` — F1 blocks.
