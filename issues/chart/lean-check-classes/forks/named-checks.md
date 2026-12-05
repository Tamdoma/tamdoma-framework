# Named-checks: outcome checks the operator decides by name

## Question

Signposts 5a: checks on outcomes are decided only by name. This fork brings them to the operator in batches by area, each check with: name, what it stops, recorded stops (gate failures do not reach the block log, map E6, so name the source used), wrong-stop examples, what still catches the failure if cut, and a recommendation (keep, stop goes and the number stays as reviewer evidence under classes 3a, or delete).

1. The 14 blocking gate entries in `verification-gates.json` outside `dev-build-astro` and `dev-build-emdash` (map E5; `dev-render-satellite` `photos-placed-this-visit` already goes to lean-walk-control): one table.
2. Quality judges outside astro and emdash (`test-verify/scripts/check-writing-pages.ts`, `write-review-copy/scripts/check-review-edit.ts`, `design-create-compositions` checkers, `test-audit-design-impeccable` scoring, satellite network audits, dev scanners): which stop on a score (classes 3a applies without a question), which stop on an objective fact (kept under 4a), and which need a name decision. Owner per shared body (pitch motion coverage imports `dev-build-astro/scripts/motion-runtime-fixtures`): this chart or lean-astro-lane.
3. Satellite thresholds (map X12): exact leaks and repeats as protection, fuzzy similarity thresholds as evidence (C), or the operator decides each (B).

Keep the operator's load small: a check already decided by a taken answer (classes 1a-4a, wrong-stops, admission door's reading) is listed, not asked. Only checks where the answer is a real name decision reach the round, grouped so one reply covers a batch.

### Carries

Signposts 3a, 4a with the deterministic-code rule, 5a, 8a. Split 2a. Classes, wrong-stops taken (forks/classes.md, forks/wrong-stops.md `## Taken`, including the parallel-workspace constraint); admission door's reading (forks/admission.md `## Findings`). Map: slots/map-merged.md (E5, E6, E10, X9, X12, After rebuttals). N3 pending: no protection branch is cut before the operator's N3 answer. Consumers: E10, a consumer skill text may rely on a stop (fix-rerun-HALT), so a changed script changes its caller text in the same leaf.

## Findings

- Notes: slots/named-checks-A.md, -B.md, -C.md, -D.md; merged with rebuttals in slots/named-checks-merged.md (`## After rebuttals`).
- Listed, not asked: all 14 gates kept under 4a (mixed branches of `homepage-directions-valid` and `editorial-direction-complete` follow Q3); the 40-character floor goes (3a); the impeccable default-route halt, sanctions halt, waiver step and frontmatter phrase go (no blocking rule exists, `impeccable-design-contract/INDEX.md`); `check-review-edit.ts` and the landing order check kept; pitch motion source-form branches nominated under 2a with a rendered probe.
- Gate pain: `gate_runs` in `.hook-state.json`, 2 non-build runs locally, 0 failed (B F2, D).
- Research: Tian et al., arXiv 2608.09666 (Aug 2026); Ji et al., SciStyleBench, arXiv 2608.01666 (Aug 2026) (D).

## Taken

- 2026-12-05, operator, round 3: "1a - make sure the model does screenshots and comparisons, like real e2e comparison, not just ballparking. Needs to be cheap on tokens and effective | 2a | 3a |"
  - Final shape checked by B, C, D (slots/final-shape-named-checks-*.md). Listed items (14 gates kept, 40-character floor goes, impeccable dead halt and its waiver step and frontmatter phrase go, `check-review-edit.ts` and the landing order check kept, pitch motion source-form branches nominated under classes 2a) stand by silence.
  - 1a: the three fuzzy pair metrics (text overlap, DOM, slug), their thresholds, their share of the stop and the skill text's fix-rerun-HALT line go. `network-comparison.json` stays: the exact checks run in the same comparison, identical design-system slug still blocks through `failedPairs`, and `verify-rendered-review.ts` reads the result (B D6, C, D F1); the leaf shows a fuzzy-only pair proceeding while an identical design-system slug still blocks. The rendered variety review (`test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`) is the similarity check: it compares real screenshots of both sites pair by pair and decides on the renders, never on ids or numbers.
    - Cheap on tokens, locked now: the carry of unchanged pair verdicts stays (home photos always judged fresh); each capture is read once per unit, and the captures for one page kind are read in one batch, not one image per turn (B, D).
    - Measured by the leaf, shipped only if the same cold captures and model give the same verdicts and visible reasons for fewer billed tokens (D F5): one grid sheet per kind of every site's 1440 view to shortlist pairs, then full captures for the shortlist (B); dropping the 360 view for non-home kinds (B, C); pair contact sheets (C; B and D expect them to cost more and hide type); unit splitting where a 10-site network nears the context limit (C).
    - Effective: captures show the first 800 pixels of a page, so a layout repeated below the fold is not seen (B D5); the leaf measures one reduced full-page capture per kind at 1440 and keeps it if it costs less than it misses.
    - Proof: no existing recording runs the variety unit (the four `rendered-review` recordings are per-site units; `same_design: true` exists only in hand-written fixtures) (B, C, D; A's brief named them wrongly). One new paid recording under the standing grant: from `distinct-15/case` sites, one distinct control and one planted near-copy (one site's design rendered with another's words and photos), recaptured headless, sent to the real variety unit with no carry; the home default verdict is `same_design: true` for the near-copy and false for the control, with reasons naming what the captures show. It is stored under `.claude/hooks/tests/fixtures/unit-outcome/` for the existing `rendered-variety` kind and replayed by `unit-outcomes.test.ts`, no new test file; the model's catch is shown once at recording, the replay proves the pipeline (B D1, C, D F3; lean-tests regrowth 1a).
    - Foreclosed: 1b, 1c.
  - 2a: the whole satellite Lighthouse run goes with its floor, retries and its halts `LIGHTHOUSE_SAMPLE_DRIFT`, `LIGHTHOUSE_VERSION_MISMATCH`, `LIGHTHOUSE_RUN_FAILED`, since no review reads the scores (classes 3a, B D2). lean-astro-lane is told the satellite floor is gone; the main build floor stays its decision. Foreclosed: 2b.
  - 3a: every exact leak and repeat check stays a stop: client name or domain, generator metadata, EXIF location, shared photo hash, shared favicon, identical design-system slug, repeated chrome label, repeated four-word authored string, identical homepage direction or intent sequence. The per-word client-name split waits for N3. Foreclosed: 3b.
