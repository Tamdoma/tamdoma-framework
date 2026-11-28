# Fork notes B: review-binding, Q1 to Q4

Paths are under `.claude/` unless they start with `issues/`. Blind notes. Read: INTAKE, the fork's Question and Carries, the locks, `forks/page-status.md` Taken, `forks/review-loop.md` Question, my own earlier returns, and code. Facts marked (agent) came from my lookup agent and I did not re-read them.

## Q1. Where the fact lives and who writes it

### Pick

One network file, `<network_root>/00-network/copy-review.json`, beside `copy-evidence.json` and `copy-verdict.json`. One entry per page, keyed `<site_id>/<slug>`: the assembled body hash the review read, the review handoff id and the review log path. The newest entry for a page replaces the older one.

Writer: a seal script that the review session runs as the last line of the satellite lane's Exit, after `check`. It is the only writer. It computes every hash from disk through `pageBodySha256` (`skills/write-satellite-content/scripts/content-weaver-contract.ts`), the function assembly and verify already use.

The seal refuses unless all three hold:

- `check-review-edit.ts check` passes (the seal calls the same function).
- The review log exists with `result: DONE` and `coverage: complete`.
- Every page in scope passes `checkPageEvidence`.

Reader: one exported function in `workspaces/seo/satellite-network/lib/`, beside `body-binding.ts`. It takes the same arguments as `staleBodyBindings` (network id, site ids), walks the same page set (each site's `weave-manifest.json` pages), and returns the pages whose current body hash has no matching entry. Every consumer imports it: the verify gate, the build, approve and reject, and the script that lists pages for a scoped review.

The four required points:

- Honest enough against "self-written". The session cannot type a hash. It can only run the seal, and the seal records what is on disk at exit. This is the same trust the lane already gives `copy-verdict.json` and every skill log. #868 was not a lying review. It was a review that never ran on that text, and a hash binding detects exactly that. No hook writes anything, so lock 2a holds.
- A failed or halted review writes nothing, because it never reaches the seal or its log is not `DONE`.
- An effort-mismatched review has already sealed when the completion hook blocks it. Two existing rules cover this, on two conditions. The blocked dispatch stops its phase from closing (`workflow/scripts/advance-phase.ts` `pendingRefusals`). The retry must review the same scope, so scope must never be computed from the record inside the review (Q3). The second condition is on `forks/review-loop.md`: `pendingRefusals` filters effort failures by `failure.phase !== from`, so a scoped re-review dispatched under phase `content-review` while the walk is in `content-verify` would not block the verify close. The re-review must be a dispatch of the phase that consumes its seal.
- An unedited page in scope gets the same entry as an edited one, at its current hash. The entry means "read at this text".
- Swap-repaired pages: see "Swap-repaired pages" below. This is an open defect and the pick needs it fixed.

Reason: the file is outside the content manifest and the outcome store, so a repair that keeps the page `complete` and an update cycle that shrinks the manifest do not touch it. A rewrite needs no notify step, because the reader compares hashes.

Cost: one new file with a schema, one new command in the lane, and a record that a session triggers.

### Rejected

- A `reviewed` attempt in the outcome store. `forks/page-status.md` Taken says the store says nothing about review. Records there are keyed by request id, and an update cycle writes a new unit list and so a new request id (`prepare-briefs.ts`). The writer would be the completion hook.
- A field in the page evidence file. `assemble-page.ts` is its only writer today, the schema has `additionalProperties: false` at the top and in `generation`, and an unedited page would need a second writer.
- A field on the `weave-manifest.json` row. `assemble-page.ts` upserts the row whole and `finalize-network.ts` rebinds the file.
- The completion hook writes it on a pass. Against lock 2a, and `forks/page-status.md` rejected Notify for the same reason.
- Join at read time with the dispatch record. A passed record does not survive: the hook deletes the phase's live records when it advances (agent: `hooks/infrastructure/hook-state-checkpoint.ts` `deleteBlueprintPhaseRecords`), and walk receipts carry no outcome.
- The earlier rejection (signpost 3a), `issues/chart/satellite-gate-rework/forks/rework-route.md` Q3 3b. "Proves what the binding proves" is refuted by #868: `body-binding.ts` `checkPage` passes for any assembly, and 118 repaired bodies passed it unreviewed. "Self-written" is answered above. "New schema" stands as cost.

### Swap-repaired pages

- A swap repair assembles with the repair brief. `skills/write-satellite-content/subroutines/shared/repair-page-procedure.md` says to run `assemble-page.ts <spec_path> <body_path>`, and `verify-network.ts` sets the repair unit's `spec_path` to `briefs/repairs/<slug>.json`.
- Swap mode is decided by the brief passed in: `assemble-page.ts` `swapContexts(brief.update, slug)`. `verify-network.ts` `repairBrief` builds that `update` block "brief-side only". The page brief `briefs/<slug>.json` does not get it, because a swapped page is not a manifest unit in the cycle (agent: `prepare-briefs.ts` emits units only for pages with pending ideas).
- After a swap repair the body file holds the published body with no sentinel.
- The review lane assembles with the page brief (`write-review-copy/subroutines/lanes/satellite.md` Input and Process). In that mode `injectClientLink` returns a `no_natural_host` refusal for a body with no sentinel, and the dilutor check uses `brief.dilutors` without the swap mapping, so the new dilutor URL is not a planned target. I did not run this. I expect an `ASSEMBLY_FINDING` the review cannot fix, or a false refusal in the evidence.
- Repair briefs are never deleted (`verify-network.ts` only writes them), so "use the repair brief when it exists" picks a stale brief on a later cycle.
- Pick: the brief a page was last assembled with gets one home. `assemble-page.ts` records it in the page's evidence (`generation.spec_path`, a schema change). One exported function returns it. The review lane and the assemble commands `finalize-network.ts` prints both use it. A page whose evidence has no such field keeps today's page brief.
- Rejected: a prose rule in the lane that picks the repair brief by `swapContexts` (stale brief, and a swap-mode assembly of a draft body would publish the sentinel). Rejected: the review never edits swap pages (its findings would have no route).
- This defect exists today on the runbook's swap flows that re-enter at `content-review`. A re-review after every repair makes it common.

### Evidence

- operator, INTAKE #868, 2026-11-24: 118 of 249 bodies rewritten after the review. Verify passed.
- better-than-training, repo code, 2026-11-24: `subroutines/phases/verify.md` Collect (`00-network/copy-evidence.json`, per-page `body_sha256`), `lanes/satellite.md`, `write-review-copy/SKILL.md` Steps 3 to 6, `assemble-page.ts`, `body-binding.ts`, `advance-phase.ts` `pendingRefusals`, the evidence schema `data/page-evidence.schema.json`.
- better-than-training, repo code via agent, 2026-11-24: `hooks/posttool/skill-completion.ts` (an effort mismatch gives `EFFORT_MISMATCH`, `completion_outcome: 'blocked'`, an `effort_failures` entry and no `failure_evidence`), `hook-state-checkpoint.ts` (passed records deleted on advance), `hooks/infrastructure/walk-receipt.ts` (no outcome field).
- practitioner, GitHub and Gerrit documentation, searched 2026-11-24. GitHub branch protection can dismiss an approval when new commits are pushed. Gerrit copies a vote to a new patch set only when the label's `copyCondition` matches, for example `changekind:NO_CODE_CHANGE`. Both bind a review to the revision it read and both store it outside the reviewed content. The condition that flips their advice is a change the reviewer never judges, which is Q2.

### Pitfalls and what removes each

- P1. A session runs the seal without reading. Not removed. It is the trust class of the verify verdict and every log.
- P2. A retry after a blocked review finds nothing due. Removed by Q3: the dispatcher fixes the scope before the first attempt.
- P3. An edit made by something else during the review window is sealed as reviewed. Content review is a single dispatch, so the window has one writer. It reopens if the review is ever batched.
- P4. A page is added or renamed. Its key has no entry, so it reads due.
- P5. A site is discarded. Its keys stay in the file and are never read, because the reader walks current manifests.
- P6. Replays that advance past `content-review` with no session (agent: `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts` update leg). Removed for existing fixtures by Q4, because they hold no record file.

### Questions the fork does not ask

- Should a passed completion leave a durable outcome at all? Today it does not. Not this chart.
- Does the scoped re-review name phase `content-verify` or `content-review`? It decides whether a blocked re-review blocks the gate. This belongs to `forks/review-loop.md` Q1.

Cheapest proofs:

- Seal: one deterministic test on a synthetic network. It seals three pages, one edited and two not, and reads three entries at the assembled hashes. It refuses with a failing `check`, with a log that is not `DONE`, and with a page that fails `checkPageEvidence`.
- Reader: same fixture. Reassemble one page, change one page's meta description only, leave one. The reader returns exactly the reassembled page.
- Swap: one deterministic test. A swap-repaired page, a body edit that keeps the link targets, then assembly through the recorded spec prints `ASSEMBLY_OK`. Red first: the page brief gives a finding.
- A real session: no new paid run. The next recording of `run-satellite-live-replay.ts` already runs a real `content-review`, and `check-satellite-live-replay.ts` can assert the record covers every page.

## Q2. What text the fact covers

### Pick

The assembled body only: the sha256 of the parsed body of `pages/<slug>.md`. This is the `body_sha256` that `assemble-page.ts` stamps in `generation`, that `checkPageEvidence` checks and that `verify-network.ts` `collectCopyEvidence` writes.

Reason: lock 6a says a verdict holds for the text the review read. The satellite review reads and edits bodies. Its lane never edits the meta description, and titles are never edited (`write-review-copy/SKILL.md` Step 4). One hash definition serves assembly, verify, the binding and the review.

Cost: a `review` repair that rewrites only the meta description makes no review due. An assembly that changes only the injected client link makes one due.

### Rejected

- The whole page file. It adds the title and the meta description, which the review never judges. A meta-only repair would buy a paid review that reads nothing new.
- The session body file `bodies/<slug>.body.md`. It is what the review edits, but it is a second hash definition, and `body-binding.ts` already ties it to the final body.
- Chrome and home-display copy. The review lane does not read them, and their repairs rewrite them.

### Evidence

- better-than-training, repo code, 2026-11-24: `lanes/satellite.md` Input and Process, `verify.md` Judge (the mechanical floor compares meta descriptions, chrome and home display for cross-site repeats only), `subroutines/targeted/repair-review.md` (named in my map, not re-read today).
- better-than-training via agent, 2026-11-24: `verify-network.ts` `collectCopyEvidence` hashes the parsed page body, and the entry holds no title or meta description.
- practitioner, Gerrit `copyCondition`, searched 2026-11-24: a vote survives a change the reviewer does not judge.

### Pitfalls and what removes each

- A second hash function. Removed by importing `pageBodySha256`.
- Reading this as "meta descriptions are reviewed". They are not, in any walk. See the question below.

### Question the fork does not ask

Meta descriptions, chrome and home-display copy reach the build with no copy review at all, repaired or not. Neither report names this. I would file a seed and keep it out of this chart.

Cheapest proof: the reader test in Q1 (the meta-only case).

## Q3. How a scoped review picks its pages

### Pick

Explicit `unit_ids` in the review handoff, the input that already exists for the website route. The values are the page keys the reader function returned, printed by the script that found them due. With no `unit_ids`, the review covers the whole lane, as today.

`check-review-edit.ts` changes for the satellite lane:

- `record` accepts `--units`, stores the scope, and stores a hash for every body, in scope or not.
- `check` reports a changed body outside the scope.
- The seal writes entries for the scope only.

Reason:

- The scope is fixed by the dispatcher before the first attempt. A retry after a blocked completion reviews the same pages, whatever the first attempt sealed.
- One input and one flag already exist (`write-review-copy/SKILL.md` frontmatter, `check-review-edit.ts` `--units`).
- A copying mistake corrects itself. A missed id stays due and the reader names it again. An unknown id fails at `record`.

Cost: the orchestrator copies up to a few hundred ids into a handoff.

### Rejected

- The review computes the due set from the record. A blocked first attempt seals its pages, and the retry then finds nothing due and passes at the right effort after reading nothing.
- A scope file passed by path. Safer against copying mistakes, but it adds an input. The reader already catches those mistakes.

### Evidence

- better-than-training, repo code via agent, 2026-11-24: `check-review-edit.ts` refuses `--units` outside the website lane, the satellite record stores no hash, and `check` walks only the keys in the before file, so today an edit to a file that was not recorded is not seen.
- better-than-training, repo code, 2026-11-24: `advance-phase.ts` `pendingRefusals` (effort failures filtered by phase).

### Pitfalls and what removes each

- A scoped review cannot see repeats against siblings outside its scope. Step 4 batches sibling pages of one `page_type`. Not removed here. See the question below.
- A scope that excludes a page still lets the session edit it. Removed by the hash for every body in the before record.

### Question the fork does not ask

Does a scoped review read out-of-scope siblings as read-only context? If not, a repeat between a repaired page and an untouched sibling on the same site is caught only if verify's judgment covers repeats within one site, which I did not check.

Cheapest proof: one deterministic test in `hooks/tests/review-copy-edit.test.ts`, which already has a satellite describe. Record with `--units` for two of four pages, edit one page in scope and one outside, and `check` reports only the outside one.

## Q4. Which walks the rule applies to

### Pick

The rule applies to a network that holds a `copy-review.json`. A network without one is not checked, and the reader says so in one printed line. The first review that runs after the change creates the file, and a full-lane review seals every page, so every walk that passes `content-review` from then on is under the rule.

Reason:

- Lock 8a. A walk already past `content-review` when the change lands is not blocked and needs no migration code.
- The marker is in the network folder. There is no walk id, and phase entry time lives in the orchestrator's `state.md` outside the network (agent: `hooks/infrastructure/phase-actor.ts`).
- Once the file exists, a missing entry reads due. That covers new pages and an entry at `network-build` after a hand edit.

Cost: deleting the file switches the check off. That is an operator act, like editing the file.

### Rejected

- A missing file means every page is due. Every network in flight would be refused at the build and would pay a full review. That applies the rule to old walks.
- A walk marker from `state.md` or walk receipts. Receipts are written only when a walk is superseded (agent: `walk-receipt.ts`), and both live outside the network folder.

### Evidence

- better-than-training, repo code via agent, 2026-11-24: no `walk_id` exists, `state.md` frontmatter holds `phase_entered_at`, a cadence cycle enters at the blueprint's first phase (`skills/admin-satellite-publish-cadence/SKILL.md`), and the blueprint's `entry_phases` include `network-build`.
- operator, signposts reply, 2026-11-24: 8a, new walks only.

### Pitfalls and what removes each

- The first cycle on an old network. The cadence walk passes `content-review` with no `unit_ids`, the lane scans every body as it does today, and the seal covers the whole network. No extra cost against today.
- A network that never passes `content-review` again, because every later entry is at `network-build`. It stays unchecked. Accepted under 8a.
- A silent skip. Removed by the printed line and by a return type that separates "no record" from "checked, nothing due".

### Question the fork does not ask

Do the update replay and the cadence capture need a real review session once their fixtures hold a record? They advance past `content-review` with no session today. This belongs to `forks/review-loop.md`.

Cheapest proof: the reader test in Q1 plus one case with no file, which returns "no record" and prints the line.
