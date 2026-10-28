# Final-shape check, Slot B

Concrete remaining defects only. Evidence is current source at `4d6c1ff7f`, inspected 2026-10-27.

## F4. Q4 still permits retargeting an unnamed built site

**Input/state:** an affected network contains an unnamed, already-built package site pinned to a version higher than `PACKAGE_MIN_RENDERER`, for example the reported locally patched renderer. Prep runs for another site's redesign or directions work.

**Wrong result:** the unchanged final intent writer includes every affected package site in `designedSiteIds` and writes the minimum version for all of them. `resolveRendererVersion` prioritizes that intent over the old build pin. The unnamed site's target can change even though the narrowed shape says it preserves B-built. The plan-only branch also overwrites any existing intent with an empty target set.

**Evidence:** `design-prep.ts`, plan-only upgrade write and final `designedSiteIds`/upgrade write; `render-sites.ts`, `resolveRendererVersion`.

**Correction:** retaining the writer unchanged does not remove the scalar-target conflict. Preserve existing effective targets and limit changes to admitted sites, or define an explicit refusal for an incompatible combined intent before changing it. This must be settled against B-built rather than described as a solved reason to leave the writer unchanged.

## F6a. Q6's reviewer cannot see all of the copy it must judge

**Input/state:** a contact page has a normal opening and headings, no client mentions, and a later paragraph or meta description claiming there is no form.

**Wrong result:** adding the form fact to the current review input does not expose that contradiction. The serialized review evidence contains headings, opening paragraph, client mentions and exemptions. It omits the full body and meta. Its body hash binds unseen prose, but meta changes do not even stale the verdict. A deterministic criterion checking only fact presence can pass while this failure remains.

**Evidence:** `verify-network.ts`, `collectPageCopy`, `collectCopyEvidence`; `phases/verify.md`, **2. Judge**, reads that evidence file. The session review exists, but its current evidence surface is narrower than the proposed duty.

**Correction:** include contact body and meta in the judged, hash-bound evidence, or explicitly supply and bind their file reads. Add a deterministic criterion that a contradiction outside the opening and a meta-only contradiction both reach the review surface, and that changing either stales its verdict. No model call is needed to prove this wiring.

## F5. Q6 does not carry the new fact through the existing repair consumer

**Input/state:** an already-verified site's stored prep brief predates the form fact. Content-review reentry does not rerun prepare-briefs. The new verifier flags a contact contradiction and emits a paragraph repair.

**Wrong result:** `repairBrief` copies the old brief, or builds a fallback without a form fact. The worker receives instructions for rewriting cross-site collisions rather than resolving a single page's conflict with its rendering contract. The normal brief producer's new field does not repair this retained-input path.

**Evidence:** `verify-network.ts`, `repairBrief` and `routeCopyVerdict`; `targeted/repair-paragraphs.md`, **Item resolutions**, defines `cross_site_copy_review` as rewriting passages that repeat other sites. `routeCopyVerdict` also formats every reason as a collision, even for a single-page finding.

**Correction:** have the verifier's repair-brief builder supply the current form fact independently of old prep data. Define the single-page contradiction finding and its repair instruction, and prove its emitted handoff carries the fact and reaches the paragraph repair consumer.

## F6b. Reusing the cross-site code can block the required contact repair

**Input/state:** a contact page previously spent its cross-site copy repair. Its repaired body still contradicts the newly supplied form fact and differs from the hash recorded before that earlier repair.

**Wrong result:** routing the new functional contradiction as `cross_site_copy_review` triggers `COPY_REPAIR_LIMIT` before a repair envelope is emitted. The next content-verify pass therefore does not provide the repair the shape promises.

**Evidence:** `verify-network.ts`, `COPY_ITEM_CODES`, `checkCopyRepairLimit`, `recordCopyRepairs` and the main verify path.

**Correction:** decide explicitly whether this functional contradiction is a distinct finding mapped to the existing paragraph lane, or whether the existing limit is an accepted blocker. Preserve the diversity repair cap. Add the corresponding deterministic routing criterion rather than silently inheriting an unrelated quota.

## F6c. Reentering content-review does not make every retained site repairable

**Input/state:** the latest update cycle is closed, or the contradictory site's cycle entry is not open. The operator follows the proposed recovery and reenters content-review.

**Wrong result:** `affectedSites` returns only open sites, possibly none. Unaffected sites are read-only peers, and `routeCopyVerdict` deliberately skips their repairs. The verifier stands down entirely when there are no affected sites. Reentry alone cannot guarantee a retained contact repair.

**Evidence:** `update-cycle.ts`, `affectedSites`; `verify-network.ts`, main affected-site loop, no-affected-site branch and `routeCopyVerdict`.

**Correction:** state that recovery requires the target site to be admitted to an open affected scope through the existing update-cycle procedure before review reentry. Keep peers read-only. Narrow “retained copy in any network is repaired next pass” to the scope the actual verifier can write.
