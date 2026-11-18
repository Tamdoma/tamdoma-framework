# Review A: wireframe-readers-move (check.review, 2026-11-17)

- Base: `57cd18490c`. Reviewed head: `84d58622bc`.
- Verdict: **nits**.

## Verification evidence

- `akrogon verify` on `84d58622bc`: `verify leaf 84d58622bc0e4f285fd41016215b1cdcb1346719: green`, exit 0.
- Final proofs on `84d58622bc`: 829 pass, 0 fail (`implementation/check-final-proofs-1794941143852-4175091.log`). Typecheck green (`implementation/check-typecheck-1794941150937-4184245.log`).
- No code changed since those runs, so no check was rerun in this review.

## What was checked

1. **Carry script** (`write-content/scripts/carry-wireframe-briefs.ts`):
   - It follows D2-D4: all specs are computed before any is written, refusals are coded, and `to_route` stays route-only.
   - Prep Step 6 writes a separate `internal-links.yaml`, so it cannot overwrite the lock `href` that Step 5c writes.
   - The ENOENT on an unknown unit id (report U1 limitation) is unreachable from prep. Rewrite Mode Step 1 halts `REWRITE_UNIT_UNKNOWN` before Step 5c runs.
2. **check-candidate-bindings.js:**
   - The library pre-pass extends the consumer-id anchors (`new Set(fragments[memberRoute] || [])`) and does not replace them.
   - The single-page slug keeps its trailing-slash strip, through `normalizeRouteValue`.
   - The `id-collision` rule skips `data-section` roots.
   - The validator Gates 12 and 13 pass `--compositions`.
3. **H1 owner:**
   - No script or unit subroutine still names a per-type H1 source. Every unit except core-homepage and custom-page defers to `kit/contracts.md`, which now says `inputs.seo.h1`. Those two name it directly.
   - All 6 recorded happy pages open with the carried `inputs.seo.h1`.
4. **Recordings ran the scripts.** The composition-spine prep transcript and the website happy return both call `carry-wireframe-briefs.ts`, and the page-planner transcript calls `read-wireframes.ts`.
5. **Rule pack:** every path `architecture.md` now names exists:
   - `validate-section-contract.ts`
   - `verify-section-traceability.ts`
   - the `Section List Format` heading in `arch-create-wireframe/kit/contracts.md`
   - `_wireframe-notes.md`, which the producer still writes
6. **Test changes:**
   - The family-membership CTA case and the about-rationale regex are removed under the proxy exception. Both cite the real re-record. "recorded service hero resolves on every member with no findings" still catches an unsourced CTA binding.
   - The client-voice custom-page corrections cite D1-D7 and the real happy re-record.
   - The draft-staging line changes no expectation.
7. **Grant count:**
   - 7 of 12 cases are used, which matches the 7 recording logs.
   - The review run that stopped before any session (`check-u5-review-1794940280801-3806905.log`) is correctly not counted.
   - There was no overrun.
8. **Model-choice reading (criterion 6).** I read the `sports-injury` spec against its page.
   - Both `required_topics` of `service-intro` are covered.
   - The `steps` and `faq` blocks are present.
   - The prohibited topic "Dry needling" is absent.
   - The page's handoff notes leave the unsourced testing detail open rather than inventing it.
   - No recorded fact contradicts these choices.
9. **Docs:** no `AREA.md` is in the diff. No documented behavior is left stale.

## Fixes

None.

## Nits

- **N1 Split-stem unit id.** `page-planner.md` Step 2b names a split template unit `<stem>`. That could equal a CUSTOM page slug's unit id, for example a split stem `about` beside a custom `/about/`.
  - Why deferred: it is handcrafted only, and no fixture splits a template (plan L4).
  - Promoted to a Fix by: a real wireframe set whose split stem matches a custom slug.
- **N2 Weaker H1-only assertion.** `family-membership-spine.test.ts` "H1-only writer source" now uses `toContainEqual`, so an extra wrong finding would not fail it. The two added `hero-cta-missing` findings are correct for an H1-only source.
  - Why deferred: this is assertion style.
  - Promoted to a Fix by: a spurious hero finding on a real recording that this case lets through.
- **N3 Pre-rebase hashes in the report.** The grant lines in `implementation/report.md` cite pre-rebase heads (`784d0fda1f`, `fdeaf8e778`, `7c31947fb5`) without mapping each one to its rebased commit.
  - Why deferred: it is not material. The logs and the final proofs on `84d58622bc` stand on their own.
  - Promoted to a Fix by: a proof whose head cannot be traced to a commit on the branch.

## Operator actions

None.
