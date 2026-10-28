# Review A: template-member-images — check.review

Base: `7b6f49589` (== `origin/main`). Reviewed head: `4cf837d65`.
Scope: whole initial diff (4 commits) vs `plan.md`, `design.md`, `brief.md`, `implementation/report.md`, live surfaces.

## Verification evidence

- `akrogon verify` on `4cf837d65`: green (receipt in implement pass).
- `check isa-u1-verify: 0 implementation/check-isa-u1-verify-1793156347414-2326652.log` — 27/27 `image-slot-assignment.test.ts` (criteria 1–5).
- `check extract-u2-verify: 0 implementation/check-extract-u2-verify-1793156349639-2327482.log` — 2/2 `extract-template-family-spine.test.ts` (criterion 6).
- `check spine-bypage-verify: 0 implementation/check-spine-bypage-verify-1793156356199-2327805.log` — `by_page family` spine test (criterion 8).
- `check isa-v1: 1`, `check isa-v2: 1` — planning-era violation probes proving criterion-4 tests catch their violations; reverted before commit.
- `Test-Change:` trailers on `eb2ffcda6` cite the plan criteria for all three touched test files; no old expectation changed (all additions).
- Planned proofs run post-final-commit on `4cf837d65`; no proof-command corrections needed.

## Judgment vs criteria and decisions

- **C1** ✓ — T1 green: three reviewed assignments with `sha256` of real bytes, no pool pick for the slot, no member gaps.
- **C2** ✓ — T2 green: absent member gets `missing` unconditionally (`decl.byPage !== null && manifestEntry === undefined`), no pool pick, no manifest entry.
- **C3** ✓ — T3 green: CLI exit 1, `SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<path>` verbatim.
- **C4** ✓ — T4 seeded-manifest half + existing tests green; `sharedIdentityGaps` fills now require `pool_revision !== 'reviewed'` in both domains; custom-reuse test untouched.
- **C5** ✓ — T4 green: `checkWired` exemption = custom fills ∪ manifest reviewed keys via `manifestRoute`.
- **C6** ✓ — T6 green: `by_page` stripped, member `alt` overrides shared `alt`, `media_path` manifest-only.
- **C7** ✓ — four docs read against rule text: contracts rule 9 + field bullet, Gate 3 list + Gate 4 rules 8–9, audit path-safety + shape bullets, composer Step 3 bullet. Matches F1.
- **C8** ✓ — T8 green: real assign + real extraction + real `check --data`; reuse, no `shared_identity`.
- Design Q2→2a, Q3→3a, F2 honored; manifest shape unchanged; exclusions respected (membership block and publisher untouched).

## Doc surface check

Docs describing the changed behavior (`content-extraction.md` line 208 manifest binding, `image-prop-wiring.md` Step 5 alt contract, `missing-slots.md` TEMPLATE rule) are unchanged and still true; no doc made stale. No `AREA.md` in the diff.

## Findings

### N1 — Nit: `missing_slots` repair lane cannot fill an uncovered `by_page` member

- **Concern:** a criterion-2 composition (`by_page` missing a member) run through the audit emits a `missing_slots` repair item, but `targeted/missing-slots.md` writes nothing into the shared section and verifies a manifest entry `assign` never produces — the item can never converge.
- **Why deferred:** the unfillable-gap class already exists (`empty_pool`, `suggestion_only` produce the same never-repairable items today); the consequence is identical in kind, and the fix needs a design decision on how a member-named image is repaired (composer-authored `by_page` vs a manifest write), not a code change this leaf can make within its locked scope.
- **Promote to Fix if:** a real audit run is shown failing to converge specifically on a `by_page` item where the pre-existing classes would have converged, or the design lane picks the repair semantics and the contract stays unwritten.

No unresolved questions.

## Verdict: `nits`
