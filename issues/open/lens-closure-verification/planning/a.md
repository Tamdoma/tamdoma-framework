# Position

Interview scan:

- scope - asked (batch 1, questions 1 and 4; answered 1-A, 4-A and locked in `plan.md` `## Addendum Log`)
- decision triggers - no material fuzz; the brief states one unconditional trigger, every `applied_design` / `applied_content` resolve, and the live code confirms that is the single authorization path (`integrations/lens/commands/resolve.ts`)
- acceptance criteria - asked (batch 1, questions 2 and 4; answered 2-A, 4-A)
- non-goals - asked (batch 1, question 3; answered 3-A, which fixes what must not be redefined)
- risk/rollout posture - asked (batch 1, questions 1 and 2 together settle migration posture for existing manifests and the served-surface flake exposure)

The seed's diagnosis is correct and the live code confirms it without qualification: `authorizeClosure` consults only the manifest entry it is being asked to trust, and returns a `ClosureProofReference` assembled from fields copied out of that same entry (`integrations/lens/closure-proof.ts`). The audit is the same shape one level up — `verify-closures` partitions resolved annotations purely by manifest membership (`integrations/lens/commands/verify-closures.ts`). Nothing in the path can be contradicted by the deliverable.

Where I differ from the seed is on the root cause and therefore on where the repair has to sit. The seed frames this as "authorization is missing a check." The stronger reading, grounded in `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` Step 4, is that the check already exists as a *prose obligation on the producer* — "Confirm the built routes corresponding to every applied entry contain the intended change" — and it silently did not happen. The framework already asked an agent to verify, trusted the answer, and shipped. Any repair that adds a second prose obligation, whether in `connectors/resolve.md` or in a producer step, reproduces the exact failure mode with more words. The repair has to be code on the only path a resolve can take.

The second structural fact that shapes everything: the manifest cannot currently express a per-annotation claim at all. `base_file`, `page_scope`, and `touched_files` are fields of `AppliedAnnotationsRound`, not of `AppliedAnnotationsEntry` (`integrations/lens/closure-proof.ts`). Per entry there is only `id`, `fingerprint`, `disposition`, `reason`, `previous_fingerprint`, `applied_text`, `section_ids`. So "did *this* annotation's edit land" is not a decidable question against `applied-annotations-v1` as written, and the operator's 1-A lock — additive optional per-entry fields — is what makes the rest of the issue possible rather than a nice-to-have.

Third: `fingerprint` is not decorative by accident. It has a pinned meaning, the SHA-256 over canonical `{comment, targetType, target}` (`.claude/skills/_shared/libraries/annotation-fingerprint/index.ts`), and `whole-skill-mockup-refine.md` raises it to a prohibition — "a known annotation id whose fingerprint changed routes to `needs_operator`; it is never re-applied." Two live behaviors depend on that meaning. It is simply never recomputed at closure time, and the shipped fixture's `"aa11"` / `"bb22"` values pass `requireNonEmptyString` unchallenged (`.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json`). The operator's 3-A lock preserves the meaning and adds the check, which I agree is the only non-breaking reading.

# Recommended Direction

**D-A1. Put the substance gate inside the authorization function, and keep deliverable I/O at the command boundary.**

`closure-proof.ts` today is pure: parse, then decide. `closure-proof-input.ts` is the established place where this feature does its file reading — it already resolves and reads the manifest path and converts read failures into typed `LensClosureProofError`s (`integrations/lens/commands/closure-proof-input.ts`). Keep that split. `authorizeClosure` gains a substance-check step that consumes an injected reader function rather than calling `fs` itself; `closure-proof-input.ts` supplies the reader rooted at the deliverable. This reuses the layering the integration already has instead of introducing a parallel one, and keeps `closure-proof.ts` unit-testable without a filesystem, which is how `integrations/tests/lens-closure-proof.test.ts` is currently able to exist.

Rejected: a pre-dispatch gate in `connectors/resolve.md`. It is prose, it is the failure mode, and it is bypassable by any direct runner invocation the connector-lane hook permits (`.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` constrains *which* handoff lane may write, not whether the agent verified anything).

**D-A2. Per-entry evidence: a file list plus literal content anchors, not a file hash.**

Add two optional per-entry fields:

- `edit_files: string[]` — the project-relative files *this entry's* edit landed in; must be a subset of the round's `touched_files`.
- `content_anchor: { present: string[], absent?: string[] }` — literal substrings that must be found (and optionally must no longer be found) in every file in `edit_files`.

The choice of literal substrings over a content hash is not stylistic. Rounds are batches, and multiple entries in one round routinely edit the same file — the mockup producer writes every applied content edit into the same `final.html` (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`). A per-entry hash of the file would be invalidated by every sibling entry that touches it, making the check order-dependent and, for any file with two entries, unsatisfiable. A substring anchor is order-independent and composes across entries in the same file. This is the strongest mechanical check that survives the batching the format already mandates.

Why this is not self-proving, which is the whole point of the issue: the producer records the anchor, but the resolve re-reads the named file independently and asserts the string is there. The producer cannot record a passing anchor without having physically written that string into that file. Claim and evidence are separated by an independent read.

**D-A3. Do not reuse `applied_text` as the anchor.**

`applied_text` is a human description of the change — the shipped fixture's value is `"Refined headline"`, which is a summary, not the text written into the page. Using it as the anchor would fail on correct work. It stays a description; the anchor is a separate literal the producer commits to.

**D-A4. Check `fingerprint` by re-fetching the annotation during resolve.**

To verify the fingerprint, authorization needs the annotation's current `{comment, targetType, target}`. `resolve.ts` does not fetch it today — it goes straight to `PATCH .../annotations/{id}` — but the read lane exists and is already used by `verify-closures.ts` and `pull.ts` through `lensRequestJson` / `parseLensAnnotation` (`integrations/lens/shared.ts`). Add a single-annotation GET before the PATCH, recompute the fingerprint, and fail `LENS_CLOSURE_PROOF_MISMATCH` on divergence. This closes a hole the seed did not name: it proves the manifest entry describes the comment *as it currently reads*, not a copy stale since the snapshot was pulled.

This decision carries an unresolved structural dependency, flagged rather than assumed — see Risks R-A4.

**D-A5. Give the audit a real third category, and forward the deliverable it already requires.**

`verify-closures` gains `resolvedWithProofNotSubstantiated` — resolved in Lens, matching applied entry present, anchor does not verify against the deliverable — with its own `meaning` line stating plainly that the manifest claims an edit the deliverable does not show. Legacy entries with no anchor go to a separate `resolvedWithProofNotSubstantiable` rather than being reported as clean; reporting an uncheckable entry as substantiated would recreate this defect inside the tool meant to detect it.

This needs a deliverable root at the command. `connectors/verify-closures.md` and `connectors/resolve.md` both already declare `deliverable_dir` a required input and neither forwards it to the runner — the dispatch in `resolve.md` Step 3 passes only `--id`, `--applied-annotations`, `--agent-acknowledged-write`, and `--connector-handoff`. So the plumbing gap is pre-existing and both leaves close it the same way.

**D-A6. Migration: parseable, unresolvable, honestly reported.**

An entry with no `content_anchor` parses fine and stays readable, but cannot authorize a resolve; it fails with a typed error naming its producer, matching the existing `MISSING_APPLIED_ANNOTATIONS` remediation style in `connectors/resolve.md`. No `$schema` change, no rewrite of manifests on disk, no fixture migration beyond adding new positive and negative cases.

**D-A7. Served surface: reported, never blocking, and reuse the existing extractor.**

For built-site rounds, after the source check passes, fetch the entry's page and record whether the anchor is present in the served HTML. Report it in the resolve result and in the audit; never block. Where a comparison against local HTML is wanted, reuse `.claude/skills/_shared/libraries/meta-slice/index.js` `extractMetaSlice`, which `connectors/open-site-round.md` step 2 already pins with an explicit prohibition on writing a new HTML regex parser. Do not introduce a second HTML-reading path.

# Risks

**R-A1 (high) — Design edits may have no stable literal anchor.** `applied_design` entries can be a class swap, a spacing token, or an attribute change with no distinctive text. If the producer cannot derive an anchor, the honest outcome is disposition `needs_operator`, not a manufactured anchor. That is a real behavioral consequence: some design edits that resolve today will stop resolving automatically. The brief must state this as intended, or the producers will invent anchors to keep the pipeline green and we will have rebuilt the defect.

**R-A2 (high) — Formatting and build steps can move the anchor.** The anchor is asserted against the source file the producer names, before any formatter or build. Normalize line endings only. Any HTML-aware or whitespace-collapsing normalization reintroduces judgement into a check whose entire value is that it has none.

**R-A3 (medium) — Both producers must land together.** `apply-site-annotations.md` and `whole-skill-mockup-refine.md` both write this manifest. If only one emits anchors, resolve breaks for the other subject the moment the anchor becomes mandatory. Sequencing and fixture coverage for both subjects is a real execution constraint, not a detail.

**R-A4 (medium, structural, unresolved) — D-A4 needs a fingerprint recipe that `integrations/` is allowed to import.** No file under `integrations/` currently imports anything from `.claude/` — a grep across `integrations/**/*.ts` returns only the string literal in `integrations/verify.ts:76`. Importing `.claude/skills/_shared/libraries/annotation-fingerprint/index.ts` from `integrations/lens/` would be the first such dependency and inverts the stated layering in `README.md`, where `.claude/` is the engine and `integrations/` is the external bridge. The three options are: allow the import; relocate the library to a shared location both trees may use; or duplicate the recipe, which the mockup producer's pinned-recipe rule explicitly forbids ("the prose here and that runner must never diverge"). I recommend relocation, but this is a genuine fork for the peer slot and for synthesis, not a settled call.

**R-A5 (medium) — The extra GET adds a failure mode to a partial-failure loop.** `connectors/resolve.md` Step 3 dispatches N single-id resolves with continue-then-HALT semantics. A per-id GET doubles the API surface exposed to token expiry and 5xx mid-batch. It must fail as a typed closure-proof error, not as a generic transport error, so the partial-failure report stays legible.

**R-A6 (low, accepted) — Substantiation is not completeness.** Locked as a non-goal by 4-A. The motivating "site-wide edit missed a class of pages" failure is not caught by this issue's check, because the entry never claimed those pages. Worth recording in the brief as a residual gap so it is not mistaken for solved.

# Simpler Alternative

Ship D-A1, D-A2, D-A3, D-A5, and D-A6 only — the anchor gate and the audit category — and drop D-A4 and D-A7.

That satisfies five of the seven acceptance criteria in the brief and delivers the entire client-visible guarantee: a resolve fails when the edit is not present, succeeds when it is, and the audit names the divergence. It costs the "`fingerprint` is checked during authorization" criterion and the served-surface visibility, and it avoids R-A4's cross-tree dependency and R-A5's extra API call entirely.

I do not recommend it as the plan, because leaving `fingerprint` unchecked leaves a field that looks like proof and is not — which is the exact pathology this issue exists to remove. But if R-A4 cannot be resolved cleanly, this is the correct fallback, and it is a better outcome than duplicating the fingerprint recipe across trees.

# Checklist

Contract and schema

- Add optional `edit_files: string[]` and `content_anchor: { present: string[], absent?: string[] }` to `AppliedAnnotationsEntry` in `integrations/lens/closure-proof.ts`, parsed with the existing `parseStringArray` / `requireNonEmptyString` helpers rather than new validators.
- Assert `edit_files` is a subset of the round's `touched_files`; a superset is a manifest defect, not a substance failure, and must surface as `LENS_CLOSURE_PROOF_INVALID`.
- Reject an empty `content_anchor.present` array at parse time; an anchor that asserts nothing is worse than an absent one because it silently passes.
- Keep `$schema` at `applied-annotations-v1`; keep every existing shape check, including duplicate-id and duplicate-round rejection.

Authorization

- Extend `authorizeClosure` with a substance step that takes an injected file reader; keep `closure-proof.ts` free of `fs`.
- Supply the reader from `closure-proof-input.ts`, rooted at a new required deliverable argument, converting read failures into typed errors the way the manifest read already does.
- Add one new error code alongside `LENS_CLOSURE_PROOF_REQUIRED` / `_INVALID` / `_MISMATCH` for "anchor did not verify," so the failure is distinguishable from a shape failure by code, not by message text.
- Fail an applied entry with no `content_anchor` with a typed error naming the producer subroutine, matching the remediation style already used for a missing manifest.

Fingerprint

- Resolve the R-A4 fork before implementation planning: allow the import, relocate the shared library, or fall back to the simpler alternative. Do not duplicate the recipe.
- Add a single-annotation GET to `resolve.ts` before the PATCH, using the existing `lensRequestJson` / `parseLensAnnotation` lane in `integrations/lens/shared.ts`.
- Recompute the fingerprint and fail `LENS_CLOSURE_PROOF_MISMATCH` on divergence, preserving the existing message shape.

Audit

- Add `resolvedWithProofNotSubstantiated` and `resolvedWithProofNotSubstantiable` partitions to `verify-closures.ts` with their own `meaning` lines.
- Keep `verify-closures.latest.json` deterministic: stable partition order, annotations still sorted by id.
- Accept a deliverable root argument and thread it from the connector leaf.

Producers and connector leaves

- Require both producers to emit `edit_files` and `content_anchor` per applied entry, derived from the edit actually written, not from the intended change.
- State in `apply-site-annotations.md` that an entry whose edit has no derivable literal anchor is `needs_operator`, closing R-A1 explicitly.
- Forward `deliverable_dir` to the runner in both `connectors/resolve.md` Step 3 and `connectors/verify-closures.md` Step 2, closing the pre-existing plumbing gap.

Verification and preservation

- Add a negative fixture whose entry claims an anchor absent from the deliverable and assert the resolve fails and does not PATCH.
- Add a positive fixture whose anchor verifies and assert the resolve proceeds.
- Add a legacy fixture with no anchor and assert it is unresolvable and lands in the `NotSubstantiable` audit bucket, not the clean one.
- Replace the placeholder `"aa11"` / `"bb22"` fingerprints in `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json` with real digests so the fixture stops modelling an unchecked field.
- Preserve: the `--agent-acknowledged-write` gate, the connector-lane enforcement rule, the `already_applied` round diff, the mockup re-apply prohibition, and the read-only, log-only posture of `verify-closures`.

## Rebuttal Addendum

### Rebuttal Round 1

Slot B's position is stronger than mine on the `applied_design` problem and on plumbing detail, and weaker on the two things that decide whether the check works: per-entry discrimination and durability across rounds. Severity-ordered.

**1. The whole-file digest degenerates to a round-level check on the mockup subject — the exact Option C the operator rejected.**

Slot B proposes per-entry `evidence: [{ path, sha256, previous_sha256 }]` and calls the `applied_design` claim "the deliverable file this entry names is byte-identical to what the producer had in hand when it wrote proof, and it is not byte-identical to what it had before the round."

That claim is not per-entry. The mockup producer writes every applied edit for a round into one `final.html` under a layout-identity prohibition, and the shipped fixture records exactly that — `"touched_files": ["final.html"]` for a round carrying two applied entries (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`; `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json`). For N entries sharing that file, the post-edit digest is the digest after *all* N edits and the pre-edit digest is the round's common base, so all N entries carry byte-identical evidence pairs. The check then decides one question — did `final.html` change this round — and returns the same answer for every entry in it. An entry silently skipped while its siblings landed passes.

For `applied_content` slot B's `applied_text` literal rescues this. For `applied_design` nothing does, and `applied_design` is precisely the case slot B introduced the digest to cover. On the built-site subject the degeneration is milder, because `apply-site-annotations.md` maps each annotation to "the smallest authoritative source owner" and entries can own different files — but "milder on one of two subjects" is not a contract.

A per-entry literal anchor does not have this property: it names bytes attributable to one entry, and two entries in the same file carry different anchors.

**2. The digest makes the audit self-invalidating after the next round.**

`buildAuditClosureProofIndex` walks every round in the manifest and keeps the newest applied entry per id (`integrations/lens/closure-proof.ts`), so round-1 entries stay in the audit index permanently. Under slot B's scheme, the moment round 2 edits `final.html`, every round-1 entry's `sha256` no longer matches the file, and `verify-closures` reports all of them as `resolvedWithUnsubstantiatedProof` — the seed's headline "the edit is not present" category — forever.

Slot B's own Risk 2 warns that a check readable as stronger than it is recreates this issue. This is the mirror failure: a category that means "somebody edited this file later" while being labelled "the manifest claims an edit the deliverable does not show." An audit that turns permanently red on normal multi-round work is an audit operators stop reading. Anchors survive later rounds unless the anchored text is actually removed, which is the correct signal.

I would keep the digest pair, but only as a resolve-time freshness signal, never as audit evidence.

**3. `applied_text` is a description, not the replacement string, and slot B's `applied_content` check rests on it being the latter.**

`REQUIRED_FIELD_BY_DISPOSITION` requires `applied_text` for `applied_content` and the parser only asserts it is a non-empty string (`integrations/lens/closure-proof.ts`). The shipped fixture's value is `"Refined headline"` (`.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json`) — a summary of the change, not text that appears on the page. Slot B's step 4 searches the deliverable for `applied_text` literally, which on that fixture finds nothing and fails a correct entry.

The mockup producer's one-shared-string parity rule does derive "exactly one accepted replacement string" per content edit, so the string exists — but nothing in the contract says `applied_text` carries it, and the fixture models the opposite. Slot B's scheme therefore silently requires redefining `applied_text` from human description to machine literal, which is a contract change to a required field with two producers depending on it, and it is not in slot B's checklist. My D-A3 keeps `applied_text` as description and puts the literal in a new field; that is the cheaper and more honest route.

**4. The `--annotations` snapshot is a better idea than my live GET, but it is not "flag plumbing," and it does not dissolve my R-A4.**

Slot B is right that recomputing the fingerprint from the durable pull snapshot beats my single-annotation GET: it is offline, it adds no failure mode to the continue-then-HALT batch loop in `connectors/resolve.md` Step 3, and it assumes no route I have not verified exists. I withdraw D-A4's live GET in favour of it.

Two corrections. First, the snapshot is not currently an input to the resolve leaf: `connectors/resolve.md` declares only `deliverable_dir` and `applied_annotations_path`, so this needs a new required input in `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`, not just a flag. It must also be the durable byte-identical snapshot the producer consumed — `apply-site-annotations.md` Step 1 explicitly forbids re-reading a mutable `.latest` artifact, and pointing resolve at `.latest` would make the fingerprint check pass or fail on timing.

Second, slot B's claim that this is "not a new dependency" is wrong. Slot B's evidence is that `parseLensAnnotation` returns `comment`, `targetType`, and `target` (`integrations/lens/shared.ts:82-95`) — which I confirm — but that establishes where the *inputs* come from, not where the *hash function* comes from. `annotationFingerprint` lives at `.claude/skills/_shared/libraries/annotation-fingerprint/index.ts`, and no file under `integrations/` imports anything from `.claude/`. Changing the input source from a live GET to a snapshot file leaves R-A4 exactly where it was: allow the import, relocate the library, or drop the fingerprint criterion. It still needs an answer.

**5. Conceded: my Finding 8 overstated the cost of filesystem access at the integration layer — but only halfway.**

Slot B is right that `closure-proof-input.ts` already does `fs.readFile` and already owns the typed-error remediation mapping, and that the pure-parser / boundary-I/O split can absorb this. I overstated it as "a real architectural change."

The residual difference is not layering, it is trust: today the boundary reads one operator-supplied flag path; under either proposal it reads a set of paths *taken from the manifest*, under a root. Slot B's own Risk 3 — traversal via `evidence[].path` — is the proof that these are not the same operation. So the cost I flagged is real and slot B independently found it; I was wrong about where it sits. Slot B's mitigations (reject absolute, `..`, and backslash at parse; re-assert containment after `path.resolve`; refuse symlink escapes; require membership in the round's `touched_files`) are correct and I adopt them.

**6. Conceded and adopted outright.**

- **Risk 5, `--deliverable-dir` versus connector-lane enforcement.** I confirm the gap: `validateResolveManifest` cross-checks only `--applied-annotations` against `handoff.inputs.applied_annotations_path` (`.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts:182-198`). Any new path flag on a guarded command must be cross-checked in the same change, and the same applies to slot B's `--annotations`. I missed this entirely.
- **The 64-hex format check on `fingerprint` / `previous_fingerprint` at parse.** Cheap, offline, and it kills the `"aa11"` state without waiting on R-A4. It should land first, independent of the fingerprint-recomputation decision.
- **Risk 7, HTML escaping.** This defeats my anchor proposal as much as slot B's `applied_text` search: one shared string written into both `final.html` and the writer deliverable appears escaped in one and raw in the other. Slot B's fix — require the match in at least one evidence file, and have the mockup producer list the writer deliverable for every `applied_content` entry — is right and I adopt it.
- **Risk 6, binary evidence files.** Media swaps via `replacement_image` mean an evidence file may not be text. Restricting the literal test to UTF-8-decodable files, and treating "no decodable evidence file" as an explicit failure rather than a silent pass, is correct.
- **The four-way audit partition** and the requirement that the `applied_design` `meaning` string state the weaker claim in words, asserted byte-exactly in `integrations/tests/lens-verify-closures.test.ts`.
- **Fixture blast radius as an ordered first step.** Regenerating the shipped manifest fixture with real digests before the authorization change, not as cleanup after.

**7. Where I hold my position.**

The per-entry evidence field should be a producer-authored literal anchor, not a whole-file digest, for the two reasons in points 1 and 2: the digest is not per-entry on the mockup subject, and it poisons the audit after the next round. My R-A1 stands as the honest cost — an `applied_design` edit with no derivable literal has no anchor.

But slot B has convinced me my answer to R-A1 was wrong. Forcing those to `needs_operator` removes automation from a large and legitimate class of edits. The better resolution is slot B's digest pair used exactly there and labelled exactly for what it decides: for an applied entry with no literal anchor, require the named file to differ from its pre-round digest, and name that outcome distinctly in both the error code and the audit `meaning` — "this file changed in this round" — never as "the edit is present." Where several entries share a file, that check is round-level and must say so.

That is a hybrid, not a coin flip: anchors carry the per-entry claim wherever a literal exists, digests carry a weaker, honestly-named claim where none does, and neither is used for what it cannot decide.

**8. One thing neither of us settled.**

Both positions assume the producer emits evidence honestly and the check catches it only if the producer lies about bytes it named. Neither of us has a check for an entry that names *too few* files — the seed's "site-wide edit that missed a class of pages." That is locked out of scope by the 2026-08-07 completeness lock, and correctly so, but slot B's checklist and mine both read as if the resolve gate closes the motivating failure. Synthesis should carry the residual gap into `## Acceptance Criteria` explicitly rather than leaving it only in the addendum log.

## Fidelity Audit

Not applicable in the planning phase.

## Addendum Log

- 2026-08-07 - Scaffold created during portable seed import.
- 2026-08-07 - Position interview batch 1 delivered and answered 1-A, 2-A, 3-A, 4-A; the four consequence-bearing scope locks were appended to `planning/plan.md` `## Addendum Log` and this independent position was written against the locked scope.
