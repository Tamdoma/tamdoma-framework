# Leaf review B: review-copy-cost

Slot B, 2026-11-19. Defects only.

## D1. undeclared-agent-refusal: the open-dispatch lookup refuses the orchestrator (class 1, 3)

Batch skills run as `context: fork`, `background: true` (parallel.md:82), so a session can hold several open dispatches while its main thread is free. "Resolve the session's open skill dispatch" then matches a main-thread `Agent` call, such as an Explore lookup during a batch round, and refuses it against a batch worker's tool list. Criterion 2 only covers "no running skill dispatch".

Fix: decide the lookup at charting, it is not "Open for the plan". The pretool event carries the caller's agent id (pretool-skill.ts:274, 292).
- No caller agent id: main thread, allow.
- Caller id bound to a dispatch: use that dispatch.
- Caller id unbound: the session's open dispatches with no `agent_id` (hook-state-core.ts:464-471). Exactly one, use it. More than one, stop.

Add a criterion: a main-thread `Agent` launch while a background batch dispatch is open is allowed.

## D2. repeats-move-to-verify criterion 1 needs surfaces it does not own (class 1)

Criterion 1 requires the verify/website case to hold "one true cross-page repeat and one repeated true credential line". The committed website pages have neither by design, so the capture must plant them. Owned surfaces list recordings, `website-rewrite.test.ts` and "any capture-script step the rewrite chain needs". `capture-verify.ts` and its input pages are not listed, and the grant says `fixtures: []`.

Fix: add `capture-verify.ts` (a planting step, as `capture-review.ts` does with `REVIEW_PLANTS`) to owned surfaces.

## D3. repeats-move-to-verify: the serial-order reason is wrong (class 1)

What says verify/website "must be newer than review/website, since the spine compares their recording times (client-voice-spine.test.ts:2030-2040)". That test compares each downstream recording with website/happy only (`at >= happy`, :2035-2043). Nothing there orders review against verify. The preflight rule refuses serial live sessions without the shared resource that forces them. Fix: drop the sentence, or name the real resource if capture-verify reads review output.

## D4. My own earlier fact was wrong (class 2)

I reported the website `repeated_passage` plant as cross-page (map-B P1, carried into the merge and forks). It is within-page: the plant adds the parking line to `contact.md` (review-plants.ts:115-121), which already holds it once (`review/website/original/core-pages/contact.md`, 1 match), and `expectHolds` counts inside that one file (review-plants.ts:344-348). So "the existing review plants pass" in criterion 2 holds with no plant change. Remove any "plant becomes within-page" line from the forks and designs.

## D5. recorded-pin-tests criterion 3 contradicts its own Kept list (class 1)

"No test or verification script holds its own copy of the oracle's pins" reads as covering `website-rewrite.test.ts:33`, `landing-writer-voice.test.ts:35` and `PIN_TESTS` (capture-review.ts:114-118), which the design keeps. Fix: "no test compares a live pin with a hand-copied pin, slot list or unpinned list".

## Second checks

- (a) Holds on main. The review has Bash (write-review-copy/SKILL.md:9), the manifest sits beside the pages (lanes/website.md:11, :17), and the rewrite step already dispatches the review with `unit_ids` (parallel.md:107-109), so no parallel.md step changes. r5 needs the reason to name an untouched holder (website-rewrite.test.ts:438-459). The CLI's kept page supplies it.
- (b) Half holds. Stopping when no state identifies the skill is right. The open-dispatch resolution is wrong as written, per D1.

No blocked-by defect found. The frozen operator list has no reverse check (contracts-verify.ts:670-674), so review-pin-test's exclusion of :496 is buildable.
