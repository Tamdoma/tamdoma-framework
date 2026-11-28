# Slot A review

Verdict: fix
Base: be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0
Reviewed head: 1532c04dbf09962e7acf2e3677dbbf5d9a72cd93

## Fixes

- **F1. Selected-page rewrite keeps the old record list after prep re-specs the page.** The live caller is the selected-page rewrite in `.claude/workflow/orchestrator/parallel.md:101–109`, including a finished site built before this cutover or a service whose record first exists at rewrite time. Prep recomputes `inputs.record_paths` for selected specs (`extract-unit-specs.md:103–110,176–188`), but `init-manifest.md:76–78` compares only the voice prefix and leaves the unit rows unchanged. `batch-lane.ts:355–366` calls `batchItems`, which copies the old manifest row (`batch-size-fit.ts:92–112`). Replayed the pre-cutover sports-injury manifest from the base with the actual new prep spec, saved-source business fixture and current CLI. The new spec names the existing service record, but the emitted handoff lists only voice and VoC. At the real Read gate voice exits 0 and the service record exits 2 with `business-read-undeclared`. The rewrite cannot read the fact from its one home (brief criteria 1 and 3, D3–D4). The fresh rewrite replay misses this because it edits bytes at an already-declared path and requires the write and rewrite work items to be identical. Refresh the selected units' non-voice sources from their new specs, keeping the voice-change halt and untouched rows intact. Evidence: `implementation/check-review-a-rewrite-read-gate-1795656396047-2676531.log`.
- **F2. Criterion 3 has no proof for the added-unit path.** The real `reconcile --add` replay in `batch-lane-reconcile.test.ts:65–80,223–269` adds a spec with no `record_paths` and never tests the added unit's reads. The business-read-guard case opens a hand-built window and the client-voice replay exercises a full-prep manifest, not reconcile. Dropping `...records` from `batch-lane.ts:815` would leave those proofs green while a newly added service or product could no longer read its record. Extend the existing reconcile replay with a non-empty record list and open a window from the emitted work item. Prove the listed record is allowed and an existing unlisted file is refused. This needs no model run.

## Nit

- **N1. Stale write-content documentation.** `write-content/SKILL.md:239` still says the specs already carry the business data. The worker actually follows its own correct `source_paths` instructions, so the stale sentence is not a separate runtime defect. It would block if a route used it to skip opening records. No changed `AREA.md` or deleted area index pointer.

## Verification

- The configured cheap check and the 664-test offline proof are green in the implementation logs. The reviewed head and the verified implementation head have the same tree (`dac9890409f86db7d33c350fc5edd5e9deaf0069`). The green build-entry proof includes H1-free pages and a plan-only H1 edit. The revision scratch proof shows a record edit keeps all six outcomes current and a spec edit invalidates only its unit.
- Checked the recorded ecommerce review decisions against the product-record rule: omitted sale unit restored, 12 corrected to 24, equivalent wording kept. The existing privacy proof covers the standard-content route, not a supplied verbatim legal source. National stays excluded under D15.
- No paid session or merge check ran in this review. The reported 69/69 paid sessions remain unchanged.

