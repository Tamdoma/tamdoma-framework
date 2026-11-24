# Brief: unit-complete-by-own-content

## What

One shared function in `_shared/libraries` holds the page-evidence checks `verify-network.ts` makes inline: the evidence parses against `page-evidence.schema.json`, its `slug` equals the unit's slug (which can carry a path), `generation` is present, and `generation.body_sha256` and `anchor_judgments_body_sha256` equal the sha256 of the page body at the unit `path`. `unit-outcomes.ts` `domainCheck` calls it for write-satellite-batch page units (not `dilutor_choice`, `chrome`, `display`); a failing unit records `unresolved`. The evaluator always hashes the manifest unit's `evidence_path`, whatever the worker's log lists. `finalize-network.ts` `EVIDENCE_UNSTAMPED` keeps its code, place and recovery groups and calls the shared function in place of its presence test; `verify-network.ts` calls it in place of its inline checks. `finding-records.ts` `generation_missing` remedy says rerun `assemble-page.ts`. Test seeds that put dummy evidence on satellite page units seed a computed valid file (B).

## Why

#800: a parallel worker's shell loop overwrote another batch's six evidence files with placeholders before that batch recorded. The record hashes whatever is on disk and `domainCheck` asks only "exists, non-empty", so the placeholders were recorded `complete`; the only content check, at finalize after every batch was paid, tests presence of `generation` only. Checking content where completion is recorded makes status follow content, not worker order.

## Done-criteria

1. A placeholder written over a running batch's unit evidence before the batch records leaves that unit's manifest row `pending` after `batch-lane.ts sync`. (B) Proof: own test, failing before the change.
2. The same overwrite after the batch recorded reads `pending`. Proof: own test.
3. Untouched units of both batches stay `complete`. Proof: own test.
4. Finalize halts `EVIDENCE_UNSTAMPED` and verify refuses a stamped evidence whose hash belongs to another body, and a correctly assembled unit passes both. Proof: own tests.
5. Recorded fixture roots that reach the new call sites keep their recorded evidence, and no paid recording changes. Proof: the diff. (B)
