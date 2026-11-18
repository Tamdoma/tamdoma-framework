# Proposed final shape: state-field-fixes (A's pick 1a 2a 3a 4a 5a, round 3)

Round 3 marks changes from the round-2 checks as [r3, slots]. Round 2 marked changes from the round-1 checks as [r2, slots]. Unmarked or [corrected] lines passed round 1.

Changes against the merged notes are marked [corrected] with the rebuttal that drove them.

## Q1 · #631 (leaf anchor-peer-charge)

- Delete the `peerCapacity` subtractions in `poolLeft`, `brandedLeft` and `partialLeft` of `assignSiteAnchors`; tokens are plain deficits.
- [corrected, C over D,E] Keep `peerCapacity.home === 0` in the "partial_match needs a home site" halt: it halts only when the network has no home site at all.
- [corrected, B,C,D,E] Keep the existing rank and footer halts for a type that live peers already exhausted; home sites keep cycling as today. The halt text names the recovery: change `anchor_distribution` or the affected set (D).
- Rewrite the test that pins the double charge to assert counts and valid placement; edit the function comment and `anchor-allocation.md` in the same diff.

## Q2 · #634 (leaf finalize-single-writer)

- Remove finalize's recovery assembly block.
- A `write-satellite-batch` page unit closes complete only when its evidence carries a `generation` stamp whose `body_sha256` matches the body.
- [r2, D,E,C] The stamp digest is `sha256(parseMarkdownDocument(file).body)`, not raw file bytes. One export under `.claude/skills/_shared/libraries/` owns that parse plus hash, and the stamp writer (`assemble-page.ts`), finalize (`hashOf`) and the completion check all call it (standing design: writer and checker share one rule). The pure frontmatter/body split moves with it; `parseMarkdownDocument` in `content-weaver-contract.ts` re-exports or calls it, so no second parser and `unit-outcomes.ts` imports no write-satellite-content module. First test: the stamp `assemble-page.ts` writes equals the export's digest of the written page.
- [corrected, B,C; r3, C,D,E] The unit's page path and `evidence_path` always enter `artifact_revision`, whatever the worker's log lists. Both come from the request manifest unit, the evaluator's only identity authority (#429/#439; `unitPathOf`, `unit-path-authority.test.ts` T4 stay green), never from `work.items[]`. Repair attempts reach that unit through the existing `requestManifestFor` (`request_manifest_path`); the leaf's first test runs a `write-satellite-batch` repair attempt and shows its page and evidence paths hashed. A repairs envelope without `request_manifest_path` is fixed at its producer, not by a second reader.
- [r3, D] An unparseable page or evidence file (no frontmatter, bad JSON) fails that unit's check (`ok: false`, path in `missing`, the `rendered-review` shape), never a throw that fails the whole attempt. Broken-case test: a page with no frontmatter beside a good unit in one attempt; the good unit records complete.
- Dilutor-choice units and chrome or display repairs are exempt.
- [corrected, C,D withdrew F3; r2, E] Finalize refuses before publishing, with one named halt, when any keep-set unit is unfinished per `unfinishedUnits` or its evidence stamp is missing or does not match the shared digest. The second case covers units recorded complete before this leaf landed (a consumer updated between content-writing and finalize); without it finalize dies in `validateManifest` as `MANIFEST_SCHEMA_INVALID`. The halt names the slugs and the recovery: re-enter content-writing and re-dispatch them with `batch-lane.ts rewrite`. [r3, C] `content-writing` is not in `entry_phases` of `satellite-network-v2.md` (`ENTRY_PHASE_NOT_DECLARED`); the leaf adds it there. The leaf's test runs that route on the fixture to green.
- [r2, C] Pitfall: the 15 `writeContentManifest` fixtures in `finalize-network.test.ts` seed no `unit-outcomes.json`; a shared test helper seeds matching records.
- Kept against E's dissent (refresh in finalize): one writer per recorded file.

## Q3 · #649 (leaf family-route-unit)

- One unit per template family whose `path` is the family's route file; custom and secondary pages unchanged.
- [corrected, C,E] Prep writes schema facts to a data file (`src/data/shared/schema-facts.json`, `src/offers/<slug>/data/` for offers) and emits only `schema_facts_path`; the batch lane reads either inline `schema_facts` or `schema_facts_path` so published manifests keep working.
- [corrected, C] The worker never Reads the facts file; the route imports it at build time.
- [corrected, C over E] No solo-family batching rule; fit decides.
- [corrected, B] Proof: a synthetic mixed site whose resolved membership is compared with emitted URLs and bindings per member id; a one-member fact change appears in the built page without re-dispatching the family; render coverage and repair map member ids to the family unit.

## Q4 · #652 (leaf unit-dispatch-signal)

- [corrected, B,D,E; r2, B] One exported predicate: the handoff's `work.items` is a non-empty array and `inputs.manifest_path` is a string. The outcome-spine `stage-7/worker-handoff.json` (items, no manifest) stays the no-manifest control.
- [r2, D] Users: `skill-completion.ts`, the evaluator reads in `verification-gates.ts`, and `manifestDirForRecords` in `advance-phase.ts`, which today picks any record's `manifest_path` as the evaluator directory at phase close. [r3, B] Also `checkManifestRule` in `advance-phase.ts`: a review record carrying `inputs.unit_ids` and a domain manifest is not compared as a unit manifest, and stays in the unfinished and failed-dispatch checks. Proof: a completed review with a domain manifest does not block a covered batch, and a second genuine batch naming a different manifest still does.
- [r2, B] In `problemRecordContext` the predicate gates only the outcome-store lookup; the manifest fingerprint stays for every record, and the non-batch test tells the two apart.
- [corrected, B] Delete the `parallel.md` warning sentence only with a test where a review handoff carrying `inputs.unit_ids` and a manifest writes and reads no store, beside a real single-item attempt that still records.
- Proof includes non-batch completion beside an existing store.

## Q5 · #673 (leaf absolute-handoff-path)

- [r2, C,D,E] An absolute path under `repoRoot()` or `rootSpecDir()` on a directory boundary resolves to itself, then realpath containment checks the root that matched (today it checks `repoRoot()` only, which would reject every spec-root-override path). `/seo/...` and `/.spec/...` unchanged.
- [r2, C] An OS-absolute path outside both roots still falls to the leading-slash join and resolves to a file that does not exist; the sibling-root and symlink tests assert `parseHandoffFile` returns null, not a `resolveRepoPath` value.
- [corrected, D,E] Resolver only: no `claimSlotDispatch` normalization, no nearest-ancestor walk; B's admission-only alternative dropped (C: `emitHandoffs` prints absolute paths).
- Tests: three spellings, sibling-root prefix, symlink escape, spec-root override.
- Retire the LESSONS.md line for learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md with an `Applied` line in the same diff.

## Split

Five independent leaves in one issue, no blocked-by; merge order only for the shared `unit-outcomes.ts` file.
