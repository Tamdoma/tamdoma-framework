# Slot B final check: satellite-frozen-read

F3–F5 are resolved. F1 and F2 are partially resolved as follows. This reviews the revised draft, not an implementation.

## F1: synthetic labelling lands, but the deferred acceptance contract is inconsistent

The revised criterion 1 honestly labels its fixture synthetic and requires matching identities. The design removes the unsupported operator-copy claim and identifies real-network acceptance as unfinished. That addresses the provenance misrepresentation. I have not independently established the claim that no recording exists anywhere on this machine.

The remaining problem is substantive: `forks/frozen-loader.md` Taken and the draft's binding quotation still require a recorded old-writer cohort to join the suite. `CHART.md` likewise promises a recorded cohort, says `Fog: None`, and contains no #194 closure hold. The new design interpretation instead moves that acceptance outside the leaf to a post-merge run. An implementer cannot satisfy both contracts as written.

**Exact fix:** Record the proposed deferral in Taken and synchronize its quoted contract. Record the outstanding acceptance and #194 closure hold in the chart now. Define the evidence needed to release it: source revision/provenance of the real frozen inputs, the actual status invocation and input paths, complete site cards without fallback, and unchanged config bytes. Local synthetic success must not be reported as satisfying R3 or completing #194. The proposed consumer run is a way to obtain missing evidence, not evidence already obtained. No live destructive shutdown is needed merely to collect a status recording.

## F2: complete artifacts and config/ledger bindings land, but the shared site binding does not

The draft now requires personas, matching identities, a status config override, the post-teardown ledger and no fallback cards. Those corrections land.

Its final path contract still assigns status to canonical `siteArtifactRoot` and teardown to `<network_root>/sites/<id>`, then says the test uses no mirror. At `origin/main a050863d7`, `network-paths.ts:24-25` resolves status sites to `<repo>/seo/satellite-network/<network_id>/<site_id>`, while `teardown-core.ts:571` appends `sites/<site_id>` to the supplied network root. `gather-network-state.ts:130` ignores the recorded ledger artifact root. Naming both resolutions does not establish that they reach the same artifacts. Two initially identical trees could pass the proposed card assertions while status reads an old receipt after teardown updates the other tree.

**Exact fix:** Replace the unconditional canonical-site requirement with a shared-source requirement for the joined proof. Status must read the same site artifacts and deploy receipt that teardown updates, through production path resolution. Allow the status reader to resolve the frozen ledger's recorded artifact path where needed, without changing current-network behavior or relocating frozen files. Require the proof to show the resolved paths refer to that shared source, with no test-only copy or alias hiding a mismatch. The exact resolver implementation can remain for planning. Actual historical-layout compatibility remains part of F1's deferred acceptance until a recording exists.

## F3: agree

The brief preserves lifecycle state, adds separate teardown progress, covers absent/none and running/failed outcomes, and constrains recommendations. The state type, schema and affected renderers are now owned. Criteria 1 and 3 include meaningful deliberate breaks.

## F4: agree

Criterion 4 separates the real teardown/status failure test from semantic review of wrapper instructions and explicitly disclaims proof of agent adherence.

## F5: agree

Criterion 5 now uses completed handoffs at Skill admission, checks direct admission with saved state unchanged, keeps blueprint refusal, and names the deliberate break. Hook test ownership is included while production hooks remain excluded.
