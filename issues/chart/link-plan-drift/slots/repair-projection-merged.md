# repair-projection: merged notes (A, B) 2026-11-08

Sources: slots/repair-projection-A.md, slots/repair-projection-B.md.

## Options

- One projection plus producer validation (A,B). Extract prep's clientLinkFor into a pure helper in `scripts/content-weaver-contract.ts`, already imported by prep, verify and assembly (B; A had proposed a new module, withdrawn). It builds a fresh writer link (url, anchor_type, anchor_text, position 'body') or none for absent/footer. Prep uses it; verify-network repairBrief removes any copied `client_link` and overlays the projection for every page-style repair (copied prep base and synthesized no-prep base, all page kinds, not only topn_list); choice envelopes and display/chrome contexts carry none (B surfaces S1-S5). verify-network validates every composed page-style repair brief (after overlays and refreshed update blocks, before write or dispatch) against `data/page-brief.schema.json`, halting through the existing verifier halt path with a named code (e.g. `VERIFY_REPAIR_BRIEF_SCHEMA_INVALID`), site, slug, repair path and schema errors; assembly keeps its own check (A,B). Display/chrome contexts are not page envelopes and are not validated with that schema (B O4). Cost: one shared helper, one validation per page repair (A,B).
- Strip at the topn copy site only (rejected A,B): misses copied and synthesized non-topn bases; next planner field repeats #572.
- Widen the schema or strip upstream (rejected A,B): different consumer shapes; brief-plan-projection rejected both.
- Validate only at assembly (rejected A,B): a paid worker finds the producer bug; invited the prep substitution.
- Rebuild from fresh prep or fall back to prep (rejected B): loses repair context.

## Evidence

- verify-network.ts repairBrief assigns the whole `planRow.client_link` in the topn branch only; repair payloads go to atomicWrite without validation, outside the halt-catching block (A,B).
- prepare-briefs.ts clientLinkFor builds four fields; prep validates the whole brief (A,B).
- link-allocator.ts writes body_link_planning; schema client_link additionalProperties false (A,B). Charting proof P1: four-field link valid, with body_link_planning invalid (additionalProperties) (A, run 2026-11-08).
- content-weaver-contract.ts owns the writer ClientLink type and is imported by all three scripts (B).
- Synthesized bases copy the full persona editorial_identity while prep projects five fields (B R2).
- Existing verify tests call real assembly on emitted repairSpecAbs paths (B F7).

## Pitfalls and removers

- Stale copied link or missing synthesized home link (B R1): overlay for every page repair before either return.
- Validation exposes other illegitimate fields in synthesized envelopes (B R2, Q1): every emitted page-style base must pass; minimal projection fixes for those fields (identity), no schema weakening; tested with real persona-shaped identity.
- Validation on a pre-overlay base or outside the halt path (B R3): validate the final payload, route through the existing halt before dispatch.
- Proof bound to the emitted spec_path through real assemble-page (B R4, R5, P1-P3).

## Where slots differ

- Batch instruction. B: add one line to write-satellite-batch telling workers a brief-schema error fails the unit and never to substitute a prep brief. A: producer validation means no schema-invalid repair brief reaches a worker, so the instruction guards a case that can no longer occur; no checked-in fallback exists to delete (B F6 agrees).

## Open questions

- None beyond the difference.
