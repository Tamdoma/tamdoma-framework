# Map B: satellite-batch-state (#868, #872)

Paths are under `.claude/` unless they start with `issues/`. Written before reading any other seat's map.

## Answer in short

- #872 and #868 share a cause and not a mechanism. The cause: a later step rewrites a page body, and nothing binds to the body that is on disk now.
- #872 is one fact kept in two homes. "The page is whole" lives in the page's own evidence file and again as a writer-time byte hash in the outcome store. Every lawful rewrite breaks the second home.
- #868 is one fact kept nowhere. No record says which text a copy review read.
- Two leaves. No blocked-by. They touch the same files (`write-review-copy/subroutines/lanes/satellite.md`, `write-review-copy/scripts/check-review-edit.ts`), so landing order matters for merges only. Land #872 first: it is deterministic, needs no paid run, and #868 adds review rounds that hit the #872 defect more often.
- Do not merge them into one record. If "complete" also meant "reviewed", a repaired page would read pending until its re-review, and a prep rerun would send the writer over it. That is #872's damage again.

## Findings

- F1. The report's suspected cause is half of it. `hooks/posttool/skill-completion.ts` `supersedeReviewedPages` returns on `before.lane !== 'website'`. Lifting that guard changes nothing, because the satellite before record has no hashes: `write-review-copy/scripts/check-review-edit.ts` `recordLane` stores `satellite-body {sentinel_count, link_targets}` and `satellite-page {title}`. Only `websitePage` stores `sha256`. The store dir passed is `outputs.deliverable_dir`. The satellite store is `<network_root>/unit-outcomes.json` (`write-satellite-content/scripts/prepare-briefs.ts` `main`, `unitStatus(artifactRoot, unit)`).
- F2. The review marks its own pages pending inside its own run. `lanes/satellite.md` Process ends with `finalize-network.ts`. Its `main` runs `batchLaneMain(['sync', manifestPath])` over the whole manifest. `_shared/scripts/batch-lane.ts` `sync` calls `unitStatus`, which calls `readOutcomes` and `revisionsMatch` in `_shared/scripts/unit-outcomes.ts`. A satellite page unit's `artifact_revision` covers the page file and its evidence file (`evaluateUnits`, `declaredEvidence`). `write-satellite-content/scripts/assemble-page.ts` rewrites both.
- F3. Second cause, which the report could not inspect: repair completions never reach the content store. `batch-lane.ts` `repair` sets the repair handoff's `manifestRel` to the frozen `<gate id>.repairs.json` in the gate run dir (`_shared/scripts/gate-repairs.ts` `gateRunDir`). `evaluateAttempt` keys the store by `dirname(inputs.manifest_path)` and the request by that envelope, which has no `units`. So the record lands in another `unit-outcomes.json` under another request, with no page-evidence check. `hooks/tests/gate-repairs-adapter.test.ts` pins this on purpose ("the close store lives at the frozen copy's receipt dir"). The findings doc built in `verify-network.ts` `main` carries no `request_manifest_path`. Result: a repaired page reads pending whether or not a review touched it. This answers the question N2 would have asked.
- F4. Readers of the stale state. `prepare-briefs.ts` `main` calls `unfinishedUnits`, then `batch-lane create`, whose `createBatchItems` (`_shared/scripts/batch-size-fit.ts`) emits every unfinished unit as a create unit. A content-prep rerun therefore sends the writer over reviewed and repaired bodies. Also `forecast-content.ts`, `workflow/scripts/advance-phase.ts` `coverageMissingUnits` on a content-writing re-entry, and the `finalize-network.ts` sync. The content-verify close (`advance-phase.ts` `checkGateRule`) reads no unit outcome, so nothing surfaces it earlier.
- F5. The lane already has one home for "page is whole". `_shared/libraries/page-evidence.ts` `checkPageEvidence` compares the page body hash with the evidence file's `generation.body_sha256` and `anchor_judgments_body_sha256`. `evaluateUnits`, the `finalize-network.ts` preflight, `verify-network.ts` and `workspaces/seo/satellite-network/lib/body-binding.ts` all use it. The store's byte equality is a second home.
- F6. Every page rewriter goes through `assemble-page.ts`: the review (`lanes/satellite.md`), `paragraphs`, `links`, `review` and swap repairs (`write-satellite-content/subroutines/shared/repair-page-procedure.md`), and the operator commands `finalize-network.ts` prints for retained keep-set pages. Assembly always stamps `generation.source: 'session'`. It records no role.
- F7. The earlier reason against a review record is contradicted by #868. `issues/chart/satellite-gate-rework/forks/rework-route.md` Q3 rejected 3b as "self-written, proves what the binding proves, new schema". `body-binding.ts` `checkPage` recomputes the final body from `bodies/<slug>.body.md` and compares it with `generation.body_sha256`. Any assembly satisfies it, a repair worker's included. On the reporting network verify passed with 118 bodies rewritten after the review. The binding held and the review had not happened. "Self-written" and "new schema" are not refuted. They are constraints on the design (K3).
- F8. No record today says which text a review read. `unit-outcomes.ts` `supersedeReviewedArtifacts` marks only edited website pages whose pre-review hash matched. An unedited page keeps the writer's attempt. The review log's `## Edits` table lists edited pages only (`write-review-copy/SKILL.md` Output).
- F9. Verify already does for its own verdict what 6a asks of the review. `write-satellite-content/subroutines/phases/verify.md` Collect and Verdict: `copy-evidence.json` holds each page's `body_sha256`, `copy-verdict.json` binds `bound_evidence_sha256`, a recheck judges only changed pages, and a cycle stops at 2 repair rounds with `VERIFY_COPY_BOUND`.
- F10. A re-review of chosen pages has no input today. `write-review-copy/SKILL.md` frontmatter says `unit_ids` is "Route website only". `check-review-edit.ts` throws on `--units` for any other lane. The satellite lane scans every `*/04-content/bodies/*.body.md`.
- F11. One walk entry into content-verify is one copy cycle, and the first verdict of a cycle judges every page (`verify.md` Verdict). A loop that leaves and re-enters the phase pays a full judgment each time and resets the 2-round bound.
- F12. The same order exists in every lane. `hooks/tests/review-phase-placement.test.ts` pins review right after the writer and right before the verifier for website, landing, pitch and satellite. The website `content-writing-verify` has `repairs_with: write-batch` (`workspaces/website/blueprints/local-business-website.md`). The #868 class is open there too. This chart's scope is satellite.
- F13. Replays walk past content-review with no review session: `workflow/scripts/run-satellite-update-replay.ts` and `record-satellite-write-stage.ts` call `advanceOrdinary(..., 'content-review', 'content-verify')`. A hard "review is current" check will meet them.

## Forks

K1. How does a satellite page unit stay complete across lawful rewrites? (#872)
- O1 (pick). Derive it. For a satellite page unit, "current" means the page still passes `checkPageEvidence` and its `input_revision` still matches. Byte equality with the writer-time hash is dropped for this kind only. Review, repair and operator assembly then need no write to the store. Walks in flight heal with no migration code, because stored records stay and only the read changes. This is lock 1a (status from the content a unit owns). Could invite: the attempt history shows the writer's hash while disk differs, so a reader of `artifact_revision` as current truth is misled. `hooks/infrastructure/verification-gates.ts` `unitArtifactPaths` reads only its keys, so it is safe today. The earlier rejection "relaxing revisionsMatch (shared by four batch lanes)" in `issues/chart/review-copy-cost/forks/writer-outcomes.md` does not apply: this is a branch on the page-unit test `evaluateUnits` already uses, and the other lanes keep byte equality.
- O2. Notify. Store page and evidence hashes in the satellite before record, lift the lane guard, and make repair attempts record into the content request. Needs two writers now and one more per rewriter in F6. It contradicts the pinned repair store (F3). It adds work to a completion hook, against lock 4a (hooks keep hard safety and spend guards only). It also leaves the manifest wrong: `finalize-network.ts` syncs inside the review session, before the hook supersedes, so `status:` stays pending on disk until someone syncs again. It carries the website race too ("an edit by something else between record and completion is credited to the review", `workflow/orchestrator/parallel.md` Selected-page rewrite).
- O3. Route only. Document `rewrite --units` plus `sync --units` and remove the whole-manifest sync from the review path. Misses the goal sentence, and a prep rerun still overwrites.
- Evidence settles this one: F3, F5 and F6 plus lock 1a give O1.

K2. Is the website supersede removed too?
- O1 (pick). No. It is outside this chart's scope and it works. Note it as a possible later cleanup.
- O2. Yes, one rule for both lanes. Wider than the two reports.
- Evidence settles: scope.

K3. What is the review record and who writes it? (#868)
- O1 (pick). One network file beside the verify records, for example `00-network/copy-review.json`, holding each reviewed page's body hash and the review log path. A script writes it at the review's exit for the pages in scope, from disk. Unedited pages in scope are recorded too. One exported function answers "is this page's review current", and every reader imports it (lock 3a). This matches how `copy-verdict.json` works (F9). It is session-triggered, like the verify verdict the lane already trusts. Could invite: a session can run the script without reading. The same holds for the verify verdict.
- O2. A 'reviewed' attempt in the outcome store, written by the completion hook. Reuses the website shape, but covers edited pages only (F8), ties review to completeness, and grows the hook.
- O3. A role stamp from `assemble-page.ts` in the evidence file. Covers only pages the review edited, and any caller can claim the role.
- Not settled by evidence alone. It needs the door's read of "self-written" (F7).

K4. Which text does the verdict cover?
- O1 (pick). The assembled body hash, the same `body_sha256` verify and the binding use. A `review` repair that rewrites only `meta_description` does not make a review due.
- O2. The whole page file. Adds title (never edited) and meta description.
- O3. Also `chrome.json` and `home-display.json`. The satellite review does not read them today (`lanes/satellite.md` Input), and `chrome` and `display` repairs rewrite them.
- Evidence settles the body part. Whether meta description, chrome and display copy count as "copy that reaches the build" is a scope question (Q5).

K5. Where is "review due" consumed, and what does it start?
- O1 (pick). Inside the content-verify phase and inside the same copy cycle. When a run has no repair findings left, `verify-network.ts` compares each affected page's `body_sha256` with the review record. Pages with no match stop the gate from writing `repairs: []` and are named, the way `VERIFY_COPY_VERDICT_MISSING` opens the judgment step. The procedure then dispatches a review of only those pages and reruns the command. The recheck judges only changed pages and the 2-round bound still counts repairs.
- O2. Refuse at close and rewind to `content-review`. Today's workaround. Each loop pays a full cross-site judgment and resets the bound (F11).
- O3. A new blueprint phase after verify. A linear blueprint cannot loop, so this becomes 6b, which the operator did not pick. It also breaks the placement test (F12).
- Evidence settles against O2 and O3. O1 depends on Q4.

K6. Is there a second check at the build?
- O1 (pick). Yes, the same function, called next to `assertBodyBindings` (`body-binding.ts`), which `network-build` and the approve and reject gates already run. An operator edit plus assembly after verify, or an entry at `network-build`, passes no producer. Lock 4a allows a check exactly there.
- O2. Verify only. Leaves the trust boundary `rework-route.md` Q3 recorded as a cost.
- Evidence settles: the entry phases in `workspaces/seo/blueprints/satellite-network-v2.md` include `network-build`.

K7. What ends the loop?
- O1 (pick). The existing bound. A repair round charges it, a review round does not. Close needs every affected page's review current, on every path including `accept` and `repair_again`. The re-review gets each page's repair `direction` from `briefs/repairs/<slug>.json` as a constraint, so it does not restore the wording the repair just removed.
- O2. A separate cap on review rounds. A second counter for the same loop.
- Partly settled. #868 shows the risk is real: the manual re-review made new cross-site repeats on 3 pages.

K8. What about a network already past content-verify with no review record?
- O1. Missing record means due. The network re-enters at `content-review` once, which is a declared entry phase. Costs one full paid review per network in flight.
- O2. Missing record means not checked. Leaves a permanent bypass: delete the file.
- O3. The check applies only to walks that entered content-review after the change, read from the walk receipt.
- Not settled by evidence. Lock 8a (new walks only) points to O3 or O1. The cost is the operator's weight.

K9. Split.
- O1 (pick). Two leaves: `page-units-read-from-evidence` (#872, K1) and `review-binds-to-text` (#868, K3 to K8). No blocked-by. Suggested landing order #872 then #868.
- O2. One leaf. Mixes a deterministic read change with a lane procedure change that needs a recorded or paid proof.

## Practitioner questions

- Q1. Does a repaired, never-reviewed page read pending today? The code says yes (F3). N2 was declined, so the leaf's red-first test is the proof.
- Q2. After the fix, does "complete" mean written, or written and reviewed? This map says written and assembled. Review is a separate fact.
- Q3. What does one loop cost? One review dispatch (`claude-opus-5-5`, medium, per the `write-review-copy/SKILL.md` pin) over N pages with their briefs and evidence, plus one verify recheck. On the #868 network N was 118 of 249.
- Q4. Does phase enforcement admit a `write-review-copy` dispatch while the phase is `content-verify`? Not inspected. If it does not, K5 O1 needs a declared lane, as `repairs_with` gives the batch worker.
- Q5. Is copy outside the body in scope: meta description, chrome, home display?
- Q6. Do update cycles on live networks run a real content-review before their build? The replays skip it (F13). Production path not inspected.
- Q7. Does a swap repair, which rewrites one link anchor, make a full-page review due? Under 6a as written, yes.

## Pitfalls

- P1. Tying review to completeness. A repaired page reads pending, and `prepare-briefs.ts` re-dispatches the writer over it.
- P2. Fixing only the lane guard from the report. Nothing changes (F1), and repairs stay unrecorded (F3).
- P3. A rewind-based loop. Full judgment per entry and a bound that never fills (F11).
- P4. Review and repair undoing each other. The reviewer has no cross-site view and the repair worker has no review questions. Without the repair direction in the re-review, the loop runs to the bound every time.
- P5. An operator `accept` binds pages by judged entry (`verify.md` Decisions). A review edit to a heading or opening paragraph voids it and returns the finding to the operator.
- P6. Replays and fixtures that advance past content-review (F13) fail a hard check unless they plant a synthetic record. N1 allows synthetic fixtures only.
- P7. Pinned tests. `workspaces/seo/satellite-network/test/rework-content-review.test.ts` pins the satellite before-record shape. `hooks/tests/review-phase-placement.test.ts` pins phase order. `hooks/tests/reviewed-pages-stay-complete.test.ts` covers the website supersede and stays. `hooks/tests/gate-repairs-adapter.test.ts` pins the repair store. Under lock 5a each leaf keeps one proof per done-criterion and deletes what it makes redundant.
- P8. A late re-review after photo placement leaves `_content_hashes` stale (`workspaces/seo/satellite-network/runbook.md` Rework table). A re-review inside content-verify runs before the photo gate, so K5 O1 avoids it. A rework entry at `content-review` still has it, as today.
- P9. Crediting. A record written from disk at review exit credits any edit made during the review window. Content-review is a single dispatch in its phase, so the window has one writer. If the review is ever batched, this reopens.
- P10. The website lane has the same hole (F12). Fixing satellite alone leaves two review designs. File it as a seed. Do not widen this chart.

## Not inspected

- Phase enforcement for a second skill inside a gate phase (Q4).
- `advance-phase.ts` `triageRefusals` body.
- The update-cycle production path through content-review (Q6).
- Any consumer network files. N1 and N2 were declined. #872 is read from its report and from code.
- Whether the evidence schema used by `assemble-page.ts` allows extra keys. Only K3 O3 needs it.
