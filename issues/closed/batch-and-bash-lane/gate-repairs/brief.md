# Brief: gate-repairs

## What
Every gate phase that declares `repairs_with` writes one repairs file for its own run when it reaches a terminal verdict, in the envelope the batch-lane repair command reads. The file lists exactly the repairable failed units, is empty only on acceptance, and is never written on HALT. The repair command consumes a repairs file only when it matches the gate run it is told about, so a stale file can never start a repair or count as acceptance. The orchestrator and finalize instructions describe three separate signals: file presence is coverage, the worker log is outcome, the gate is acceptance.

## Why
parallel.md:170-174 says gates emit repairs, but only rendered-variant-review writes a repairs file, and it writes it before its summary (test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md:107-139). parallel.md:83,96,206 and write-content/subroutines/finalize/sync-manifest.md:19,39 tell the orchestrator an existing file means complete, so a partial page from a failed worker is skipped forever.

## Done-criteria
1. Each gate route in the design.md mapping table writes `repairs.json` in its declared output directory at a terminal verdict. The declared path appears in each gate's handoff contract.
2. The envelope is the one in batch-lane-module design.md "CLI and data contract", plus `gate_handoff_id`. Each entry's `kind` is the mapped kind from the table.
3. (B) A finding with no mapped kind is never written as a repair and never yields `repairs: []`. The gate verdict is blocked with the finding named, and no repairs file is written. A test covers one unmappable finding.
4. rendered-variant-review writes repairs after its verdict and summary, not before.
5. test-content-quality maps its per-file violations (content-quality-core.ts:92,161) to unit ids through `manifest_path`.
6. (B) `batch-lane.ts repair` takes the gate handoff path of the run the orchestrator just completed as one added argument. It refuses, with a named code, when the envelope's `gate_handoff_id` differs from that handoff's id, when that handoff's log is missing, or when the log ended in HALT. A test covers an old failed round whose own log is complete and valid, run against a newer gate handoff.
7. (B) Adapter tests per route use recorded structured findings, labeled as adapter tests: a failing fixture yields an envelope naming exactly the failed unit, a passing fixture yields `repairs: []`, a HALT yields no new file, and a failed unit whose output file exists is still listed.
8. (B) Real invocation: script-backed routes (content-quality-check) run their script on fixture deliverables. Agent and browser routes (content-writing-verify, development-foundation-verify, development-render-verify, rendered-variant-review, composition-maps-impeccable-audit) each run once as a real subscription dispatch on a fixture with one seeded fault, and the produced `repairs.json` is kept. The report lists each command and artifact path. Adapter tests do not claim to prove model judgment.
9. parallel.md:83,96,170-174,206 and write-content/subroutines/finalize/sync-manifest.md:19,39 state the three signals, and none says an existing file means accepted.
10. (B) `batch-lane.ts repair` and phase-advance's `repairs_with` close both read the envelope through `parseRepairsEnvelope`. Tests: an envelope with an extra top-level object key is accepted by both and the key is byte-identical afterwards, for a failed envelope and for `repairs: []`. A non-array `repairs`, a missing `gate_handoff_id` and an entry missing `kind` are each rejected with the field named.
11. `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Needs
- A logged-in Claude Code subscription for criterion 8. No API key and no env value.
