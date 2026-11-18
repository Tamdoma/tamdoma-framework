# Proposed final shape: state-field-fixes (A's pick 1a 2a 3a 4a 5a, round 1)

Changes against the merged notes are marked [corrected] with the rebuttal that drove them.

## Q1 · #631 (leaf anchor-peer-charge)

- Delete the `peerCapacity` subtractions in `poolLeft`, `brandedLeft` and `partialLeft` of `assignSiteAnchors`; tokens are plain deficits.
- [corrected, C over D,E] Keep `peerCapacity.home === 0` in the "partial_match needs a home site" halt: it halts only when the network has no home site at all.
- [corrected, B,C,D,E] Keep the existing rank and footer halts for a type that live peers already exhausted; home sites keep cycling as today. The halt text names the recovery: change `anchor_distribution` or the affected set (D).
- Rewrite the test that pins the double charge to assert counts and valid placement; edit the function comment and `anchor-allocation.md` in the same diff.

## Q2 · #634 (leaf finalize-single-writer)

- Remove finalize's recovery assembly block.
- A `write-satellite-batch` page unit closes complete only when its evidence carries a `generation` stamp whose `body_sha256` matches the body; the shared body-hash helper lives under `.claude/skills/_shared/libraries/` so `unit-outcomes.ts` imports no write-satellite-content module [corrected, C].
- [corrected, B,C] The unit's manifest `evidence_path` and page path always enter `artifact_revision`, whatever the worker's log lists.
- Dilutor-choice units and chrome or display repairs are exempt.
- [corrected, C,D withdrew F3] Finalize refuses before publishing when `unfinishedUnits` reports any keep-set unit, naming the units and a recovery route that exists at the leaf's base (Open for the plan: which route; the leaf's test proves it).
- Kept against E's dissent (refresh in finalize): one writer per recorded file.

## Q3 · #649 (leaf family-route-unit)

- One unit per template family whose `path` is the family's route file; custom and secondary pages unchanged.
- [corrected, C,E] Prep writes schema facts to a data file (`src/data/shared/schema-facts.json`, `src/offers/<slug>/data/` for offers) and emits only `schema_facts_path`; the batch lane reads either inline `schema_facts` or `schema_facts_path` so published manifests keep working.
- [corrected, C] The worker never Reads the facts file; the route imports it at build time.
- [corrected, C over E] No solo-family batching rule; fit decides.
- [corrected, B] Proof: a synthetic mixed site whose resolved membership is compared with emitted URLs and bindings per member id; a one-member fact change appears in the built page without re-dispatching the family; render coverage and repair map member ids to the family unit.

## Q4 · #652 (leaf unit-dispatch-signal)

- [corrected, B,D,E] One exported predicate: the handoff's `work.items` is a non-empty array. Used by `skill-completion.ts` and both reads in `verification-gates.ts`.
- [corrected, B] Delete the `parallel.md` warning sentence only with a test where a review handoff carrying `inputs.unit_ids` and a manifest writes and reads no store, beside a real single-item attempt that still records.
- Proof includes non-batch completion beside an existing store.

## Q5 · #673 (leaf absolute-handoff-path)

- An absolute path under `repoRoot()` or `rootSpecDir()` on a directory boundary resolves to itself, then the existing realpath containment applies; `/seo/...` and `/.spec/...` unchanged.
- [corrected, D,E] Resolver only: no `claimSlotDispatch` normalization, no nearest-ancestor walk; B's admission-only alternative dropped (C: `emitHandoffs` prints absolute paths).
- Tests: three spellings, sibling-root prefix, symlink escape, spec-root override.
- Retire the LESSONS.md line for learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md with an `Applied` line in the same diff.

## Split

Five independent leaves in one issue, no blocked-by; merge order only for the shared `unit-outcomes.ts` file.
