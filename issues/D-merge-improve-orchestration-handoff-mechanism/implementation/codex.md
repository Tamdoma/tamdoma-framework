# Position

Codex agrees with the implementation brief's execution target: implement the resolver as a side-effect-free TypeScript CLI, keep it out of the hook enforcement path, and ship overlay preservation in the first implementation slice. The plan is implementable in this repo, but it needs two sequencing safeguards so the patch does not become wider than the issue requires.

First, the resolver should be built around small exported pure helpers before the CLI is filled in. The current repo already has the right contract surfaces in `.claude/hooks/types/contracts.ts`, skill discovery in `.claude/hooks/infrastructure/skill-registry.ts`, path resolution in `.claude/hooks/infrastructure/paths.ts`, and final validation in `.claude/hooks/validation/validate-handoff-schema.ts`. The resolver should compose those pieces and introduce only the missing contract-drafting logic.

Second, the implementation should choose the canonical-path host early, but it should not force generator redesign if that becomes the largest part of the patch. `.claude/workflow/scripts/generate-skill-deps.ts` currently preserves a limited set of manual fields (`fallback_option`, `fallback_description`, `prerequisite`, `note`, plus description when not produced by skill frontmatter). Extending `skill-dependencies.yaml` is attractive, but it touches generated-file governance. If preserving canonical/shared-business fields there stays small, use it. If not, the dedicated adjacent contract file is the safer v1 host.

The plan's main technical correction is path security. The implementation brief says to reuse `paths.ts` path-security rules, but those rules currently live privately inside `validate-handoff-schema.ts` as `validatePathSecurity` and `validateOutputPathPolicy`. Before resolver validation is written, extract shared path policy helpers into a small infrastructure module, likely `.claude/hooks/infrastructure/path-security.ts`, and update the validator to use them. That keeps validator behavior stable while giving the resolver the same rules.

The resolver itself should remain narrow and data-first. It should produce one `ResolverReport` on stdout, never write the final handoff, never populate `user_confirmation`, never populate `verified_inputs`, and never run hooks. Its job is to say: "Here is what is contract-backed, here is what needs verification, here is what is ambiguous, here is what is missing, and here is what the orchestrator should do next."

# Recommended Direction

Implement in this order:

1. **Shared contracts and shared path policy.** Add resolver-related interfaces to `.claude/hooks/types/contracts.ts`. Extract `validatePathSecurity` and `validateOutputPathPolicy` equivalents from `.claude/hooks/validation/validate-handoff-schema.ts` into a reusable path-security helper, then update the validator to call the helper. Add or adjust tests to prove validator messages and behavior stay unchanged.
2. **Resolver skeleton and overlay parser.** Add `.claude/hooks/infrastructure/handoff-resolver.ts` with `draft <skill-name>` CLI parsing, strict overlay-key validation, JSON-only stdout on success, non-zero exits for malformed CLI or security-invalid overlay paths, and no disk writes. Keep the first report minimal but structurally valid.
3. **Manifest/subroutine effective-input loading.** Export or share the existing subroutine manifest loading behavior instead of duplicating it. The resolver should use the same effective-manifest rule as the validator: subroutine manifest wins when present; otherwise fall through to the parent skill manifest.
4. **Dependency and canonical contract loading.** Add one typed loader for `.claude/workflow/skill-dependencies.yaml`. Decide the canonical-path/shared-business host here. Prefer `skill-dependencies.yaml` only if generator preservation is a small diff; otherwise add a dedicated adjacent contract file and make the runbook point to it.
5. **Field resolution engine.** Implement the eight-level precedence for required and optional manifest inputs. Keep `media_path` as a resolver-skip key for v1 unless the same patch migrates Step 2.6. Do not synthesize advanced fields.
6. **Overlay and invalid-overlay semantics.** Overlay values are protected from replacement. Security-invalid overlay paths fail the CLI. Syntactically valid but missing overlay paths become `AMBIGUOUS` with `source: user_overlay`, `verification_required: true`, and a `fix_overlay` next step. They are not replaced by blueprint/canonical defaults.
7. **Shared-business behavior.** Implement exact-canonical and broad-discovery lists. Unknown shared-business candidates are listed but never selected.
8. **Delta carry-through.** Preserve `delta.items_excluded` and excluded keys from `--existing-handoff`; do not re-resolve them.
9. **Runbooks and tests.** Update only the runbook sections named in the implementation brief and add the focused resolver tests before wiring the resolver into the documented Step 2 flow.

The most important implementation choice is to separate "finding a possible path" from "verified final handoff data." `ResolverReport.resolved_fields[*].verification_required` should drive orchestrator Step 3. `draft_handoff.inputs` can include contract-backed values, but `verified_inputs` must remain absent until Step 3 has actually verified the filesystem. The hook-parity test should encode that boundary.

Recommended type details:

- `ResolverSource` should include exactly the sources named in the plan, plus a separate reason/detail field for ambiguity such as `reason: 'multiple_candidates' | 'invalid_overlay_missing_on_disk' | 'no_contract_for_shared_business_candidate'`.
- `UserOverlay` should type known top-level overlay keys and allow `inputs` / `constraints` as nested records, but reject unknown top-level keys.
- `VerificationAction` should be explicit enough for runbook use: `key`, `action`, `target`, and `reason`.
- `OrchestratorNextStep` should stay mechanical, not prose-heavy: `type`, `field`, optional `producer_skill`, optional `candidates`, optional `message`.

# Risks

The highest-risk part is accidentally changing validator behavior while extracting path security. This is still the right move, because duplicating the validator's private path rules inside the resolver creates long-term drift. The smallest safe extraction is a pure helper module with the same string messages, then existing validator tests plus targeted path-security tests.

The second risk is over-implementing canonical-path governance. The implementation should not turn into a large generator redesign. If `skill-dependencies.yaml` can preserve new canonical fields with a few lines in `generate-skill-deps.ts`, use it. If it cannot, a dedicated resolver contract file is cleaner for v1 and still satisfies the planning decision's "one machine-readable source plus drift test" requirement.

The third risk is tests that are too broad or too dependent on live project state. Resolver tests should build temporary `.spec` fixtures under a test-owned directory, like existing hook tests do, and clean them up. They should assert report shape and key diagnostics rather than snapshotting huge JSON blobs that will be brittle.

The fourth risk is treating output path generation as fully solved by this resolver. The implementation brief includes `outputs.log_path` and `outputs.deliverable_path` / `deliverable_dir`, but the repo's output behavior is partly skill/phase/workspace-specific. v1 should draft output paths only from explicit handoff, overlay, or a concrete contract. If the resolver cannot prove an output path, it should emit MISSING or an orchestrator next step rather than inventing a naming convention.

The fifth risk is the `verified_inputs` hook-parity test being framed incorrectly. A raw resolver draft may fail validator checks for reasons unrelated to `verified_inputs` unless the fixture supplies all other required handoff fields and creates the referenced files. The test should construct a complete synthetic handoff from resolver output, create the files, then vary only `verified_inputs`.

# Simpler Alternative

If implementation time gets tight, the smallest valid implementation is not prose-only. The planning phase already rejected that as insufficient. The smallest valid implementation is a narrow resolver v1 that supports:

- contracts/types;
- CLI skeleton;
- strict `user_overlay` parsing and preservation;
- manifest/subroutine required-input inspection;
- canonical exact-path lookup from a dedicated resolver contract file;
- `RESOLVED` / `AMBIGUOUS` / `MISSING` report output;
- hook-parity and overlay tests;
- runbook Step 2 documentation.

That simpler slice may defer prior-log parsing, blueprint phase contract parsing, and delta carry-through details to explicit pass-through behavior as long as the tests prove the resolver does not guess or overwrite. It must not defer overlay preservation, Step 3 separation, or shared-business ambiguity.

# Checklist

- [ ] Add resolver interfaces to `.claude/hooks/types/contracts.ts` with strict status/source unions.
- [ ] Extract shared path-security helpers without changing validator behavior or error messages.
- [ ] Update `.claude/hooks/validation/validate-handoff-schema.ts` to use the shared helpers.
- [ ] Add `.claude/hooks/infrastructure/handoff-resolver.ts` with a JSON-only `draft` CLI.
- [ ] Reject malformed CLI arguments and unknown overlay top-level keys with non-zero exits.
- [ ] Reject path-security-invalid overlay paths with non-zero exits.
- [ ] Report syntactically valid but missing overlay paths as `AMBIGUOUS`, `source: user_overlay`, with `fix_overlay`.
- [ ] Share the effective manifest loader logic for top-level and subroutine manifests.
- [ ] Add one typed loader for `skill-dependencies.yaml`.
- [ ] Choose the canonical-path/shared-business host before resolution code is written.
- [ ] Use `skill-dependencies.yaml` only if generator preservation stays small; otherwise use a dedicated adjacent contract file.
- [ ] Implement first-match precedence for manifest inputs without semantic ranking.
- [ ] Mark path-backed and deliverable-backed resolved fields with `verification_required: true`.
- [ ] Do not emit `verified_inputs` or `user_confirmation.proceed`.
- [ ] Keep `media_path` skipped in resolver v1 unless the same patch migrates Step 2.6.
- [ ] Preserve delta exclusions and explicit advanced fields only from existing handoff, overlay, or blueprint contract.
- [ ] Add resolver tests for overlay preservation, invalid overlay, shared-business ambiguity, subroutine inputs, canonical drift, media ownership, and hook parity.
- [ ] Update only `invoke-contract.md`, `input-resolution.md`, `handoff-drafting.md`, and the single HALT note described by the plan.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.

## Rebuttal Addendum

Claude's independent implementation position materially strengthens the execution plan, and Codex agrees with the central correction: the resolver should not be built on copy-pasted private validator helpers. The implementation should first expose the shared boundaries the plan assumes exist, then layer the resolver on top.

Codex specifically agrees with these Claude points:

- Extract path-security behavior before resolver overlay validation. Codex had identified the same mismatch: the implementation brief refers to `paths.ts` path-security rules, but the actual rules live privately in `validate-handoff-schema.ts`. A dedicated `.claude/hooks/infrastructure/path-security.ts` is the cleanest target.
- Share the subroutine manifest loader rather than "mirror by copy." The resolver and validator must agree on effective manifest resolution, so `resolveSubroutinePath`, `subroutineFileExists`, and subroutine input loading should move to shared infrastructure, likely `skill-registry.ts` or a nearby subroutine registry module.
- Export the handoff shape instead of redefining it. The validator's local `HandoffObject` should become a shared contract in `.claude/hooks/types/contracts.ts` so resolver drafts and validator checks do not drift.
- Make the resolver a library first and CLI second. Exporting a pure `draft(input: ResolverInput): ResolverReport` makes idempotence testable and keeps the CLI as a thin adapter.
- Co-ship runbook updates with the resolver. A resolver without Step 2 documentation is dormant; Step 2 documentation without the resolver points the orchestrator at a missing tool.

Codex would temper two parts of Claude's sequencing.

First, Claude says each precursor should land in its own commit. That is a good review shape but should not become a hard implementation requirement inside this consult plan. The execution contract should require separate, reviewable work chunks and tests, but not require actual commit boundaries unless the user asks for commits. The implementer can still make one final patch if that is the local workflow, as long as the diff is organized and verified.

Second, Claude marks the canonical-path drift test as deferrable in the compressed v1 slice. Codex disagrees. The planning synthesis explicitly made single-source canonical paths plus drift testing part of the implementation acceptance criteria. If time gets tight, the generator spike can be skipped and the adjacent `canonical-paths.yaml` fallback can be used, but the drift test should remain in v1. Otherwise the implementation ships the exact class of silent contract drift the issue is trying to remove.

Codex accepts Claude's time-boxed generator spike framing with one addition: the implementation plan should define the fallback decision point before editing `generate-skill-deps.ts`. For example, if preserving `canonical_paths`, `shared_business_mode`, and `resolver_skip` requires more than a small extension to the existing preserved manual fields, use the adjacent contract file immediately. This keeps the resolver from being held hostage by generated-file governance.

On the simpler alternative, Codex agrees with Claude's non-deferrable list: overlay preservation, shared-business two-behavior behavior, hook-parity, subroutine mirroring, runbook updates, and the resolver skeleton cannot be deferred. Codex would add canonical drift testing to that non-deferrable list. Prior-log inspection and rich blueprint phase parsing are reasonable v1.1 candidates because explicit overlay and existing-handoff pass-through can cover those flows without guessing.

For synthesis, Codex recommends merging the two positions into this execution order:

1. Extract shared path-security helpers and keep validator behavior byte-for-byte equivalent.
2. Extract shared subroutine manifest loading and keep validator behavior equivalent.
3. Export `HandoffObject` and add resolver contract types.
4. Build `draft(input)` as the primary pure API and put the CLI around it.
5. Choose the canonical/shared-business host through a short generator spike; fall back quickly to an adjacent contract file if the generator diff grows.
6. Implement overlay protection, effective manifest resolution, exact canonical resolution, shared-business ambiguity, and `media_path` skip ownership before prior-log or blueprint parsing.
7. Keep canonical drift, hook parity, overlay, shared-business, subroutine, and media-owner tests in v1.
8. Co-ship the runbook changes in the same implementation patch.

## Second-Round Addendum

Claude's rebuttal is mostly right and should shape the synthesis. Codex accepts the three concrete refinements Claude says were underweighted in Codex's first rebuttal:

1. **Subroutine loader extraction should be an explicit precursor.** Codex's first rebuttal said to share the effective manifest loader, but Claude is right that the implementation plan should name the actual extraction. `loadSubroutineInputs`, `resolveSubroutinePath`, and `subroutineFileExists` are private validator helpers today. They should move to shared infrastructure before the resolver implements subroutine-aware missing-input diagnostics. The synthesis should make this a required precursor with behavior-preservation tests.
2. **`HandoffObject` promotion should be an explicit precursor.** Codex did not call this out directly. Claude is right that `ResolverReport.draft_handoff` should not depend on a resolver-local handoff shape while the validator keeps a separate local interface. Promote `HandoffObject` into `.claude/hooks/types/contracts.ts`, update the validator to import it, and then type resolver drafts against the shared interface.
3. **Runbook co-shipment should be an invariant.** Codex listed runbooks near the end because they should be written after the executable shape is real, but Claude is right about the rollout invariant: the resolver, CLI, tests, and runbook updates should land together. The synthesis should say "same patch" or "same implementation delivery," not "later follow-up."

Codex also accepts Claude's more precise `media_path` mechanism: declare `media_path` as resolver-skipped in the canonical-path host under a structured `resolver_skip` key, rather than leaving it as an implicit hard-coded exception. That makes the one-owner test inspect the same contract the resolver uses.

The only point Codex would still soften is Claude's commit language. "Each step is a separate commit" is a useful review preference, but it is not necessary for the execution contract unless the user explicitly asks for commits. The synthesis should require separately reviewable work chunks, ordered precursors, and passing verification after the refactors and final implementation. It should not require a particular git history shape.

On canonical-path host selection, Codex accepts Claude's "time-boxed spike" framing, with one guardrail: the synthesis should define the fallback threshold before implementation begins. The likely path is to try preserving `canonical_paths`, `shared_business_mode`, and `resolver_skip` in `generate-skill-deps.ts`; if that is a small manual-field preservation extension, use `skill-dependencies.yaml`. If it starts changing generator architecture or cross-input semantics, switch to the adjacent contract file and keep the drift test. The drift test remains non-deferrable.

For synthesis, Codex now recommends this merged final execution order:

1. Extract path-security helpers to `.claude/hooks/infrastructure/path-security.ts`; validator imports them; behavior-preservation tests pass.
2. Extract subroutine helpers to shared infrastructure; validator imports them; subroutine behavior-preservation tests pass.
3. Promote `HandoffObject` to `.claude/hooks/types/contracts.ts`; validator imports it.
4. Add resolver contracts and `ResolverInput`; implement pure `draft(input): ResolverReport` before relying on the CLI adapter.
5. Time-box canonical host work; prefer `skill-dependencies.yaml` if preservation stays small, otherwise adjacent contract file; keep drift test in v1 either way.
6. Implement overlay protection, manifest/subroutine resolution, exact canonical resolution, shared-business ambiguity, `media_path` skip, and output-path non-synthesis before prior-log or rich blueprint parsing.
7. Add focused fixture tests for overlay, invalid overlay, shared business, subroutine, hook parity, canonical drift, and media owner.
8. Co-ship resolver code, tests, and runbook updates in the same implementation delivery.

## Addendum Log

- Replaced placeholder with Codex's independent implementation position after reading `implementation/plan.md`, inherited `planning/plan.md`, and relevant framework code surfaces. `implementation/claude.md` was not read.
- Added Codex rebuttal after reading Claude's independent implementation position only; Claude's rebuttal addendum was not read or answered.
- Added second-round addendum after the user explicitly requested a rebuttal of the rebuttal; this responds to Claude's rebuttal addendum.
