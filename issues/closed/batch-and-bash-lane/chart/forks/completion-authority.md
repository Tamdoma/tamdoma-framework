# Completion authority

## Question

### Q18 · Should completion be split into three signals (file presence = generated coverage, worker log = worker outcome, gate result = acceptance and repair selection), with every gate that declares repairs_with writing one run-bound repairs file at its terminal verdict, and gate-failed units repaired even when their file exists?

### Carries
- parallel.md:83,96,206 (existing file counts as complete) and 170-174 (gate emits repairs).
- satellite-network-simplify/slots/lane-rebuttal-B.md D2: finalize records deterministic diagnostics and only the gate selects repairs.

## Findings
Round 1 at e12399723: slots/round1-merged.md.
- (all) Three signals. Today sync marks any existing file complete (sync-manifest.sh:33-35) and create skips existing bad files (make-batch-handoffs.sh:103-107), so a partial file survives a failed worker (B).
- (all) The repairs file is the envelope make-repair-handoffs.sh:7-10 already reads: `{blueprint, output_dir, units_per_batch, repairs: [{unit_id, path, kind, items, plus the unit's input keys}]}`. `kind` must be a key of the worker's batch.repairs map. No new shape.
- (A) One gate already writes it: rendered-variant-review (test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md:107-135), merged since 58f525efb. test-verify and test-content-quality do not (B, F). test-content-quality already has per-file violations (content-quality-core.ts:92,161), so its adapter maps paths to units through manifest_path (F).
- (B D1, A) Timing: the gate publishes the file only at a valid terminal verdict, bound to its run, with `repairs: []` only on acceptance. HALT, missing evidence or a stale file means unresolved. rendered-variant-review aligns to this, since it writes repairs before its summary today (:107-139). (F) proposed writing only on FAIL; rejected because a leftover file from an earlier round would read as a live failure.
- (B) Reuse skill-completion.ts:96-125 for dispatch outcome (log exists, HALT and residue detection). No second terminal-state engine.
- (B D6) The change also rewrites parallel.md:83,96,206 and write-content/subroutines/finalize/sync-manifest.md:19,39, which tell the orchestrator to derive status from disk.
- Owners: this chart owns the repairs contract and the website gate adapters. satellite-network-simplify owns satellite diagnostics.

## Taken
Operator 2026-09-26: "18a". Taken: three signals; every repairs_with gate writes the existing repairs envelope at its terminal verdict, bound to its run, empty only on acceptance; orchestrator and finalize instructions rewritten.
