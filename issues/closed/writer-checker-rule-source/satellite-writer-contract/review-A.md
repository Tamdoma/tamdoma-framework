# review-A — satellite-writer-contract

- Base: `5450d748cfe3fbec73a768dee6b44ec45ea937fb` (AKROGON_BASE)
- Reviewed head: `017246b851`
- Verdict: **fix**

Script-side removals verified against the kept checks: `methodology_note_missing` leaves `RefusalReason`, `runReviewPageChecks` and `ITEM_KIND`; `RANK_ITEM_LINK_FORBIDDEN` leaves `assertPageLinks` and the kind maps so in-item links fall through to the shared per-link target checks; `RAW_URL_IN_TEXT` leaves `assertNoRawUrl` plus both list memberships while `linkify:false` and `DISPLAY_LINK_FORBIDDEN` stay. Assembly stamps `slug`, the finalizer keys unstamped drafts by file name, verify's saved-evidence `evidence_slug_mismatch` stays and is newly pinned. The paid run (2 sessions, USD 0.79, inside the grant bound) is recorded, and the staged re-render reproduced every recorded input hash with only `dist/water-heater-installers/index.html` changing; expectations were re-recorded and `akrogon verify` is green on the head.

## Fix

### F1 — the cross-site copy rule is still restated twice; the context carries it twice, violating criterion 7

- Realistic source: a real batch create dispatch. `buildContext` over a `write-satellite-batch` handoff with a `topn_list` unit emits the rule's sentence **twice**: once under `## Quick reference` (`kit/quickref.md`, line ~44) and again under `## Contracts` (`subroutines/shared/cross-site-copy-rule.md`, emitted via `kit.contracts`). Measured with the production builder: `bullet occurrences: 2`. `subroutines/phases/verify.md` also restates the rule bullet verbatim under `### 2. Judge`, so the verify judge sees the same second copy beside the emitted file.
- Consequence today: the leaf's whole point is one statement delivered, not pasted. Two verbatim copies in one context drift on the next rule edit — the exact defect this leaf removed — and criterion 7's "the context ... holds ... the cross-site copy rule once each" is unmet. Criterion 7's own clause "No document, quickref or remedy ... restates the cross-site copy rule" is violated literally by `kit/quickref.md` (verbatim bullet) and `subroutines/phases/verify.md`.
- Criterion/check hit: brief done-criterion 7; design "deletes restatements" + "single source ... really included wherever the quickref and `phases/verify.md` restated it". Note the plan named a "copy rule bullet once per create and repair context" test case that does not exist in `writer-contract-context.test.ts`; `cross-site-copy-rule.test.ts` was instead changed to *require* the quickref copy verbatim (`WRITER_RULE_BULLETS` length 1 + `quickref` contains the line), so the violation is pinned, not caught.

### F2 — `page-kind-topn_list.md` still forbids links in rank items, violating criterion 7

- Realistic source: the same real create dispatch above — `targeted/page-kind-topn_list.md` is injected for every `topn_list` unit and still instructs the writer "the link appears nowhere else, and **rank items carry no other link on any top-N page**" plus "Cite providers with inline profile links and dilutor links in intro or blurb prose" (the two things criterion 2 now allows inside an item).
- Consequence today: the instruction forbids output the check accepts — the text-vs-check mismatch this leaf exists to remove, kept alive for the recorded-provider-profile and assigned-dilutor link cases.
- Criterion/check hit: brief done-criterion 7 ("no document ... forbids a link in a rank item"); plan D2 explicitly assigned this doc the opposite wording; the retired-wording scan in `writer-contract-context.test.ts` uses two fixed sentence patterns plus code names, so this surviving phrasing is not pinned either.

### F3 — `implementation/report.md` lacks the criterion-9 exercised-rules statement

- Realistic source: the recorded artifacts on the leaf head — `pages/water-heater-installers.md` plus `briefs/` and `evidence/` — are committed, and the criterion requires the report to state, from them, which changed rules the fresh page exercised.
- Consequence today: criterion 9's verification content is absent. From the recorded body: client link inside rank item 1 — exercised; GBP profile-link credit — exercised (all five provider figures carry `google.com/maps` links); third-party source-host credit — not exercised (the outbound dilutors carry worded anchors, no plain-text host credit); figure-in-heading credit — not exercised (no heading prints a figure). Plain-text-address and slug-less-draft acceptance are script-level, not exercised by the body.
- Criterion/check hit: brief done-criterion 9 (report content named by the criterion); a material report gap.

## Nits

- **N1** — `repair-links.md` remedy for `hub_child_link_missing` still says "link each `children[]` entry's `url` once". As repair instruction it is harmless (the finding exists precisely when a child is missing), but the "once" phrasing echoes the retired exact-once wording. Promotion evidence: a repair writer interpreting it as a cap on a second link.
- **N2** — `writer-contract-context.test.ts` byte-equality cases run the base `context-build.ts` over the *live* subroutine files, so a shared doc edit cannot fail the comparison. It follows the existing `chrome-label-context.test.ts` pattern; promotion would need a case where a touched shared file should not reach an untouched route's bytes.

## Verification evidence

- `buildContext` probe over `write-satellite-batch` + `topn_list` handoff: citation-rule section ×1, copy-rule sentence ×2 (`/tmp/probe-ctx.ts` output above).
- `grep -rn "methodology_note_missing|METHODOLOGY_NOTE_MISSING|assertMethodologyNote|rank_item_link_forbidden|RANK_ITEM_LINK_FORBIDDEN|raw_url_in_text|RAW_URL_IN_TEXT|assertNoRawUrl" .claude/` outside tests/fixtures/recordings: empty — criterion 1's naming ban holds.
- `akrogon verify --sha HEAD` → `verify leaf d5c346d75c: green` (tree unchanged since; the three later commits are empty citation commits and an amended message).
- Check logs under `implementation/`: `check-u4-*` suite reruns green; `check-c9-paid-rerun` recorded the counted invocation.
- Grant audit: bound one recorder invocation / ≤4 sessions; the earlier failed run reached zero sessions (log `check-c9-paid-recorder-run-*`), the counted run used 2 / USD 0.79 — inside bounds, no unwarned overrun.
- AREA.md: none named by the diff.
