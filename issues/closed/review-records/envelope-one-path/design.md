# Design: envelope-one-path

## Binding decisions, verbatim

From issues/chart/review-records/forks/map-locks.md, Taken:

A's picks, 2026-11-12, under full autopilot; consensus of A, B, C and D at the map. Not operator words.
- Q2: the stamp's `repairs` is `envelope.repairs.length`, the array the envelope holds; `result: DONE` stays. Reason: one counted thing (signpost 7a). Rejected: dropping the count (the operator reads the log); changing `result` (alters what the completion hook sees and breaks the repair loop, B,D; would be an N4 item).
- Q3: one owner. The writer no longer follows handoff output fallbacks for this gate, and every reader imports the one path function. How the phase close finds it is fork review-facts Q1. Rejected: requiring `report_dir` in the handoff (agreement by configuration, the cause of #589).

From issues/chart/review-records/forks/review-facts.md, Taken (A's pick under autopilot, not operator words):

- Q1 (1a): `reviewEnvelopePath(networkRoot)` lives in `network-paths.ts`; the writer removes and writes it there and reads the network id from `inputs.network_id` only; `gateReceiptDirs` puts its directory first for `network-review-verify` when `inputs.network_id` is a non-empty string, else adds nothing; readers derive from it. Reason: one derivation per fact (signpost 7a) with no new field, and P-nid shows the binding reaches the gate handoff. Rejected: B's sole-candidate variant (breaks other candidates for no gain once id binding stays), C's `deliverable_dir` declaration (nothing enforces it), D's stamp-named path (adds a field and a reader).

Binding shape, issues/chart/review-records/slots/review-facts-final-shape.md, Q1 Envelope home (pick 1a), checked twice by B, C and D:

- [corr2: D] `workspaces/seo/satellite-network/lib/network-paths.ts` (beside `networkArtifactRoot`, light imports) exports `reviewEnvelopePath(networkRoot)`; `satellite-review-records.ts` imports it from there. `verify-rendered-review.ts` writes the envelope there and no longer calls `gateRunDir`.
- [corr: B,C,D] The writer removes `reviewEnvelopePath(networkRoot)` at the start of each run, so a HALT before the envelope write leaves no envelope. [corr2: B] A failure after the write (acceptance stamp, STATUS render, log write) leaves this run's own envelope and exits non-zero; the phase cannot close without a completed gate record bound by `gate_handoff_id`; [corr3: C] if an earlier run already opened the checkpoint, approval may read this run's own envelope and re-verifies it through `resolve-gate.ts` `assertReviewedBuilds` freshness, which is the intended record. The subroutine's output line says exactly this instead of "absent on any HALT".
- [corr: D] The writer takes the network id from the gate handoff's `inputs.network_id` only; the second CLI argument source goes. [corr2: D] Callers that change: `rendered-review-verify.md` command, `workflow/scripts/run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-homepage-chain.ts`, `test-audit-satellite-network/test/all-kind-review.test.ts`, `workspaces/seo/satellite-network/test/run-fixture-network.ts` and its `phases/rendered-pairs-test.ts`; the replay scripts' hand-built gate handoffs gain `inputs.network_id`.
- `gate-repairs.ts` `gateReceiptDirs`: [corr: C,D] when `handoff.phase === 'network-review-verify'` and `inputs.network_id` is a non-empty string [corr2: C,D], it puts `dirname(reviewEnvelopePath(networkArtifactRoot(inputs.network_id)))` first, before the existing candidates, which stay unchanged; without a string `network_id` it adds no candidate and never throws, so the close refuses with its tried paths (batch-lane membership check and other gates keep working). advance-phase keeps binding by `gate_handoff_id`.
- [corr: D] The `gate-repairs.ts run-dir` CLI (`gateRunDir`) is not used for this gate after the change; Open for the plan: whether the orchestrator's repair loop for this gate calls it (orchestrator `parallel.md`) and what replaces that call.
- Readers derive from the one function: `gather-network-state.ts` envelope read, `admin-satellite-discard/scripts/discard-update.ts` removal, the design acceptance `review_record` (relative to the network root).
- [corr: C] `workflow/scripts/lib/satellite-trial-ledger.ts` `gateRunDirOf`: uses the same rule rooted at its captured consumer root. Open for the plan: a root parameter on the shared function (changes its signature for advance-phase and batch-lane) versus keeping the local copy with the same first candidate and the reason recorded.
- The fixture gate handoff becomes blueprint-shaped (phase, skill per the blueprint row, `inputs.network_id`, no `report_dir`/`run_dir`) [corr: D: the spine fixture names the wrong skill].

Signposts that bind here (issues/chart/review-records/forks/signposts.md, A's picks): 3a replace duplicates with one part; 6a fix forward, so built networks get the canonical file from their next verify run and old envelopes in `08-review/_variant-review` are skipped by `gate_handoff_id` binding; 7a one record per internal fact.

Excluded here, owned elsewhere: map-locks Q1 and review-facts Q4 belong to `records-tests`; map-locks Q4 and review-facts Q2 and Q3 belong to `status-facts`. `gateRunDir` stays for every other gate (content-verify through `verify-network.ts` and others).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: criteria 1 and 2 are bug reproductions and show red first: the blueprint-shaped fixture handoff today writes under `<deliverable_dir>/_variant-review`, the close still passes from that copy, and approval refuses (#589's observed halt); a halted rerun today leaves the older envelope in place. (A,B,D) The smallest test at the real boundary is the existing fixture harness (`test-audit-satellite-network/test/run-fixtures.ts`, `verify-rendered-review.test.ts`, `hooks/tests/resolve-gate.test.ts`, `phase-advance-decisions.test.ts`, `gate-repairs-adapter.test.ts`, `hooks/tests/satellite-trial-ledger.test.ts`, `admin-satellite-discard/test/`, `hooks/tests/satellite-review-spine.test.ts`), (B,C) which already builds temp networks and projects; no machinery is added. Today's fixtures always set `report_dir`, so they must become blueprint-shaped, or they keep hiding #589. The stamp count change (#610) keeps the existing two-repair stamp assertion in `run-fixtures.ts` as a guard and adds one design-repair case. (A,B,C,D) No model or outside call is involved.

## Leaf architecture

Owned surfaces:
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`: new export `reviewEnvelopePath(networkRoot: string): string` returning `<networkRoot>/08-review/repairs.json`.
- `.claude/skills/_shared/libraries/satellite-review-records.ts`: its local `reviewEnvelopePath` goes; it imports the export.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`: removes the envelope at run start, writes through `reviewEnvelopePath`, reads the network id from `inputs.network_id` (refusing with the existing `INVALID_GATE_HANDOFF` from `readGateHandoff` when it is not a non-empty string), drops `gateRunDir`, (A,D) stamps `envelope.repairs.length`, and its design acceptance `review_record` derives from the same function (relative to the network root).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`: the command line without the network id argument, the `repairs_envelope` output text (replacing "absent on any HALT" with the shape's wording), and the `report_dir` "should" sentence removed.
- `.claude/skills/_shared/scripts/gate-repairs.ts` `gateReceiptDirs`: the first candidate for `network-review-verify`.
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts`: the envelope read imports the export.
- `.claude/skills/admin-satellite-discard/scripts/discard-update.ts` and `admin-satellite-discard/SKILL.md` step 4: removal through the export.
- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` `gateRunDirOf`.
- The exported writer becomes `verifyRenderedReview(gateHandoffPath: string): Promise<RenderedReviewEnvelope>` (the `networkId` parameter goes) and the CLI takes only the gate handoff path. (A,D)
- Callers of the writer: `test-audit-satellite-network/test/run-fixtures.ts`, `hooks/tests/satellite-review-spine.test.ts` (its hand-built gate handoffs gain `inputs.network_id`), (C,D) `workflow/scripts/run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-homepage-chain.ts`, `test-audit-satellite-network/test/all-kind-review.test.ts`, `workspaces/seo/satellite-network/test/run-fixture-network.ts` and `phases/rendered-pairs-test.ts`, and the fixture gate handoffs. The replay and record scripts' own `scriptRepairsAbs` and envelope-read literals (`path.join(paths.artifactRoot, '08-review', 'repairs.json')`) import `reviewEnvelopePath` too. (A,D)

Consumers of the changed state:
- `advance-phase.ts` scans `gateReceiptDirs` and binds by `gate_handoff_id`: unchanged logic, new first candidate.
- `batch-lane.ts` membership checks call `gateReceiptDirs`: other gates get no new candidate; this gate's first candidate is the envelope directory, and batch-lane's own refusals (`GATE_HANDOFF_ID_MISMATCH`, `GATE_LOG_MISSING`, `GATE_LOG_HALTED`) still read the gate log at `outputs.log_path`.
- `admin-satellite-approve/scripts/resolve-gate.ts` `envelopeForApproval` reads through `parseReviewEnvelope` and checks freshness with `assertReviewedBuilds`: unchanged; criterion 2 relies on the writer's removal.
- `workflow/scripts/check-satellite-live-replay.ts` calls `parseReviewEnvelopeValue` on `reviewGate.repairs_path`, a path the replay run hands it: unchanged, and correct once the replay scripts derive that path from the export. (D)
- The orchestrator's repair lane (`workflow/orchestrator/parallel.md`, Repair Lane) passes the gate handoff to `batch-lane.ts repair`, and the direct-dispatch lane calls `gate-repairs.ts run-dir`. Open for the plan: whether the repair loop for this gate (`repairs_with: test-rendered-satellite-batch`, a batch skill) reaches `run-dir` at all, and if so what replaces it.
- Open for the plan: `satellite-trial-ledger.ts` `gateRunDirOf`, a root parameter on the shared function versus a local copy with the same first candidate and the reason recorded.
- Open for the plan: whether the spine fixture's gate handoff skill name is corrected to the blueprint row's `test-audit-satellite-network` (D found it names the wrong skill).

Exclusions: no change to `gateRunDir` for other gates, no new handoff field, no `report_dir` requirement, no change to `result: DONE`, no `package.json` change.

Held disagreement: C and D asked that each leaf carry only its own reports in `sources`. Kept as drafted: shapes.md gives a report one completion owner (here the issue `review-records`) and puts its identity on every leaf beneath that owner, so each report closes when the issue completes. (A)
