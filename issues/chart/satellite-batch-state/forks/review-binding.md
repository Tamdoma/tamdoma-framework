# Review bound to the text it read (#868)

## Question

Q1. Where does the per-page fact "copy review read this exact text" live, and who writes it, given that it must survive a repair that keeps the page `complete` and an update cycle that shrinks the content manifest?

Q2. What text does that fact cover: the assembled body (`body_sha256`) only, or also meta description and other copy that reaches the build?

Q3. How does a scoped satellite review pick its pages: explicit `unit_ids`, or the due set computed from the record?

Q4. Which walks does the rule apply to under lock 8a (new walks only, no migration code)?

### Carries

- Signposts (forks/signposts.md): 2a carried, 3a, 4a, 6a (a review verdict holds only for the exact text it read; a later rewrite makes only that page's review due again), 7a.
- Earlier rejection to re-decide under 3a: `issues/chart/satellite-gate-rework/forks/rework-route.md` Q3 rejected "3b copy-review receipt (self-written, proves what the binding proves, new schema)"; B's standing dissent "binding does not prove review happened".
- Related: forks/page-status.md, forks/review-loop.md.
- N1 declined: synthetic fixtures only.

## Findings

Map facts M5-M7 in slots/map-merged.md. Blind notes slots/review-binding-B.md, slots/review-binding-C.md; merged slots/review-binding-merged.md; rebuttals slots/review-binding-rebuttal-B.md (D1 hook branch exists and hashes at pass time, D2 per-site breaks the marker, D3 reader placement, D4 prefer-repair-brief is stale, D5 body only, D6 fail-closed blocks approve and reject), slots/review-binding-rebuttal-C.md (1 seal runs before effort checks, 2 marker fail-open on new walks, 3 `_shared` placement, 4 schema and relative path for the recorded brief); final shape slots/review-binding-final-shape.md; checks slots/review-binding-final-check-B.md (P1 harnesses, P2 absent file, P3 phase condition, P4 recorded path content), slots/review-binding-final-check-C.md (absent file).

Research: better-than-training · repo code 2026-11-24 (`skill-completion.ts` `supersedeReviewedPages`, `advance-phase.ts` `pendingRefusals`, `check-review-edit.ts`, `body-binding.ts`, `verify-network.ts`, `assemble-page.ts`, `prepare-briefs.ts`, `lanes/satellite.md`, `runbook.md` Rework) · practitioner: GitHub branch protection (dismiss approvals on new commits) and Gerrit `copyCondition` (B) bind a review to the revision it read and store it outside the content · made a separate hash-bound record the recommendation.

## Taken

A's pick under full autopilot, 2026-11-24, not operator words: 1a 2a 3a 4a. Signposts 6a (a verdict holds only for the exact text it read), 2a (one home, one contract, hooks keep hard safety only, new walks only), 3a (earlier rejection re-decided).

- R1 Home: `<network_root>/00-network/copy-review.json`, entries keyed `<site>/<slug>` holding the assembled body hash the review read, the review handoff id and the review log path; a newer entry replaces an older one.
- R2 Writer: a seal command the review session runs as the last step of the satellite lane's Exit, after `check-review-edit.ts check`. It hashes from disk with `pageBodySha256` and refuses unless `check` passes, the review log reads `DONE` with complete coverage, and every page in scope passes `checkPageEvidence`. It writes entries for the pages in scope only, edited or not. No hook writes. It relies on the scope being fixed by the dispatcher before the first attempt (R6). Open requirement on forks/review-loop.md: a blocked re-review must stop the `content-verify` close, either because `content-verify` admits `write-review-copy` or because the verify gate refuses while a review dispatch opened in this phase entry is blocked (today `pendingRefusals` skips failures recorded under another phase). A walk that abandons a blocked review keeps that review's entries; accepted.
- R3 Creation: `prepare-briefs.ts` (content-prep) creates an empty record when none exists; it is the only creator. With no record the seal writes nothing, prints the reader's "no record" line and exits clean, so pre-change networks keep their `content-review` rework route (lock 8a). `run-satellite-update-replay.ts` (both legs) and `run-satellite-cadence-capture.ts` (update leg) run prep and then advance past `content-review` without a session; each runs the seal for the review it skips, as part of the leaf that adds R3.
- R4 Reader: one exported function beside `workspaces/seo/satellite-network/lib/body-binding.ts`, taking the same arguments as `staleBodyBindings` and walking each site's current `weave-manifest.json` pages; it returns either "no record" (file absent, one printed line, nothing checked) or the pages whose current body hash has no matching entry. Verify and build import it. Verify's `VERIFY_COPY_REVIEW_DUE` halt prints the due list, and there is no separate printer (corrected 2026-11-24 by forks/review-loop.md L7: approve and reject are already covered by the build-input refusal; corrected again after slots/leaf-review-C.md copy-review 3).
- R5 Covered text: the assembled body hash only (`pageBodySha256`, the `generation.body_sha256` definition). Meta descriptions, chrome and home-display copy are not covered.
- R6 Scope: explicit `unit_ids` in the review handoff, from the reader's due list; no `unit_ids` means the whole lane. `check-review-edit.ts record` accepts satellite `--units` resolved against `<site>/04-content` files and `weave-manifest.json`, never `_content-manifest.yaml`; it stores the scope and a hash for every body. `check` reports a changed body outside the scope. A handoff `unit_id` missing from the before record blocks.
- R7 Swap-repaired pages: `assemble-page.ts` records the brief it assembled with, as a path relative to the site's `04-content`, in the evidence; every schema the field reaches (`page-evidence.schema.json`, and `weave-manifest.schema.json` when it sits in `generation`) accepts it. One exported function returns the file now at the recorded path, else the page brief. The review lane, the assemble commands `finalize-network.ts` prints and `body-binding.ts` `pageUpdate` use it. Known refusals: a repair brief overwritten by a later verify run before its repair applied makes assembly report `dilutor_swap_pending`; a page swap-repaired before the change keeps the page brief and fails review assembly until reassembled.
- R8 Proofs (deterministic, no session or paid run): the seal writes entries for an edited and an unedited page in scope, refuses on a failing `check`, a non-`DONE` log and a failing evidence check, and writes nothing and exits clean with no record; the reader returns exactly a reassembled page, not a meta-only change, and "no record" without the file; scoped `record`/`check` reports an outside edit; swap reassembly prints `ASSEMBLY_OK` through the recorded brief, red first with the page brief; prep creates the empty record once and leaves an existing one unchanged; the update replay and cadence capture update leg still pass with the record present.

Correction 2026-11-24 (A, leaf-draft review, slots/leaf-review-B.md R2, slots/leaf-review-C.md copy-review 2): the seal's inputs are plain files (before record, review log, handoff). A handoff with no `unit_ids` seals the whole lane. A caller without a session runs `record`, `check`, writes the log, then seals. `lanes/satellite.md` Process and Exit pass `--units` when the handoff sets `unit_ids`. A whole-lane `record` keeps its current inputs, and `--units` resolution reads `weave-manifest.json` only when given.

Rejected: 1b per-site files written by the completion hook (grows the existing website branch against 2a; hashes at pass time, after a possible later repair edit; per-site files break the network marker); 2b body plus meta description (adds a review duty neither report asks for; a second hash definition); 3b auto-due scope (a blocked first attempt seals its pages and the retry finds nothing due); 4b missing file means all due (blocks approve and reject on built networks until a full paid review, against 8a).

Earlier rejection re-decided (signpost 3a): satellite-gate-rework Q3 rejected "3b copy-review receipt (self-written, proves what the binding proves, new schema)". #868 refutes "proves what the binding proves": `body-binding.ts` passes any assembly and 118 repaired bodies passed it unreviewed. "Self-written" is answered by hashes the seal takes from disk. "New schema" stands as cost.

Standing dissent: C holds the completion-hook writer (a downgraded or context-dropped review seals before `skill-completion.ts` checks effort; the seal can be run by hand), body plus meta description, and the reader in `_shared/libraries/` (skills and hooks run in copies without `.claude/workspaces/`).

## Charting proofs

- CP2 (free, local): `bun test ./.claude/hooks/tests/review-copy-edit.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`. framework 5351fc6f3f, bun 1.4.5, 2026-11-24, door seat A t1xr, no credential, temp dirs only, no cleanup needed. Result: 270 pass, 0 fail. Limits: current code. Satellite `--units` refuses today and the satellite before record stores no hash (B, C notes), so no seal or reader exists to observe.
- CP1 (page-status.md) covers `assemble-page.ts` and `body-binding.ts`, which R7 extends.
