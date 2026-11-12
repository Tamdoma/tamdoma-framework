R1. “Page writing already redoes only changed pages” is too broad and is
not what my notes established.
Per-unit brief changes are detected when the request inventory remains stable.
requestIdFor also hashes the whole unit list. Adding or dropping a page can
change the request identity and invalidate completion beyond that page.
Content prep does not establish a retained-unit inventory transfer here.
The existing transferInventory mechanism belongs to explicit reconciliation.
Evidence already held: prepare-briefs.ts::main, unit-outcomes.ts::requestIdFor,
readOutcomes, unfinishedUnits and transferInventory.
Qualify the claim and price the actual emitted set in the preview.
Do not promise changed-pages-only writing without the inventory-change proof.

R2. No deployed site does not establish that every cycle contains only the
early link-repair decisions described by Q3.
UpdateIdea also admits new_article, refresh, internal_link and outbound_authority.
My notes explicitly left the treatment of those ideas as an unanswered question.
If 3b means discarding every predeployment idea and its outcome, say that in
the option before the operator picks it. Listing the loss in a later preview
is not a substitute for deciding that broader scope.

Removing cycle bindings restores ordinary affectedSites selection, but does
not by itself make all later state equivalent to a fresh first build.
Pages, evidence, outcomes, saved choices, packages and requests still exist.
Existing reuse can keep them, which is useful, but the whole-route proof must
show that none retains authority from the discarded cycle incorrectly.
Replace “every later step takes its normal path with no new branch” with
the narrower selection claim. Missing downstream routing remains unproven.

R3. The explanation of applyDilutorSwaps drops its idempotent case.
It accepts a page that already contains the selected replacement.
It fails when neither the old URL nor the replacement is present.
Filtering out the withdrawn URL therefore does not always produce
DILUTOR_SWAP_SOURCE_MISSING, as the merged wording implies.
Evidence already held: link-allocator.ts::applyDilutorSwaps.
This correction does not remove the need for new general replay behavior
under 3a, but the operator should compare it against the real existing behavior.

R4. One free preview followed by an explicit start can carry the go, but
the merge leaves out which ledger state that preview must use.
previewSiteDraws on the current ledger follows its existing update-cycle
selection. The proposed operation instead removes those cycle bindings and
does a full draw. The preview must calculate that proposed state in memory,
including withdrawal exclusion and the effective domain authority.
Otherwise it can describe fewer sites and different work from the operation
the operator starts.
Use the same effective inputs for preview and execution. This calls for
shared calculation, not another validator or approval store.
Also distinguish known page/name changes from final links awaiting new fit
evidence. The initial go must cover that unresolved work explicitly, rather
than imply the free preview has already shown its exact final changes.
