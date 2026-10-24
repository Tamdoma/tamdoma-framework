# Implementation notes (2026-10-23, slot A)

Constraints discovered while implementing; each refines a plan decision without changing a locked one.

- N1. Session tier checks: design/review launches invoke a pool slot (`meta-batch-slot-N`), so `checkChildTier` expects the *dispatched child skill's* pinned tier — the same pin the slot group shares (`claude-opus-5-5/medium`); display-copy launches invoke `write-satellite-content` directly and check `claude-sonnet-5-5/high` (mirrors `runDesignPhase` jobFor/runBatchChunk wiring).
- N2. Seeded `photos.json` shape is `{_schema_version:"1.0.0", entries:[], _content_hashes:{}}` — exactly what `photo-gate --reply skip` produces; absence is also legal but the file removes ambiguity for the model design step.
- N3. Seeded `ledger.json` is a runtime-generated 4-site ledger trimmed to the two seed sites, with `config_hash` recomputed as `sha256(stableJsonForHash(trimmedConfig))` (init.ts:128 formula).
- N4. The paid run (U4) executes on the lane by A itself, not a worker: it consumes lane state (command + seed + lib), writes recordings into the worktree, and the grant forbids a rerun; delegation buys nothing.
- N5. `record-design-step` is invoked for every stage handoff including the planted unit (step `design`, site `site-2`) so the ledger's step log is uniform; the planted unit's outcome record goes through `evaluateAttempt` per D7, with `advanceOrdinary` as the fallback if outcome recording cannot satisfy the manifest close.
- N6. The two-site config's `sites[]` order is `[site-2, site-1]` (D3) and its `site_type_distribution` is trimmed to `{partner_business:1, review_or_comparison:1}`; `network_dilutor_ledger_path` is rewritten to the seed's network id.
- N7. Recorded sessions keep `transcript.jsonl` per the record-satellite-write-stage precedent (R5 in plan); `meta.json` adds `round`/`wave` and `session_ids` per stage.
- N8. Spine `chain-*` steps sit after `network-rendered-review`; `compareRuns` relSet is scoped to `seo/satellite-network/<NETWORK_ID>` so chain artifacts never enter the byte-compare (D9).
