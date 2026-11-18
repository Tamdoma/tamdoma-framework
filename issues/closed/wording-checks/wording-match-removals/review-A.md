# Review A: wording-match-removals

Base 70633028a9; reviewed head 3a74bf0a43. Initial review, blind (B's review not read).

## Evidence

- Diff `70633028a9..3a74bf0a43` inspected whole: validator rewrite, citation removals + `sourcing_calls` contract, conflict-word removal, five angle-prose edits, planned tests and fixture flips.
- Green proofs on head already kept by implement: `check-body-blocks-after-1794951740640` (10 pass), `check-body-blocks-siblings-1794951743952` (47 pass), `check-citation-fixture-final-1794951808067` (all fixtures incl. fail-side 02/03/04/05/07), `check-variant-count-after-1794951764950` (5 pass incl. deliberate break), `akrogon verify` green receipt `check-cheap-1794951801498`. No rerun: no code change or missing evidence since.
- Criterion mapping confirmed: planned reds recorded in plan.md match the removed checks; deliberate-break case (`req-1`→`req-9`) fails; `Test-Change` trailers cover all four changed test/fixture files.

## Fixes

- F1 `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md:130` still instructs the `pr-research-qa` QA turn to "re-score the selected angle's evidence against the scoring matrix + 80+ gate". The gate this line names was deleted by this leaf (commit 3a74bf0a4), leaving the instruction describing library rules that no longer exist. Source: the blueprint is composed at the next data-led-pr-campaign run and hands the QA model a defunct threshold. Consequence today: QA applies or invents a gate the library dropped — exactly the sourceless check this leaf removes. Criterion 4 (no angle text blocks below a score). plan.md D5 flags the line as "un-owned" but the implement rule requires updating docs the diff makes stale; minimal repair is rewording to "the scoring matrix" (no ownership question for the line itself since the leaf's V17 covers C10's gate wherever it surfaces).
- F2 `source-citation-check.md:33` Purpose still says the validator hard-fails on "unsupported percentage targets" — the check this leaf deleted, and the `UNSUPPORTED_PERCENTAGE_TARGET` enum is gone from the same file, so the doc contradicts its own contract. Source: the next analysis-phase executor reading the subroutine. Consequence today: the checker may reject percentage claims or emit a removed case name. Criterion 2. One-word repair: "unsupported percentage targets" → the resolver-unbound phrasing the claim classes carry.

## Nits

- N1 Committed replay transcripts under `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/` (e.g. `analysis-happy/transcript-child.jsonl`) and `kit/fixtures/recordings/` embed the old subroutine text and `UNSUPPORTED_PERCENTAGE_TARGET` code. Replays assert tokens unconnected to the removed check, so nothing fails today; deferred because recordings are verbatim captures under standing-design's recorded-output rule. Promote to Fix if a replay starts asserting the removed text.
- N2 `sourcing_calls` is a contract addition with no producing run under this leaf; criterion 2's unproven-choice fallback is correctly stated in report.md. A Nit against the criterion's function-check clause itself is out of scope; no consumer asserts the new key yet.
- N3 `extractH2Sections` now treats `#`/ `##` inside a fenced code block as a section boundary; inherited from the previous H2-only split (pre-existing limitation, no realistic trigger found in writing pages).

## Doc line

Changed behaviors checked against docs: `.claude/hooks/AREA.md` and `.claude/docs/validation.md` name no body-block shapes (no claim to update there); `dev-build-astro/.../page-assembly.md` "bodyBlocks" is unrelated JSX. Stale doc claims found are F1 and F2 above.

## Verdict

fix
