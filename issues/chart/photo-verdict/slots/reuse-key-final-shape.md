# Proposed final shape, fork reuse-key (A's picks 1a 2a 3a, 2026-11-12)

Corrections against slots/reuse-key-merged.md are marked [NEW].

Evidence added after the rebuttals (A, read-only gh api, 2026-11-12): at all 10 flips the whole page source file `site-N/04-content/pages/<slug>.md` (blob sha) and the sitemap row's `url_path` and `page_kind` were equal between pass and fail. Between f4098085f and 9d9a19d51 the only `07-build` change on sites 11, 14 and 15 was the site stylesheet (`dist/assets/site.<hash>.css`, renamed or added); every built page links it by hashed name (`site-package-render.ts`, `<link rel="stylesheet" href=…>`), so a full page HTML key changes on those sites. The consumer commits only `07-build/dist/assets`, so HTML bytes were not compared directly.

## Q1 key (1a)

`input_key` on each `photos[]` verdict = sha256 over: `asset_href`; sitemap `url_path` and `page_kind`; the photos.json entry's `placement` and `target`; [NEW] sha256 of the whole page source file `04-content/pages/<slug>.md` (frontmatter + body; replaces `_content_hashes[page]`, adds title, meta and kind); [NEW] sha256 of `PHOTO_RELEVANCE_RULE_TEXT` (`rule_version` stays recorded and checked as today). Computed by one function, stamped by the records writer, never by the reviewer. Same-site prior review only; matched by key, rebound to the current `entry_index`. Legacy verdicts without `input_key` are parsed, never carried, judged once and stamped. Chrome and template text are outside the key (accepted, named).

## Q2 enforcement (2a)

1. Prep (`prepareRenderedReview`): on a fresh request, for every unit, write `<site>/08-review/photo-carry.json` with the matching prior verdicts (rebound) and the entry indexes to judge; an empty carried list when nothing matches or no prior review exists. Resume keeps the original file.
2. Reviewer text: `test-rendered-satellite-batch/SKILL.md` Turn 1 and `batch.reads` include the per-site carry file; `rendered-satellite-review.md` Step 3 says judge only entries to judge, keep P1 for every page, [NEW] write no `photo` finding for a verdict fail (a `photo` finding from the reviewer means only a photo visibly broken on the rendered page, per the P1 rule); the "old verdict is never reused" sentence and the input description change. `rendered-review-verify.md` step 4 text gains the key and carry equality (no paid call for it).
3. Writer (`writeSiteReview`, same command): reads the carry file, puts carried verdicts in place of any reviewer verdict for those entries, stamps `input_key` on every verdict, [NEW] derives one `photo` finding per fail verdict (failure from the verdict's `shows` against the rule) and the site `result` from P1 plus the final verdicts. Missing carry file: Open for the plan, as a stated state, never a silent skip.
4. Verify (`requirePhotoVerdicts`): every `input_key` equals the recomputed key; every carried verdict equals the carry file on `result` and `shows`; a carry entry naming a gone entry refuses `PHOTO_VERDICTS_INVALID`. [NEW] The "fail verdict must ride a photo finding" check is now true by construction; removed with its reason under signpost 3a, unless the plan finds another producer it guards.
- [NEW] Cut path: if N1 (paid run) is declined, step 2's text change is cut; the reviewer keeps judging every photo, the writer ignores its answer for carried entries, and stability still holds because relevance findings are derived. The paid run (one review unit, one site, one carried and one new photo) proves only the text change.

## Q3 halt (3a)

When `PHOTO_REPAIR_REQUIRED` fires (precedence unchanged), its message lists every `photo` finding of every failed site in the round, one line each: site, `photos.json` path, `entry_index`, `asset_href`, failure. Same code, same condition; not a change to what blocks.

## Off route (recorded only)

The rule's "provenance context" phrase with no record (D asked, did not recommend a change); the home-page clause read two ways in 7 of 10 flips; `PAGE_CONTENT_REPAIR_REQUIRED` naming only the first page (C).

## Attribution fixes from rebuttals

B: provenance claim bounded to "no field or path in the declared review inputs or schemas"; B did not pick "re-placed photo" as a re-judge path (identical re-placement keeps the key). C: K2 rejection grounds were chrome or unrelated edits and `build_record_hash`, not renderer or sibling-photo changes. D: asked, did not recommend, dropping "provenance context"; withdrew "rebuild snapshot on resume".
