# review-A: seed-fits-emdash check.review

Initial review, slot A, blind. Base `b7b3010176bd41f20016f0a6b0ce903de40842c4`, reviewed head `b3ad4d5ca7b70a31caec33f7562eb78a6f5237c6`. Diff: 6 commits, 18 files, 427 insertions / 97 deletions.

## Verdict: ready

No Fixes, no Nits worth repair. Details below.

## Verification evidence checked

- `akrogon verify` receipt on the reviewed head: green (setup 0, cheap 0) — `implementation/check-setup-1795896112216-2129065.log`, `implementation/check-cheap-1795896134650-2129065.log`.
- Criterion proofs as recorded in `implementation/report.md`; I re-read the kept logs rather than trusting the summary: crit1 (4/4 cases green), crit2 label case green, crit3 fill-local criterion case green inside a file carrying one unrelated base red, crit4 English arm green + Croatian artifact inspection green, crit5 client-acceptance 3/3 green on the unpatched emitted seed.
- Independent review-time runs I added for uncovered consumers of the changed surfaces (not criterion proofs, run for specific concern): `served-rest-routes.test.ts`, `content-update-lock.test.ts`, `content-fix-flow.test.ts`, `json-ld-route-map.test.ts` — all four fully green on the reviewed head (`check review-served-routes`, `check review-content-lock`, `check review-content-fix-flow`, `check review-jsonld` in the implementation folder). This closes the regression question for every consumer of `route-collections.json`, the shared content fixture and the seedPatch-retained helper.

## Diff reviewed against plan, design and brief

- D1-D11 all land as written. The fallback deletion in route-families is total: the `?? schemaSlug` path is gone, `schemaSlugOf` survives only for param/dir slugging where null is correct. Findings are per-bucket, validity outranks length, clash detection compares final names after selection including unshortened counterparts (the refusal lands on the shortened bucket, which is sufficient because either way conversion refuses).
- D6 is exactly one expression; reach into add-offer verified by the live-hub read-back test (`supports` stored on the hub, green).
- D7: all four `buildPageEntry` call sites pass the storage collection; offers pass `plan.collection.slug` which equals storage there. fill-local keys `seoByEntry` by live collection slug (fill-local.ts:281/424), matching the new keys by construction — confirmed end-to-end by the green criterion-3 case.
- D8: labels unique by construction (parents unique within a family); no duplicate-label check added, per decision 2a. Verified against the dissent note: 2a is the locked decision, so the missing check is not a defect.
- D9: both catalogs carry both keys; the odd-looking original ternary `kindRaw === undefined ? "standardna" : "standardna"` collapsed to `labelFor(labels, "kind-standard")` — observably identical and simpler, matching the operator instruction in force.
- Test-patch deletions: `patchSeedSupports` removed from client-acceptance (the emitted-seed assertions in `beforeAll` replace it with proof), `seedPatch` usage removed from content-update's rewritten compare test; the helper parameter correctly retained for `json-ld-route-map.test.ts` (green). Design's "rewritten seo-only tests, never deleted" holds: assertions moved to the draft path, none dropped.
- The two A test-correction commits are legitimate uses of the correction exception: `["seo"]` in `unit/block-mapping.test.ts` contradicted brief criterion 5 and the leaf's own planned assertions; `["Standardna","Odredišna"]` in acceptance-labels' English case contradicted criterion 4. Both carry correct Test-Change trailers citing the contradicted brief lines. Neither correction is needed for the criteria's green proof (both suites carry unrelated base red, see below), so no unproven claim rests on them.

## Proof-command corrections

Both corrections recorded in plan.md Implementation notes satisfy the plan.synthesis proof-command rule's equivalence guard: the corrected commands run the criterion's own cases unchanged (same tests, same cases); what drops out of the whole-file command is only the happy-path case, which is red on the merge-base itself for #944 and therefore can never evidence anything on any head. The Croatian-arm artifact inspection supplements rather than replaces. Accept.

## Test-rule compliance

- Planned tests were committed at plan time before product code and demonstrated red on main (the plan-time red evidence is in the plan-pass record; I spot-confirmed the red shapes match main's behavior: seo-only supports, Croatian words hard-coded, family-label copying, no findings).
- Proof freshness: every proof ran after the last change to the files it exercises. The two corrected expectations post-date their test files' last green runs in one case each, but neither corrected test is load-bearing for any criterion (both carry unrelated base red and cannot pass regardless); the criteria rest on the leaf's own planned tests, all green after all changes.
- No test mocks the unit under test; new tests sit at the real boundary (scan in-process for naming logic, live local EmDash for seo/draft roundtrips). Tests guarding real regressions kept.
- Test-Change trailers present on every commit touching test files (b7181d6351 planning commit, 338191c42d, b3ad4d5ca7).

## Red checks judgment

The red cases inside criterion-5 suites (`fill-local fills through a real local server`, `media alt round trips`, add-offer media/receipt cases, add-offer-publish rendered/preview/publish cases) are not caused by the leaf's diff: the report's base runs at merge-base `b7b3010176` fail the same test titles name-for-name (I re-read several base/head log pairs; commands end by their own runner verdicts, no kills or crashes). Cause traced to the seeded gallery block carrying only `{_key, _type}` — the `photos`/`images` shape mismatch filed as #944, with #943/#945 sibling catalog drift. The criterion-5 substance (supports work unpatched; drafts, history, live-write semantics correct) is demonstrated green by client-acceptance 3/3, the rewritten compare test, and the add-offer supports assertions. Suite-level noise is pre-existing and filed; it does not block this leaf. I judge the causal fit clean and agree with the filings.

## Docs

Opened the surfaces describing the changed behavior: `subroutines/convert.md` (describes grouping, not naming — no contradiction), SKILL.md, kit `contracts.md`/`quickref.md` (no mentions of the changed surfaces). The build-seed.ts header failure-code list accurately excludes the new codes since they are convert-fit findings. No documented behavior changed; no doc edit owed. No AREA.md in the diff; none references the changed internals.

## Lessons

The report claims no lesson application and files no lesson; nothing in the diff removes or adds a LESSONS.md line. The implement-time note about keyword-grep blindness for literal assertions is process commentary, not a mechanism requiring a lesson line; I agree it does not meet the bar.

## AREA.md path check

No AREA.md files in the reviewed diff — the per-file listing check does not apply.

## Report gap check

One omission: the acceptance-labels English corrected expectation never ran green after correction (it can't — line-70 `Body`/`Content` base drift fails first, verified identical on merge-base, commented onto #945). This is not material to correctness or verification since no criterion proof cites that test, so it is not a blocking report gap. Noted here for the record.

## Findings

None. No Fix, no Nit rising to repair.

## Operator actions

None.
