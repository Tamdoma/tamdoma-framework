# Merged notes: review-proof

Sources: A below, [B](review-proof-B.md), [C](review-proof-C.md).

A (written before reading B and C): 1a, because a fully measured failure should not rest on the model reading prose, and verify already polices review completeness (D9). 2a, because stub PNGs cannot exercise a visual judgment and the standing design forbids the review leaf building its own case seeding.

## Q1
- 1a rubric plus deterministic cross-check in verify (A,B,C). Measured phone header or menu-close fail must appear as a P1 fail for the exact (url_path, width, state), else verify halts (B,C). The rubric states the same rule, with an agreement test over shared cases (B,C).
- 1b rejected (A,B,C): one recorded response proves one response; #344 passed this review shape with the defects visible (C).
- Cost: verify parses the capture manifest and measured JSON for `header` and `menu-open` (today it only hashes the manifest, `verify-rendered-review.ts:180-184`) (C). A halt forces a re-review session (C).
- One direction only: a model fail where measured passes does not halt (C).

## Q2
- 2a (A,B,C). Prerequisite leaf extends `run-unit-outcome-proof.ts` (`:72,468-724` seeds stub PNGs) to seed a rendered-review case from a committed case directory, hashes computed from the case files at seed time (B,C), and to assert the expected review result per case, not only unit completion (`runKind` `:943-981` checks dispositions and provenance only) (B). Review leaf commits two real-capture cases and records them under a grant (A,B,C).
- 2b rejected (A,B,C): whole-run blast radius; forcing alike fights the spreader upstream (C).
- 2c rejected (A,B,C): ships a blocking judgment whose first test is a paying network (C).

## Evidence
- `verify-rendered-review.ts:186-194` D9 menu-open entry check, existence only (B,C).
- `page-measure.mjs:243-260` desktop nav geometry only; phone facts are product work in the phone-chrome leaf (B,C).
- `run-satellite-live-replay.ts:187-200` spans research to review (B,C).
- Sibling grant shape: `satellite-page-structure/forks/writer-recordings.md` Taken, 2 attempts per capture, 6 sessions max (B,C).

## Pitfalls
- Unrelated P1 fail satisfies the check: exact tuple match (B,C).
- Missing new fields read as success: halt naming recapture, never skip (B,C).
- Verify cross-check merged before the phone fields exist halts every review: same leaf, fields first (C).
- False-pass review over failing measured evidence must be refused by a test (B).
- Hand-patched recordings: re-record only under grant (B).
- Borderline pairs flip between sessions: unambiguous cases, report states borderline pairs unproven (B,C).
- Case size: home plus one shared page kind (C).

## Where slots differ
- Look-alike case construction: B wants distinct recorded profile ids whose pages deliberately look alike, so the negative exercises judgment rather than a duplicate-profile check. C proposes a same-profile same-modules pair built at review-input level.
- Target size: B asks for real network-scale peer context (one reviewed site plus up to fourteen peer manifests). C bounds case size to the page kinds the judgment reads and peers at network scale only where P2 needs it.
- Unasked, both: grant numbers and recovery (B,C); case refresh ownership when later renderers render differently (C).
