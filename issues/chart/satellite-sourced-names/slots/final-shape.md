# Proposed final shape: satellite-sourced-names (A's picks under full autopilot, F1-F4)

Corrections relative to map-merged.md are marked [corr].

## F1 publisher source (#921): O1 (B,C)
- `publisher` required (nonblank) on citation entries in `arch-discover-providers/schemas/pool-observations.schema.json`; `citations.schema.json` stays optional so frozen files on recorded networks still load.
- `search-pools-citations.md` citations line: drop "optional"; the publisher is the organization's name as the source page prints it, never a host.
- `topic-facts.ts` buildTopicFactsFile: delete the hostname tail; a fact whose source has neither citation nor capture publisher halts `TOPIC_FACTS_INVALID` naming page, URL and the remedy (`--capture --url <url> --publisher <name>`). `--publisher` stays for targeted-search captures. finalize/topic-facts.md states the halt.
- `topic-facts.test.ts` hostname assertion becomes the halt assertion (fail-first). [corr] Fixture `fixture-network/00-network/citations.json` holds 0 of 260 publishers (B8); the plan picks the smaller repair: drop the overwrite in `topic-facts.test.ts` or regenerate the fixture, and names the bound tests whose `citations_sha256` moves.
- `readCitationPublishers` deleted if `FitInput.citations` already carries publisher (open for the plan).
- Rejected: judged-fact home (dilutor publishers read `citation.publisher`), title parsing, hostname-shape check.

## F2 excerpt names (#922): O1 (C)
- One helper beside `runEntries` in `content-weaver-contract.ts`: strip `®™℠`, split on `, ; ( ) [ ]`, take multi-word runs plus single capitalized tokens, skipping plain Title-case sentence-initial words (marked or internal-cap tokens kept).
- `buildPageProperNounAllowlist` takes the page's facts (publisher plus excerpt) in place of `extra`; `page-brief.ts`, `assemble-page.ts`, `verify-network.ts` pass facts.
- `runEntries` unchanged for provider claims and dilutor titles; no scan-side mark strip (B6 withdrew it); title entities unchanged (C conceded scope); `kit/quickref.md` untouched (B9, C).
- [corr] Stated limits, carried as test cases with their expected results (B2, B4): "Juvederm Institute" (an excerpt token plus one invented word) passes, so the leaf claims no guard against it; a plain brand that opens an excerpt sentence ("Juvederm is a filler ...") is skipped, so "Both Juvederm" still flags on that page. Reason for the skip: it keeps `client-voice-spine.test.ts` recorded briefs and the `page-brief-baseline` byte fixture unchanged, so no paid writer re-record (C rebuttal 2).

## F3 comparison facts (#925): O1 (B,C)
- `'comparison'` joins `TOPIC_PAGE_KINDS`; finalize/topic-facts.md Purpose and the `topic-facts.ts` comment list follow.
- [corr] `topic-facts.schema.json` `page_kind` enum is a second copy of the kind list; it becomes a plain string and the constant stays the one list (`buildTopicFactsFile` already rejects any page outside the drawn topic pages) (B7).
- [corr] `page-kind-comparison.md`: `topic_facts[]` added to Inputs to splice plus one duty: use the facts to compare the subject's named options in prose; the provider table stays as it is and facts are not required in it; the fact rule is not restated (`topic-fact-docs.test.ts`). No recording replays this file: its only match in fixtures is a directory listing inside `client-voice-spine/review/satellite/01-review/transcript-child.jsonl` (checked by A).
- Rejected: provider-only subjects, both.

## F4 split: O1 (B,C)
- Leaf research-sourced-facts (#921, #925): F1 + F3, one pilot-trials snapshot re-record under the standing 3b answer (`bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --record-snapshot`; earlier runs: 56a671b696, ~6-8 min, ~$2.9 per session, topic-facts-research report).
- Leaf excerpt-allowlist-names (#922): F2, writer scripts, no paid call.
- No blocked-by. One epic `satellite-sourced-names` with two issues, each one leaf, each leaf sourcing only its own reports.
