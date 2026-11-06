# Seat B final-shape and leaf review

## Part 1
none against the requested deploy surfaces. `dev-cf-pages-deploy/deploy-core.prepareRun`, `runSingleSiteDeploy`, and `reconcilePendingSite` select hosting accounts and check purchase-log account agreement, not dilutor eligibility. Current account halts and deploy-time picking docs impose no changed precondition on this leaf.

## Part 2
- F6. Missing binding in design “Binding decisions” 1a: `(url, time, cycle)` requires a cycle even when the withdrawal must survive a no-idea/exhausted first run. `dilutor-opener.recordSwapIdeas` normally creates that cycle only after successful selection.
  Replace the record description with: “Each distinct URL has one withdrawal entry containing its URL, first withdrawal time, and the existing open cycle id or null when none exists. Recording a withdrawal does not create an otherwise unnecessary cycle. Repeating the same withdrawal preserves the entry.”
- F7. Missing failure binding in design 3a and brief criterion 4: throwing exhaustion inside the locked mutation aborts the scrub, leaving the old candidate list and its choice valid. `updateNetworkLedger` writes only after its mutation returns; `isValidChoiceFile` compares the persisted candidate list. The ledger schema already permits an empty candidate array.
  Replace the exhaustion sentence with: “Persist candidate removals from affected pending ideas, including an empty resulting list, before raising the existing exhaustion error outside the mutation. Preserve the withdrawal, name the lost withdrawn URLs, and append no incomplete new repair plans. Choices made against the previous lists remain invalid after this failed run. Pending empty lists remain uncovered and unreserved on rerun and must be rebuilt or halt again.”
- F8. Brief criterion 4 and design 3a promise body coverage beyond the specified command and site scope. `predeploy.main` discovers bodies only for its named `failed_url` on `ctx.neverDeployed`; `rebalance.main` targets over-cap saved inventory; `recordSwapIdeas` writes only never-deployed site entries.
  Replace the page-coverage sentence with: “After a successful `predeploy-dilutor-swap <network> <url>` rerun, every never-deployed page citing that URL is covered by a repair idea. Either opener reconciles tainted pending ideas within its never-deployed scope. Existing deployed-site exclusions remain unchanged.” Apply the same scope to the brief's “What” paragraph.
- F9. The design's quoted “Unchanged” statement incorrectly identifies one `dilutors.json` writer. `finalize-network.main` also writes `output.dilutors` after applying resolved swaps. This is factual ownership, not a reason to add another writer.
  Replace that statement in Taken and its draft quotation with: “Existing verification and finalization synchronization of `dilutors.json` remains unchanged; assembly gains no additional writer.”

Evidence: inspected repository functions, ledger schema, deploy halt cases and deploy picking docs, 2026-11-05. Drafts left unchanged. No criterion pins a test filename, assertion, or count.
