# Implementation report: wording-match-removals

Serial-solo run (every wave holds one effective unit under the plan's D7 ordering; no workers, no paid calls, no grants). Base `70633028a9` (refreshed from `bd7136c98c` after 106-commit drift, clean rebase). Head after check.fix round 2: `ec13eefd1071347367e9db1b876a97b7ce31874e` (implement head was `3a74bf0a43`).

## check.fix round 1

Review-B F1 (handed to A): the `check-analysis-completion.ts` exit gate rejected `sourcing_calls` via its exact-key check. Repair commits:
- `b278c36ba` consumer: `sourcing_calls` required in `RESULT_KEYS`; each entry function-checked (keys `call,claim,evidence,reason`, call ∈ supported/unsupported/out-of-scope, non-blank strings). `verify-analysis-completion.ts` stamps a valid record onto replayed captures (captures unchanged per B's handoff) and gains missing-key, not-array, invalid-call, blank-reason fail cases.
- `ba7417285` `replay.ts` overlay stamps `sourcing_calls` on overlaid `analysis/source-citation-*.json` (same approach; recorded captures untouched) — fixes the 8 spine-test reds the consumer change caused (`check-cheap-1794952302906`).
B-repaired commits on the branch: `f197af5876` blueprint 80+ gate removed (A-F1/B-F2), `b4f13a5f08` Purpose line corrected (A-F2).
Correction to earlier wording: 'no run or recording produces source-citation-*.json' was wrong — `kit/fixtures/recordings/pass-two-review-notes/run-artifacts/` and the spine recordings carry real validator results. The `sourcing_calls` *choice* stays unproven; its record shape is now covered at the completion boundary.
Proof after repair: `check-analysis-completion-after-1794952269543` (verifier green), `check-spine-after-1794952373758` (50 pass), `check-disavow-build-after-1794952390154` (23 pass), `check-checkfix-proofs-1794952276903` (all criterion proofs green), `akrogon verify` green on ba7417285.

## check.fix round 2

Review-B F3: the overlay stamping invented a `supported` sourcing call the recorded model never made. Repair commit `ec13eefd10`: `stampSourcingCalls` removed (replay is verbatim again); the gate now prints `missing: sourcing_calls` in its keys failure; the known-good replay and promotion setup assert the honest refusal of pre-contract captures; the sha-mismatch case adds a locally-constructed valid-shape record since the sha check sits behind the keys check. Proof: `check-spine-f3fix-1794952746206` (50 pass) and `akrogon verify` green on ec13eefd1.

## Changed files and reasons

- `.claude/hooks/validation/validate-body-blocks.ts` (commit 2151bcdc0c): V13/C4 — deleted `BODY_BLOCK_PATTERNS`, `hasBodyBlock` and the title-word skip; a section is blank only when no non-whitespace line sits before the next same-or-higher heading. `H1` boundary added via `SECTION_BOUNDARY_PATTERN`.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/source-citation-check.md` + `scripts/verify-validation-fixtures.py` (commit dca7cfdfc2): V14/C5 — removed the 12-word benchmark-keyword reject, interval pattern, `PERCENTAGE_KEYWORDS`/`PERCENTAGE_RANGE` and the `UNSUPPORTED_PERCENTAGE_TARGET` enum entry; added the `sourcing_calls` record (`call`, `reason`, `evidence`) to the written report contract.
- `.claude/workflow/scripts/check-variant-count-proofs.ts` (commit 489a364f72): V15/C7 — removed `prepLog.toLowerCase().includes('conflict')`; kept `prepLog.includes(conflict.requirement)`; header comment updated.
- `digital-pr-angle-library.md`, `pr-angle-agent-checklist.md`, `INDEX.md`, `angle-options.md`, `selected-angle.md` (commit 3a74bf0a4): V17/C10 — all "must clear/score 80+" gates reworded; the weighted score stays as selection evidence. Scorecard, kill rules and WEIGHTED SCORE fields unchanged.
- Test/fixture commits: f69355a7dc planned fail-first (new `validate-body-blocks.test.ts`, two new `variant-count-proofs.test.ts` cases, fixture 06 expected/INDEX flips — `Test-Change` trailers carried).

## Proofs

- Criterion 1 (body-block blank rule): `bun test ./.claude/hooks/tests/validate-body-blocks.test.ts` — red at planning (4 fail: bold-lead, hr, h1-boundary, nav-skip; check-body-blocks-planned-1794951638769-4057237.log) → green on head (check-body-blocks-after-1794951740640-4061222.log, 10 pass). Sibling sweep `content-path-matching + validation-profile + hook-syntax`: 47 pass (check-body-blocks-siblings-1794951743952-4061304.log).
- Criterion 2 (citation proximity): `python3 -I verify-validation-fixtures.py` — red at planning on flipped fixture 06 (check-citation-fixture-planned-1794951650754-4058198.log) → green on head (check-citation-fixture-final-1794951808067-4075155.log). Unbound-claim fixtures 02/03/07 and folklore fixtures 04/05 still fail as expected.
- Criterion 3 (variant-count): `bun test ./.claude/hooks/tests/variant-count-proofs.test.ts` — red at planning for the without-word case (check-variant-count-planned2-1794951662819-4058527.log) → green on head (check-variant-count-after-1794951764950-4062962.log, 5 pass). Deliberate break `req-1→req-9` fails as expected.
- Criterion 4 (angle gate): model-choice line — proof is the reviewing seat reading the five edited files; no mechanical test added per the text-match prohibition.
- `akrogon verify` on head 3a74bf0a4: green (check-cheap-1794951801498-4064663.log; minutes-scale run, wall time ~8 min across the verify sweep including test:backlink-disavow-build 8.7s and test:browser-owner 15s units).

## Refresh

- Pre-work refresh: base bd7136c98c → 70633028a9, head replayed clean, report logs kept at leaf/implementation/.
- Post-work refresh: fetch clean, ahead 5, nothing to rebase.

## Known limitations / unverified

- Criterion 2's sourcing-call record is unproven: no committed run or recording produces `source-citation-*.json`. The plan's D6 stands — reviewing seat reads the subroutine text; the choice is stated unproven here.
- D5 notes carried from plan.md: 40-80-word description counts are S11 authoring-quotas scope, not this leaf (none exist in owned files); un-owned 80+ residue at `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md:130` and `examples/angle-options.example.md` flagged for review.
- Every removed check registry: C4 shape list/title-word skip (proxy — blankness is the kept function), C5 proximity reject (proxy for sourcing; literals/resolver/claim scan kept), C7 word test (requirement-id line catches the same bug), C10 gate (proxy for selection quality; score kept as evidence).
- No credentials, no env missing, no operator blockers.
