# Map A: satellite-batch-state

Inspected at framework `main` 5351fc6f3f, 2026-11-24 (better-than-training, repository code).

## Mechanism facts

- F1 Unit status is a hash comparison. `unitStatus`/`unfinishedUnits` (`_shared/scripts/unit-outcomes.ts`) read the store next to the manifest (`outcomesPath(manifestDir)`); a record is current only while every `artifact_revision` hash equals the file's bytes now (`revisionsMatch`). Any page edit outside a recorded attempt turns the unit `pending`.
- F2 Review supersede is website-only. `supersedeReviewedPages` (`hooks/posttool/skill-completion.ts`) runs after a passing `write-review-copy`, reads `<log>.before.json`, and returns at `before.lane !== 'website'`. `supersedeReviewedArtifacts` itself is lane-neutral: it appends a `reviewed` attempt (`evidence.result: 'reviewed'`) carrying the new hash when the stored hash equals the pre-review hash.
- F3 The satellite before record carries no page hash. `check-review-edit.ts` records `satellite-body {sentinel_count, link_targets}` and `satellite-page {title}`; only `website` records `sha256`. So even with the lane guard removed, no pre-review hash exists to match. #872's suspected cause is right but incomplete.
- F4 Repairs record into the wrong store. `batch-lane.ts repair` writes the repair handoff with `manifestRel` = a frozen copy of `repairs.json` in the gate receipt dir. `evaluateAttempt` records outcomes in the store beside that frozen manifest, under its own request id. The `_content-manifest.yaml` store never sees the repair, so every repaired page reads `pending`. This is #872's "second cause", confirmed by code reading (not yet observed on a run).
- F5 The satellite review edits `bodies/<slug>.body.md` and the evidence draft, reassembles `pages/<slug>.md` with `assemble-page.ts`, then runs `finalize-network.ts` to rebind `weave-manifest.json` (`write-review-copy/subroutines/lanes/satellite.md`). Finalize already refuses to hand-assemble pages whose evidence is unstamped (#634 comment in `finalize-network.ts`), because that would flip units pending.
- F6 Phase order is `content-finalize -> content-review -> content-verify (repairs_with: write-satellite-batch) -> network-photo-gate -> ... network-build` (`seo/blueprints/satellite-network-v2.md`). Verify binds its verdict to `evidence_sha256` and reruns on changed pages, bounded at 2 repair rounds (`write-satellite-content/subroutines/phases/verify.md` §3-4). Nothing returns a repaired body to copy review.
- F7 The outcome store already holds a per-page review fact: the `reviewed` attempt bound to the page hash it wrote (F2). A page whose latest current attempt is a writer or repair attempt, not `reviewed`, is exactly "review due" under signpost 6a, with no new schema.
- F8 Earlier rejection (signpost 3a): satellite-gate-rework Q3 rejected "3b copy-review receipt (self-written, proves what the binding proves, new schema)", with B's standing dissent "binding does not prove review happened". #868 is the evidence for B's dissent: 118 repaired bodies were bound and built unreviewed. F7 answers the "new schema" objection: the receipt is the existing `reviewed` attempt, written by the hook, not by the reviewer.

## Do #868 and #872 share a mechanism?

Yes, in part. Both need the content-manifest store to hold the truth per page (signposts 2a one home per fact, 7a page as unit): (1) a passing satellite review supersedes the pages it edited (F2, F3), (2) a repair attempt lands in the content-manifest store (F4). #868 then needs (3) the lane to act on "review due" before the build. (1) and (2) are #872's fix and the fact (3) reads, so (3) depends on them: an actual dependency, not file overlap.

## Forks

- K1 Where does a repaired page get its due review (signpost 6a)? (a) Inside content-verify: a verify rerun refuses to pass while a page it judged has review due, naming the scoped review command (`write-review-copy` route satellite `--units`), then verify rechecks changed pages; one review per repair round, inside verify's existing 2-round bound. (b) A new phase after content-verify that reviews due pages, followed by one verify recheck. (c) Build refuses review-due pages only (operator rewinds by hand, today's workaround). Risk for (a): review edits can add new cross-site repeats (3 pages in #868), so verify must recheck after review, and the round bound must count review+repair as one round. Risk for (b): adds phases and a second verify the blueprint cannot loop back to. (c) keeps the human gate as the catcher, against 4a.
- K2 How does a repair attempt reach the content-manifest store (F4)? (a) The repair handoff names the lane manifest as its request (`request_manifest_path` to `_content-manifest.yaml`), so `evaluateAttempt` records into the one store. (b) A supersede at repair completion like F2. (a) is one home per fact; (b) duplicates the review path. Evidence can settle this.
- K3 What does the satellite before record hash (F3)? The body file, the assembled page, or every file the unit's `artifact_revision` names? It must be whatever `artifact_revision` holds for a satellite unit, or the match in `supersedeReviewedArtifacts` never fires. Evidence can settle this once the unit path is read.
- K4 Does "review due" need its own check at the build or approve step (4a: check only where the producer cannot prevent)? If K1 makes verify unable to pass with review due, a build check is redundant. An operator edit at the gate (satellite-gate-rework Q3 trust boundary) re-enters at content-review already.
- K5 Re-decide 3b (signpost 3a). Reading: B's dissent is now supported; the receipt is the `reviewed` attempt (F7), so the earlier "new schema" reason no longer holds.

## Pitfalls

- P1 Supersede that silently matches nothing (F3) looks like success: the fix needs a proof that a satellite review of N pages leaves exactly those N complete.
- P2 Review and repair can loop forever; the existing verify round bound must cover the review step, never a raised limit (signpost 2a).
- P3 A targeted rewrite after this must re-dispatch only chosen units (#872 Expected); proof is `batch-lane.ts sync` counts on a fixture after review and repair.
- P4 New walks only (2a 8a): no migration of existing stores; networks in flight keep today's workaround.
- P5 Synthetic fixtures only (N1 declined).
- P6 `supersedeReviewedArtifacts` skips records that are not `complete`; a page already stale before review stays stale. The proof should start from all-complete.

## Proposed split (A's first view)

One issue, two leaves in the framework repo: L1 satellite outcomes stay current through review and repair (K2, K3, F2-F4), closes #872; L2 repaired pages get their due review before verify passes (K1, K4), closes #868, `blocked-by: L1`.
