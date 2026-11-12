# Proposed final shape 2, fork reuse-key (A's picks 1a 2a 3a, corrected after final check 1)

Changes against slots/reuse-key-final-shape.md are marked [FIX], each naming the check line that forced it. Unmarked lines stand as in shape 1.

## Q1 key (1a)

`input_key` on each `photos[]` verdict = sha256 over: `asset_href`; sitemap `url_path` and `page_kind`; the photos.json entry's `placement` and `target`; sha256 of the page source file [FIX C-F3a, D-X4: found the way the renderer finds it, by scanning `04-content/pages/*.md` and matching frontmatter `slug`, never by file name]; [FIX C-F3b] for the home route, also sha256 of `04-content/home-display.json` when the site carries one; sha256 of `PHOTO_RELEVANCE_RULE_TEXT`; [FIX B-F14] `rule_version`. One function computes it; the writer stamps it on judged verdicts only. Chrome, template text and the package stylesheet stay outside the key (accepted, named). [FIX D-X5, cost named] A frontmatter-only edit, such as `meta_description`, re-judges that page's photos although `PHOTO_PLACEMENT_STALE` stays silent.

## Q2 enforcement (2a)

1. Prep: on a fresh request, for every unit, write `<site>/08-review/photo-carry.json`: each carried prior verdict with its stored `input_key` (rebound to the current `entry_index`), [FIX] for a carried fail the prior review's `photo` findings on that entry (rebound), and the entry indexes to judge. Empty carried list when nothing matches, no prior review exists, or [FIX D-X3] the prior review does not parse (stated in the prep log, not a halt). Resume keeps the original file.
2. Reviewer text (model-facing; proven by the one paid run under N1): Turn 1 and `batch.reads` include the carry file; Step 3 says write no verdict for a carried entry, judge the rest, keep P1 for every page, and still write a `photo` finding for a photo visibly broken on the page. [FIX C-F2] The reviewer keeps writing today's `photo` finding for its own fail verdicts, with the failed clause in `failure`; nothing is derived from `shows`. `rendered-review-verify.md` step 4 text gains the key and carry equality.
3. Writer (`writeSiteReview`, same command): [FIX B-F15, C-F1, D-X1] for each carried entry, drop the reviewer's verdict and, only when that dropped verdict was `fail`, the reviewer's `photo` findings on that entry (a `photo` finding beside a reviewer pass or no reviewer verdict means "broken on the page" and stays); then add the carried verdict and, for a carried fail, its carried findings. Judged entries keep the reviewer's verdicts and findings unchanged, so no photo is listed twice. Stamp `input_key` on judged verdicts; [FIX B-F16] carried verdicts keep their stored key, never re-stamped. Set `result` to `fail` when any P1 entry or any final verdict fails, else `pass`. Residual stated state: a carried pass whose photo the reviewer judged both irrelevant and broken loses the broken finding; its P1 entry still fails the review, and merge halts `REVIEW_FINDINGS_MISSING` (loud, rare).
   [FIX C-F4, D-X6, B-F17] The carry file is required whenever `photos.json` has entries; a missing file refuses with its path. Every caller supplies one: prep for the blueprint path, `.claude/workflow/scripts/lib/rendered-review-case.ts` `seedRenderedReviewCase` (used by `run-unit-outcome-proof.ts`) writes an empty one, and test fixtures that call `writeSiteReview` with photos write one. Tests asserting round-trip equality with photos change with the leaf.
4. Verify (`requirePhotoVerdicts`): every `input_key` equals the recomputed current key, [FIX B-F16] so a carried verdict whose inputs changed after prep refuses `PHOTO_VERDICTS_INVALID` instead of passing under a new key; every carried verdict equals the carry file on `result`, `shows` and `input_key`; a carry entry naming a gone entry refuses. [FIX D-X2] The "fail verdict must ride a photo finding" check stays.
- Cut path, if N1 is declined: step 2 is cut and the reviewer judges every photo under today's text; step 3's drop rule still keeps every carried verdict and removes the reviewer's relevance finding for a carried entry it re-judged as fail, so #616's flips stop; the cost is reviewer tokens on carried photos and the same residual state as step 3.

## Q3 halt (3a)

When `PHOTO_REPAIR_REQUIRED` fires (precedence unchanged), its message lists every `photo` finding of every failed site in the round, one line each: site, `photos_path`, `entry_index`, `asset_href` [FIX C-F5: joined from the final verdict with the same `entry_index`; a finding with no matching verdict prints `asset_href=none`, never an empty value], failure. Same code, same condition; not a change to what blocks.

## Off route (recorded only)

Unchanged from shape 1.
