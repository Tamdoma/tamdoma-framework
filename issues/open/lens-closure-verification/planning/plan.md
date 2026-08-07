# Planning Brief

Imported seed: `issues/open/lens-closure-verification.md`

## User Intent Snapshot

- `Requested change`: Make the Lens closure path refuse to resolve an annotation unless the claimed edit is verifiably present in the deliverable, instead of accepting the applied-annotations manifest's own description as proof.
- `Outcome sought`: A resolve for an `applied_design` / `applied_content` disposition fails and leaves the annotation unresolved when the claimed edit is not present; it succeeds when the edit is present; the closure audit reports "resolved but not substantiated" as its own category.
- `Why this matters now`: A client received annotations marked `resolved` while the described website changes were absent from the live pages. "Resolved" is a promise to the client; today nothing enforces it. The gap is in the shared closure contract, so it reproduces on every project.
- `Constraints and exclusions`: Verification-only — no subjective quality judgement of the edit. Systemic only — the specific project's content remediation (stale price, missing redirect, mis-targeted copy) is out of scope. Distinct from the three `dev-lens-connector` contract defects seeded at `issues/open/unsatisfiable-skill-contracts.md`. Existing well-formedness guarantees of the manifest and the resolve/audit command surface must be preserved.
- `Decision trigger`: Planning has settled the substance-check placement, the per-entry evidence shape, the deliverable surface, the fingerprint contract, and the fingerprint recipe's import boundary. `## Decision` is complete and awaits planning approval.

## Scope

In scope — the shared closure-authorization and closure-audit contract of the Lens integration:

- `integrations/lens/closure-proof.ts` — the `applied-annotations-v1` parser, `authorizeClosure`, `buildAuditClosureProofIndex`, and the typed `LensClosureProofError` codes.
- `integrations/lens/commands/resolve.ts` and `integrations/lens/commands/closure-proof-input.ts` — the single-id resolve command boundary and its manifest loader.
- `integrations/lens/commands/verify-closures.ts` — the read-only resolved-vs-manifest audit and its `verify-closures.latest.json` payload shape.
- The `applied-annotations-v1` manifest contract, gaining additive optional per-entry evidence without a `$schema` change.
- `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` — the connector-lane rule that must cross-check every new path flag.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` and the connector leaves `.../connectors/resolve.md` and `.../connectors/verify-closures.md`.
- The two producers that write the manifest: `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` and `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`.
- `.claude/skills/_shared/libraries/annotation-fingerprint/index.ts` and its pinned executable owner `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`, only insofar as D11 requires.
- Test and fixture surfaces: `integrations/tests/lens-closure-proof.test.ts`, `integrations/tests/lens-verify-closures.test.ts`, `.claude/hooks/tests/test-integration-write-non-canonical.ts`, and `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json`.

## Non-Goals

- Any quality, sufficiency, or copy judgement of an applied edit.
- Completeness. Proving that an edit reached every surface it arguably should have is explicitly excluded; see `## Acceptance Criteria` and D12.
- The exposing project's own content corrections.
- The `dev-lens-connector` doctor/self-log/shipped-fixture defects seeded separately.
- Changing Lens API transport, auth, review-link, upload, or host-registration behavior.
- Relaxing any existing shape check (id in latest round, applied disposition, required descriptive field, duplicate-id and duplicate-round rejection).
- Any `$schema` version bump.

## Deliverables

- A per-entry replacement assertion in the manifest and a deterministic check of it inside `authorizeClosure`, gating every applied-disposition resolve.
- A parse-time format contract for `fingerprint` / `previous_fingerprint`, plus a snapshot-based recomputation contingent on D11.
- A four-way `verify-closures` partition that separates substantiated, unsubstantiated, unverifiable-legacy, and unproven-by-this-manifest.
- Path-containment validation for every manifest-supplied path the closure path opens.
- Connector-lane enforcement extended to the new path flags.
- Producer obligations updated in both producers, with the anchorless-design-edit consequence stated.
- Fixture regeneration and regression tests covering the failing and passing paths.

## Inputs Reviewed

- `issues/open/lens-closure-verification.md` — the imported seed.
- `planning/a.md` and `planning/b.md` — both independent positions and both round-1 rebuttals.
- The live closure path, both producers, both connector leaves, the shared fingerprint library, the connector-lane enforcement rule, and the shipped manifest fixture; enumerated in `## Grounding Anchors`.

## Findings

1. **The seed's diagnosis is confirmed.** `authorizeClosure` finds the annotation in the highest-numbered round, checks the disposition, and returns a proof reference assembled from fields copied out of that same entry (`integrations/lens/closure-proof.ts`). No deliverable state can contradict it. `verify-closures` partitions by manifest membership alone (`integrations/lens/commands/verify-closures.ts`).

2. **The deeper cause is an unenforced prose obligation, not a missing idea.** `apply-site-annotations.md` Step 4 already instructs the producer to "Confirm the built routes corresponding to every applied entry contain the intended change" before appending proof. Nothing enforces it and it leaves no machine-checkable residue. Any repair that adds a second prose obligation reproduces the failure; the gate must be code on the only path a resolve can take.

3. **The manifest cannot express a per-entry claim today.** `base_file`, `page_scope`, and `touched_files` are round-scoped fields on `AppliedAnnotationsRound`; per-entry fields are only `id`, `fingerprint`, `disposition`, `reason`, `previous_fingerprint`, `applied_text`, `section_ids` (`integrations/lens/closure-proof.ts`).

4. **A whole-file digest cannot carry a per-entry claim.** Both producers append the manifest round after all edits complete — `whole-skill-mockup-refine.md` writes design edits in Step 6 and content edits in Step 7 and appends in Step 8; `apply-site-annotations.md` appends "only after Step 4 succeeds." Digests are therefore post-round and identical for every entry naming the same file. Since the mockup producer writes every applied edit into one `final.html`, a round where four of five entries landed passes the changed-check on all five.

5. **A presence-only anchor is not a change proof.** "This string is in the file" is satisfied by a string that was already there. The producers hold the missing half: `whole-skill-mockup-refine.md` Step 2 normalizes each annotation into a record carrying the resolved locator (text quote or exact/prefix/suffix; element selector, xpath, attrs, or old content), and Step 7 derives one accepted replacement from a located original.

6. **`applied_text` is the replacement string, not a description.** `whole-skill-mockup-refine.md` Step 8 defines it verbatim as `"[required for applied_content: the one shared replacement string]"`, and Step 7's one-shared-string parity rule requires that same string in both the HTML and the writer deliverable. The shipped fixture's `"Refined headline"` violates its own producer contract, exactly as `"aa11"` violates the pinned fingerprint recipe (`.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json`).

7. **`fingerprint` already has a pinned meaning.** It is the SHA-256 over canonical `{comment, targetType, target}` (`.claude/skills/_shared/libraries/annotation-fingerprint/index.ts`), and `whole-skill-mockup-refine.md` Step 4 depends on it: identical fingerprint is `already_applied`, changed fingerprint is `needs_operator` and never re-applied. The defect is that closure never checks it, and that the parser accepts any non-empty string.

8. **Re-fetching the annotation at resolve checks the wrong timeline.** Comparing the manifest against the comment *as it currently reads* fails a correct edit when a client edits their comment afterwards, with no remedy — the edit is already applied. The framework already assigns changed-fingerprint handling to the producer's re-entry diff against the durable snapshot. Recomputation belongs against that snapshot, offline.

9. **The integration boundary can absorb the file reads, but the trust model changes.** `closure-proof-input.ts` already does `fs.readFile` and owns typed read failures, so the pure-parser / boundary-I/O split needs no new layer. What is new is reading paths *taken from the manifest* rather than one operator-supplied flag. `touched_files` is parsed by `parseStringArray` only — no relative, `..`, or absolute-path validation — so containment must be asserted on the resolved path against the resolved deliverable root, never delegated to a subset relation over unvalidated strings.

10. **New path flags land unguarded on a guarded command.** `validateResolveManifest` cross-checks only `--applied-annotations` against `handoff.inputs.applied_annotations_path` (`.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts`). Any flag added to `resolve` without a matching handoff assertion is unpoliced.

11. **`integrations/` imports nothing from `.claude/`.** A scan of `integrations/**/*.ts` for `.claude/` returns exactly one hit — a string literal in `integrations/verify.ts` asserting integration code does not live under `.claude/`. `README.md` frames `.claude/` as engine and `integrations/` as external bridge. The sole executable importer of the fingerprint library is `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts:9`, which `whole-skill-mockup-refine.md` Step 2 pins in prose as "the executable owner of this recipe." `.claude/shared/` holds design assets, not shared code, so no neutral code-sharing location exists today.

12. **Substantiation is not completeness.** A check of the form "the claimed edit is present where the entry says it landed" catches the mis-targeted-page and skipped-edit cases. It does not catch a "site-wide" edit that landed on the pages it named while never naming a class of pages it should have. This is locked out of scope, and both consultant checklists read as if the resolve gate closed the motivating failure; it does not.

## Judge Synthesis

Both slots converged on placement and rejected the connector-leaf gate for the same reason. The mechanism debate resolved cleanly: slot B conceded whole-file digests unconditionally after identifying, correctly, that the fatal property is granularity rather than slot A's originally stated unsatisfiability. Slot A conceded that `applied_text` is the producer's replacement string, not a description — slot B's citation of Step 8 is verbatim and verified, and slot A's fixture-based reasoning was routing around fixture rot its own checklist already scheduled for repair. Slot A withdrew the live-GET fingerprint check in favour of slot B's offline snapshot recomputation before slot B argued for it independently.

Two crossings needed a judge rather than a further round. First, on anchorless design edits the slots swapped positions: slot A withdrew `needs_operator` in favour of a digest fallback labelled honestly, while slot B adopted `needs_operator` from slot A's earlier position. Finding 4 decides it — the digest fallback is round-granular on the mockup subject, so it would authorize resolve for a design edit that never landed, which is the defect this issue exists to remove. But neither slot noticed that most design edits *are* anchorable: `whole-skill-mockup-refine.md` Step 2 already normalizes the element selector, attributes, and old content, and a class swap, token change, or image swap produces a literal source change the producer knows exactly. So the honest rule is narrower and cheaper than either slot proposed, and D3 records it.

Second, slot B's presence-versus-change objection defeats slot A's anchor as originally written, and slot B's fix — require the removal assertion wherever a pre-edit locator exists — costs the producers nothing. D2 adopts the pairing.

One decision does not resolve on evidence and is escalated: where the shared fingerprint recipe may be imported from. Finding 11 makes every option structural, and the operator locked the criterion that `fingerprint` become actually checked, so no slot may quietly trade it away.

## Decision

**D1 — Gate inside `authorizeClosure`; keep `closure-proof.ts` free of `node:fs`.**
The substance check is a pure function taking the manifest entry plus observed deliverable content, called from `authorizeClosure`. All file resolution, containment validation, and reading happen in `closure-proof-input.ts`, which already owns command-boundary I/O and typed read failures. The connector-leaf pre-dispatch gate is rejected: it is prose, and Finding 2 is prose failing.

**D2 — Per-entry evidence is a replacement assertion.**
Add one optional per-entry field:

```
edit_evidence: {
  paths: string[];     // deliverable-relative; each a member of the round's touched_files
  present: string[];   // each literal must occur in at least one listed path
  absent: string[];    // each literal must occur in none of the listed paths
}
```

`present` is matched in *at least one* path, not all, because one shared replacement string appears escaped in HTML and raw in the writer deliverable. `absent` is matched against *all* paths, so the removal assertion still bites on whichever surface carries the raw form. An empty `present` array is rejected at parse: an anchor that asserts nothing is worse than an absent one.

Whole-file digests are rejected as the substance check per Finding 4. They are not carried as a secondary signal either: a post-round digest cannot survive a later round editing the same file, and `buildAuditClosureProofIndex` keeps entries from every round, so it would turn the audit permanently red on normal multi-round work.

**D3 — `absent` is required wherever a pre-edit locator exists; the residual anchorless case is `needs_operator`.**
- `applied_content`: `present` must be non-empty and must contain `applied_text` verbatim; `absent` must carry the replaced original. The two fields cross-check, and a producer cannot describe one edit and anchor another.
- `applied_design`: the producer derives `present` and `absent` from the literal source change it made — the new and old class, attribute value, token, or asset URL, all available from the Step 2 normalized locator record.
- An applied entry for which no literal anchor is derivable is not resolvable. Its correct disposition is `needs_operator`. This is a behavioral change: such an edit stops auto-resolving.

**D4 — `fingerprint` keeps its annotation-identity meaning and gains a parse-time format contract.**
`fingerprint` and `previous_fingerprint` must match `/^[0-9a-f]{64}$/`. This is unconditional, offline, needs no cross-tree dependency, and lands independently of D11.

**D5 — Fingerprint recomputation is against the durable pull snapshot, not a live fetch.**
`resolve` accepts the durable byte-identical snapshot the producer consumed and recomputes the fingerprint from it. A live re-fetch is rejected per Finding 8. The snapshot must be the durable artifact, never a mutable `.latest`. Unblocked by D11.

**D6 — Path containment is asserted on resolved paths.**
Parse-time: reject absolute paths, `..` segments, and backslashes in `edit_evidence.paths`; require membership in the round's `touched_files`. Resolve-time: after `path.resolve`, re-assert the result is contained by the resolved deliverable root, and refuse symlink escapes. The `touched_files` subset relation is a manifest-consistency check, never the containment guarantee (Finding 9).

**D7 — The audit reports four states.**
- `resolvedWithSubstantiatedProof` — evidence present, every assertion passes.
- `resolvedWithUnsubstantiatedProof` — evidence present, an assertion fails. The seed's headline category.
- `resolvedWithUnverifiableProof` — applied entry predates the evidence contract. A legacy round is not a lie and must not be reported as clean.
- `resolvedWithoutSuppliedProof` — unchanged existing meaning.

Each carries its own `meaning` string, asserted byte-exactly in `integrations/tests/lens-verify-closures.test.ts` so the wording cannot drift.

**D8 — Four new typed error codes.**
`LENS_CLOSURE_EVIDENCE_MISSING`, `LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT`, `LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT`, and `LENS_CLOSURE_EVIDENCE_UNREADABLE`. Each has a distinct operator remedy; collapsing them into `LENS_CLOSURE_PROOF_MISMATCH` would make the failure unactionable.

**D9 — Plumbing, with enforcement extended in the same change.**
`resolve` and `verify-closures` gain `--deliverable-dir`; `resolve` additionally gains the snapshot path flag when D11 permits D5. Both connector leaves forward `deliverable_dir`, closing the standing gap where the leaves require the input and never pass it. New required inputs land in `lens-connector-handoff.schema.json`. `validateResolveManifest` cross-checks every new path flag against its handoff input (Finding 10).

**D10 — Migration: additive at parse, required at authorization.**
`$schema` stays `applied-annotations-v1`. `edit_evidence` parses as optional so manifests on disk stay readable and auditable; `authorizeClosure` requires it for applied dispositions, so old rounds cannot authorize a new resolve. The parser cannot know which rounds are new, so enforcement must sit in authorization, not in parsing.

**D11 — Relocate the fingerprint library to a location both trees may import.**
Operator decision, 2026-08-07. `integrations/lens/` must not import from `.claude/`, and the recomputation criterion is not surrendered. `annotationFingerprint` moves out of `.claude/skills/_shared/libraries/` to a repo-level shared-code location, and both trees import it by relative path.

Four constraints bind the move, and implementation planning selects the exact path against them:

- The pinned-owner prose in `whole-skill-mockup-refine.md` Step 2, which names `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts` as "the executable owner of this recipe," moves in the same change. Relocating the library without moving the pin violates the pinned-recipe rule the repair exists to honour.
- `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts:9` is the only executable importer; its import updates in the same change.
- `apply-site-annotations.md` Step 1 cites the library by path in prose; that citation updates too.
- `tsconfig.skills.json` includes only `.claude/skills/**/*.ts`, and no tsconfig covers `integrations/**/*.ts` at all. Moving the library out of `.claude/skills/` drops it from type-checking unless the new location is added to a config's `include`. Implementation planning must state which config covers the new path.

`.claude/shared/` is not the destination: it holds design assets — `background-patterns/`, `logo-templates/`, `section-catalogs/` — not shared code.

**D12 — The completeness gap is recorded in the acceptance criteria, not only the addendum log.**
The check substantiates the claim as written. It does not prove the claim was scoped correctly.

**D13 — Served-surface reporting.**
For built-site rounds the served page is fetched and the result reported in the resolve payload and the audit; it never blocks. Where local-versus-served comparison is wanted, reuse `.claude/skills/_shared/libraries/meta-slice/index.js` `extractMetaSlice`, which `connectors/open-site-round.md` step 2 pins with an explicit prohibition on a second HTML parser.

## Open Decisions

None. D11 was resolved by operator choice on 2026-08-07; every decision D1-D13 is active.

## Dependencies

- D5 depends on D11's relocation landing first.
- D9's enforcement-rule extension must land in the same change as the flags it guards.
- D11's four constraints — prose pin, importer, prose citation, tsconfig coverage — land in one change; a partial move breaks either the pinned-recipe rule or type-checking.
- Fixture regeneration (W6) must precede the D4 format assertion, or every existing test breaks at once.
- Both producers must emit `edit_evidence` before D10's authorization requirement can be relied on for new rounds.

## Detailed Checklist

### W1 — Manifest contract and parser (`integrations/lens/closure-proof.ts`)

- [ ] Add optional `edit_evidence` to `AppliedAnnotationsEntry` with the D2 shape; `$schema` unchanged. `Basis: D2, D10` `Verify: bun test integrations/tests/lens-closure-proof.test.ts` parses a manifest with and without the field.
- [ ] Parse `edit_evidence` strictly using the existing `parseStringArray` / `requireNonEmptyString` helpers; reject an empty `present` array. `Basis: D2` `Verify: same command; a fixture with `present: []` throws `LENS_CLOSURE_PROOF_INVALID`.`
- [ ] Reject absolute paths, `..` segments, and backslashes in `edit_evidence.paths`; require membership in the enclosing round's `touched_files`. `Basis: D6` `Verify: same command; fixtures for `../../etc/passwd`, `/abs/path`, and a non-member path each throw.`
- [ ] Enforce `/^[0-9a-f]{64}$/` on `fingerprint` and `previous_fingerprint`. `Basis: D4` `Verify: same command; a fixture with `"aa11"` throws.`
- [ ] Extend `LensClosureProofErrorCode` with the four D8 codes. `Basis: D8` `Verify: same command asserts each code by value, not message substring.`
- [ ] Add the pure substance verifier taking the entry plus observed file contents; import no `node:fs` in this module. `Basis: D1` `Verify: bun run hooks:typecheck` plus a unit test that calls it with an in-memory content map.
- [ ] `authorizeClosure` requires `edit_evidence` for applied dispositions and calls the verifier before building the proof reference. `Basis: D1, D10` `Verify: bun test integrations/tests/lens-closure-proof.test.ts` — a legacy entry without evidence throws `LENS_CLOSURE_EVIDENCE_MISSING`.
- [ ] `ClosureProofReference` carries the verified paths so `resolve.json` records what was checked. `Basis: D1` `Verify: same command asserts the returned reference shape.`

### W2 — Boundary I/O (`integrations/lens/commands/closure-proof-input.ts`)

- [ ] Parse `--deliverable-dir` with the same `LENS_CLOSURE_PROOF_REQUIRED` shape already used for `--applied-annotations`. `Basis: D9` `Verify: bun test integrations/tests/lens-closure-proof.test.ts` — omitting the flag throws with the existing remediation text.
- [ ] Resolve each evidence path under the deliverable root, re-assert containment after `path.resolve`, refuse symlink escapes, read bytes into the observed-content map. `Basis: D6` `Verify: same command; a symlink pointing outside the root is refused before any read.`
- [ ] Route read failures through `LensClosureProofError` as `LENS_CLOSURE_EVIDENCE_UNREADABLE` with the command's existing remediation mapping. `Basis: D8` `Verify: same command with a missing evidence file asserts the code and the path.`
- [ ] Restrict literal matching to files whose bytes decode as valid UTF-8; no decodable evidence file is an explicit failure, never a silent pass. `Basis: D2, D8` `Verify: same command with an image evidence file on an `applied_content` entry asserts refusal.`

### W3 — Commands

- [ ] `resolve.ts`: accept `--deliverable-dir`, pass observed content to `authorizeClosure`, and fail before the PATCH. `Basis: D1, D9` `Verify: bun test integrations/tests/lens.test.ts` asserts no PATCH is issued on an evidence failure.
- [ ] `resolve.ts`: accept the durable snapshot path and recompute the fingerprint via the relocated library. `Basis: D5, D11` `Verify: bun test integrations/tests/lens-closure-proof.test.ts` — a manifest entry whose `fingerprint` does not match the snapshot recomputation throws `LENS_CLOSURE_PROOF_MISMATCH`, and a matching one authorizes.
- [ ] `verify-closures.ts`: accept `--deliverable-dir`, replace the two-way partition with the D7 four-way partition, and give each partition a `meaning` string. `Basis: D7, D9` `Verify: bun test integrations/tests/lens-verify-closures.test.ts` asserts all four partitions and the exact `meaning` bytes.
- [ ] Keep `verify-closures.latest.json` deterministic: stable partition order, annotations still sorted by id. `Basis: D7` `Verify: same command asserts byte-stable output across two runs.`

### W4 — Connector leaves and enforcement

- [ ] `connectors/resolve.md` Step 3: forward `deliverable_dir` in the dispatch line; document the four D8 halt codes and their remedies. `Basis: D9` `Verify: the dispatch line names every flag the command requires; inspect against `integrations/lens/commands/resolve.ts` argument parsing.`
- [ ] `connectors/verify-closures.md` Step 2: forward `deliverable_dir`; document the four partitions. `Basis: D7, D9` `Verify: same inspection against `verify-closures.ts`.`
- [ ] Add the new required inputs to `lens-connector-handoff.schema.json`. `Basis: D9` `Verify: bun run test:lens-connector`.
- [ ] `integration-write-non-canonical.ts`: cross-check `--deliverable-dir` (and the snapshot flag when D5 lands) against the matching handoff inputs. `Basis: D9` `Verify: bun test .claude/hooks/tests/test-integration-write-non-canonical.ts` with a mismatched-deliverable case asserting a block.

### W5 — Producers

- [ ] `apply-site-annotations.md`: emit `edit_evidence` per applied entry over Astro source owners only, never `dist/`; capture the pre-edit locator before applying. `Basis: D2, D3` `Verify: the subroutine's manifest example carries `edit_evidence` with both `present` and `absent`.`
- [ ] `apply-site-annotations.md` Step 4: replace the unenforced verification prose with the statement that `edit_evidence` is the machine-checked residue of that verification. `Basis: D1` `Verify: Step 4 no longer asserts an unenforceable confirmation.`
- [ ] `whole-skill-mockup-refine.md` Step 8: emit `edit_evidence` covering `final.html` and, for every `applied_content` entry, the writer deliverable; `present` must contain `applied_text` verbatim. `Basis: D2, D3` `Verify: the Step 8 round-block example shows both fields and the cross-check.`
- [ ] Both producers: state that an applied entry with no derivable literal anchor is `needs_operator`. `Basis: D3` `Verify: the sentence appears in both classification steps.`
- [ ] Correct `apply-site-annotations.md`'s entry-versus-round scope wording so `base_file` / `page_scope` / `touched_files` are described as round-scoped. `Basis: D2` `Verify: the wording matches `parseRound` in `integrations/lens/closure-proof.ts`.`

### W6 — Fixtures and tests, ordered first

- [ ] Regenerate `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json` with real 64-hex fingerprints, real `edit_evidence`, and an `applied_text` that is the actual replacement string. `Basis: D2, D3, D4` `Verify: bun run test:lens-connector` and `bun test integrations/tests/lens-closure-proof.test.ts`.
- [ ] Add a negative manifest fixture that parses cleanly and must fail authorization. `Basis: D1` `Verify: bun test integrations/tests/lens-closure-proof.test.ts`.
- [ ] Add a legacy fixture with no `edit_evidence`; assert it is unresolvable and lands in `resolvedWithUnverifiableProof`. `Basis: D7, D10` `Verify: bun test integrations/tests/lens-verify-closures.test.ts`.
- [ ] Add an escaping fixture whose `present` literal contains `&` and `"`, asserting the resolve succeeds via the writer deliverable. `Basis: D2` `Verify: bun test integrations/tests/lens-closure-proof.test.ts`.
- [ ] Re-run `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`. `Basis: D4` `Verify: bun run hooks:verify` green.

### W7 — Preservation

- [ ] Duplicate-id and duplicate-round rejection, latest-round-only resolve, the disposition enum, the `already_applied` re-entry diff, the changed-fingerprint `needs_operator` rule, the `--agent-acknowledged-write` gate, and connector-lane enforcement all still hold. `Basis: D10` `Verify: bun run hooks:verify` and the full `integrations/tests/` suite.
- [ ] A manifest with no `edit_evidence` still parses; only authorization refuses it. `Basis: D10` `Verify: bun test integrations/tests/lens-closure-proof.test.ts`.
- [ ] `.claude/docs/reference-index.md` rows for every changed surface updated in the same change, including the fingerprint library's new path. `Basis: D1, D7, D9, D11` `Verify: each changed file's index row describes its new behavior and no row points at a moved path.`

### W8 — Fingerprint library relocation (runs before W3's recomputation item)

- [ ] Select the repo-level shared-code destination and state which tsconfig `include` covers it; `.claude/shared/` is excluded as asset-only. `Basis: D11` `Verify: bun run hooks:typecheck` and `tsc --noEmit -p tsconfig.skills.json` both cover the new path.
- [ ] Move `annotation-fingerprint/index.ts` to that destination without changing the recipe's bytes. `Basis: D11` `Verify: bun run test:lens-connector` and `bun .claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts` produce identical digests to the pre-move run.
- [ ] Update the sole executable importer at `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts:9`. `Basis: D11` `Verify: bun .claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts` runs green.
- [ ] Move the pinned-owner declaration in `whole-skill-mockup-refine.md` Step 2 and the path citation in `apply-site-annotations.md` Step 1 to the new location. `Basis: D11` `Verify: no prose in either producer names the old path; the pinned owner still names a file that imports the recipe.`
- [ ] Confirm no file under `integrations/` imports from `.claude/` after the change. `Basis: D11` `Verify: rg "\.claude/" integrations --type ts` returns only the string literal in `integrations/verify.ts`.

## Acceptance Criteria

- A resolve for an applied disposition fails, and issues no PATCH, when an `edit_evidence` assertion does not hold against the deliverable.
- A resolve for an applied disposition succeeds when every assertion holds.
- An applied entry with no `edit_evidence` cannot authorize a resolve, and a manifest containing one still parses.
- `verify-closures` distinguishes all four states in D7, with fixed `meaning` strings.
- `fingerprint` and `previous_fingerprint` are format-enforced at parse, and recomputed at resolve against the durable pull snapshot.
- No file under `integrations/` imports from `.claude/`, and the fingerprint recipe has exactly one definition.
- The check makes no subjective quality assessment: it decides only whether named literals are present or absent in named files.
- Every existing shape check remains enforced.
- Both producers emit `edit_evidence`, and both state the anchorless-design-edit consequence.
- **Residual gap, accepted:** the check substantiates the claim as written. An edit that landed everywhere it named while never naming a class of pages it should have still passes. The motivating "site-wide edit missed a class of pages" failure is therefore not closed by this issue.

## Done Means

`bun run integration lens resolve` refuses to mark an annotation resolved unless the named literals are actually present in, and the replaced literals actually gone from, the files the entry names — and the closure audit can name every resolved annotation whose evidence does not hold.

## Grounding Anchors

- `integrations/lens/closure-proof.ts` - the parser, `authorizeClosure`, `parseRound` scoping, and the audit index.
- `integrations/lens/commands/resolve.ts` - the resolve chokepoint and its argument surface.
- `integrations/lens/commands/verify-closures.ts` - the audit partition and payload.
- `integrations/lens/commands/closure-proof-input.ts` - the command-boundary loader and typed remediation map.
- `integrations/lens/shared.ts` - `parseLensAnnotation` and the read/write HTTP lanes.
- `integrations/verify.ts` - the assertion that integration code stays out of `.claude/`.
- `.claude/skills/_shared/libraries/annotation-fingerprint/index.ts` - the pinned fingerprint recipe.
- `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts` - the recipe's pinned executable owner and sole importer.
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` - mockup producer; Step 2 locator normalization, Step 4 re-entry diff, Step 7 parity rule, Step 8 round-block shape.
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` - built-site producer; route/source ownership and the unenforced Step 4 prose.
- `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md` - the dispatching leaf and its unused `deliverable_dir` input.
- `.claude/skills/dev-lens-connector/subroutines/connectors/verify-closures.md` - the audit leaf.
- `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` - the existing coarse served-content check and the meta-slice prohibition.
- `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json` - the shipped fixture carrying both pathologies.
- `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` - `validateResolveManifest` and the connector-lane gate.
- `.claude/docs/reference-index.md` - grounding index rows for the Lens integration and connector surfaces.

## Doc/Code Tensions

- `apply-site-annotations.md` Step 4 documents a per-entry verification obligation that no code enforces and that leaves no inspectable residue. Resolved by D1: `edit_evidence` becomes that residue.
- The seed asks to give the integrity field "a single defined, recomputable meaning," implying it has none. Live code disagrees: `fingerprint` is the shared annotation-identity hash. Resolved term: `fingerprint` means annotation identity; the gap is that closure never checks it, and that no per-entry content evidence existed.
- `connectors/resolve.md` and `connectors/verify-closures.md` both declare `deliverable_dir` required and neither forwards it to the runner. Resolved by D9.
- `apply-site-annotations.md` states each *entry* carries `base_file`, `page_scope`, and `touched_files`; the live parser places all three on the *round*. Resolved term: those three are round-scoped; `edit_evidence` is the per-entry surface. W5 corrects the prose.
- The shipped manifest fixture violates two producer contracts at once: `"aa11"` is not a SHA-256 digest, and `"Refined headline"` is not "the one shared replacement string" that `whole-skill-mockup-refine.md` Step 8 requires. The parser accepts both. W6 regenerates it.
- `.claude/shared/` holds design assets rather than shared code, so the configured index offers no neutral code-sharing location for D11.

## Addendum Log

- 2026-08-07 - Imported from portable seed `issues/open/lens-closure-verification.md`; every inherited grounding anchor re-resolved against live code.
- 2026-08-07 - Operator scope lock: the `applied-annotations-v1` manifest gains additive optional per-entry evidence fields, required for new rounds; the `$schema` id does not change and manifests already on disk stay parseable.
- 2026-08-07 - Operator scope lock: deliverable source is the mandatory blocking proof surface; the served page is checked and reported for built-site rounds but never blocks the resolve.
- 2026-08-07 - Operator scope lock: `fingerprint` keeps its existing annotation-identity meaning and becomes an actually-checked field; edit proof lives in a separate new per-entry field, not in `fingerprint`.
- 2026-08-07 - Operator scope lock: the check substantiates the claim as written. Proving an edit reached every surface it arguably should have is an explicit non-goal of this issue and is recorded as a known residual gap.
- 2026-08-07 - Round-2 classification: `not-required`. Every substantive disagreement was conceded or converged in round 1 — slot B conceded whole-file digests, slot A conceded `applied_text` and the presence-versus-change hole, both slots independently reached the snapshot-based fingerprint recomputation. The two position crossings (anchorless design edits, digest reasoning) resolved on live-surface evidence rather than preference and are recorded in `## Judge Synthesis`.
- 2026-08-07 - Planning synthesis written; `## Decision` carries D1-D13 with D11 open pending operator choice.
- 2026-08-07 - Operator decision on D11: relocate the fingerprint library to a repo-level shared-code location rather than allowing an `integrations/` to `.claude/` import or dropping recomputation. D5 unblocked; W8 records the four binding constraints. `## Decision` is complete.
