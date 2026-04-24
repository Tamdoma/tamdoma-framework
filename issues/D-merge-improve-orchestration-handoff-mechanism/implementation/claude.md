# Claude — Implementation Consultant File

# Position

The approved planning brief is concrete enough to implement, but the implementation-phase delta is not "write the resolver." It is "arrange the repo so the resolver can be a small, testable, boring module sitting on top of boundaries that already exist." Three of those boundaries are not yet where the plan assumes they are:

1. **Path-security rules are private inside `validate-handoff-schema.ts`, not in `paths.ts`.** The validator at `.claude/hooks/validation/validate-handoff-schema.ts` defines `validatePathSecurity` (line 202) and `validateOutputPathPolicy` (line 271) as private functions. `paths.ts` in `.claude/hooks/infrastructure/` is the centralized path-*resolution* module (repo-root detection, `.claude` dir, workspace), not a path-*security* module. The planning brief says "reuse `paths.ts` path-security rules"; that surface does not exist yet. Before the resolver validates a single overlay path, those private helpers must be extracted into a shared module — the minimum safe shape is a new file `.claude/hooks/infrastructure/path-security.ts` that exports `validatePathSecurity` and `validateOutputPathPolicy` with byte-identical error messages, and a validator patch that replaces the private copies with imports.

2. **The subroutine manifest loader is private inside `validate-handoff-schema.ts`.** `loadSubroutineInputs` and `subroutineFileExists` (near the top of the validator) are internal. The resolver's Workstream 2 checklist item "mirror the subroutine manifest loader" reads as "duplicate it." Mirror-by-copy is the drift-creating anti-pattern this whole issue is trying to eliminate. The correct move is to extract the subroutine loader into shared infrastructure (logical home: `skill-registry.ts`, which already owns `getSkillByName` / `getSkillInputs`) and let both the validator and the resolver call the same function.

3. **`contracts.ts` is 42 lines.** Adding `ResolverReport`, `ResolverField`, `ResolverSource`, `VerificationAction`, `OrchestratorNextStep`, and `UserOverlay` is a cheap landing, but there is no existing shape to borrow for `draft_handoff`. The validator has a local `HandoffObject` interface inside the validator file; reuse that by exporting it, rather than redefining a parallel shape.

My core position is: **three precursor refactors land before the resolver's resolution engine does.** Path-security extraction, subroutine-loader extraction, `HandoffObject` export. Each of the three is small, bounded, golden-test-covered to preserve validator behavior, and lands in its own commit. The resolver is then a module that composes existing infrastructure plus one new piece (the contract-drafting logic). If any of the three precursors blow up in scope, stop and ask — do not ship the resolver on top of private-API copy-paste.

Beyond the precursors, three additional implementation positions:

- **Canonical-path host is a time-boxed spike, not a planning-phase decision dressed up as implementation.** Try extending `.claude/workflow/scripts/generate-skill-deps.ts` to preserve two new manual fields per input (`canonical_paths` and `shared_business_mode`) the same way it already preserves `fallback_option`, `fallback_description`, `prerequisite`, and `note` (see `generate-skill-deps.ts` lines 22–78, 138). That preservation pattern is simple and narrow. If the spike stays under roughly 30 lines of generator change with clean regeneration, land it in `skill-dependencies.yaml`. If it grows (for example, because shared-business-mode needs cross-input state the generator doesn't model), fall back to an adjacent contract file and record the decision in the plan's Addendum Log.

- **The resolver is a library first, a CLI second.** Export pure functions `draft(input: ResolverInput): ResolverReport` and test them directly. The CLI is a thin adapter: parse flags, call `draft`, write JSON to stdout, exit. Zero hidden state. Zero subprocess-only test paths. Idempotence is a property of `draft` as a function.

- **Runbook updates land in the same patch as the resolver.** If the resolver ships without the runbook update, the orchestrator does not know to call it and the fix is dormant. If the runbook ships without the resolver, the orchestrator tries to call a tool that does not exist. Co-shipment is the only safe rollout; there is no independent value in staging them.

# Recommended Direction

Implement in this order. Each step is a separate commit.

1. **Precursor 1 — Path-security extraction.** Create `.claude/hooks/infrastructure/path-security.ts`. Move `validatePathSecurity` and `validateOutputPathPolicy` from the validator into that module with identical signatures and identical error messages. Update `validate-handoff-schema.ts` imports. Add a golden test that feeds a fixed list of input paths through both old and new code paths and asserts identical error messages. `bun run hooks:typecheck` and `bun run hooks:verify` pass.

2. **Precursor 2 — Subroutine loader extraction.** Move `loadSubroutineInputs`, `subroutineFileExists`, and `resolveSubroutinePath` from the validator into `.claude/hooks/infrastructure/skill-registry.ts` (or an adjacent `subroutine-registry.ts`, whichever fits repo convention). Export. Update the validator to call the shared functions. Golden-test validator error messages for subroutine-bearing handoffs stay unchanged.

3. **Precursor 3 — `HandoffObject` export.** Promote the validator's local `HandoffObject` interface into `.claude/hooks/types/contracts.ts`. Update the validator to import it. Add no behavior.

4. **Resolver types.** Add `ResolverReport`, `ResolverField`, `ResolverSource`, `VerificationAction`, `OrchestratorNextStep`, `UserOverlay` to `contracts.ts`. `ResolverField.status` is `'RESOLVED' | 'AMBIGUOUS' | 'MISSING'`. `ResolverField.source` is a closed union of the eight precedence sources. `VerificationAction` carries `key`, `action`, `target`, `reason`. `OrchestratorNextStep` carries `type`, `field(s)`, `producer_skill?`, `candidates?`, `message?`. `UserOverlay` types `inputs`, `objective`, `outputs.deliverable_path`, `outputs.deliverable_dir`, `outputs.log_path`, `constraints`, `libraries.force_load`, `fidelity_sources` and rejects unknown top-level keys.

5. **Resolver skeleton.** Create `.claude/hooks/infrastructure/handoff-resolver.ts`. Export a pure function `draft(input: ResolverInput): ResolverReport`. Wire a CLI adapter at the bottom of the module: parse `draft <skill-name> [flags]`, construct `ResolverInput`, call `draft`, write JSON to stdout. Non-zero exit on malformed CLI args. Non-zero exit on path-security-invalid overlay paths (reusing `path-security.ts`). Non-zero exit on unknown `user_overlay` top-level keys. No disk writes. No subprocess calls.

6. **Canonical-path host spike (time-boxed).** Try extending `generate-skill-deps.ts` to preserve `canonical_paths` and `shared_business_mode` per input. If the diff stays small and regeneration is clean, commit and use `skill-dependencies.yaml` as the host. If it grows, create `.claude/hooks/infrastructure/canonical-paths.yaml` (or the repo-convention equivalent) and update runbooks. Record the decision in `implementation/plan.md`'s Addendum Log either way.

7. **Typed loaders.** Add one typed loader for `skill-dependencies.yaml` (likely near `skill-registry.ts`). Add one typed loader for the canonical-path host if it ended up in a separate file. No parallel hard-coded models in the resolver.

8. **Precedence engine.** Implement the eight-level precedence, first match wins per manifest-required input. Level 1 (existing handoff), Level 2 (user overlay), Level 3 (prior verified output from `--prior-log`), Level 4 (blueprint phase contract), Level 5 (skill manifest / `skill-dependencies.yaml`), Level 6 (canonical path), Level 7 (ambiguous — list candidates, do not select), Level 8 (missing). No semantic ranking, no frequency, no session-history tiebreakers.

9. **Overlay semantics.** Overlay keys are protected from replacement. Overlay paths that pass path-security but do not exist on disk become `ambiguous_fields` entries with `source: user_overlay`, `verification_required: true`, and an `orchestrator_next_steps` entry of type `fix_overlay`. They are never substituted by blueprint defaults or canonical paths.

10. **Subroutine mirroring.** Use the extracted shared subroutine loader from Precursor 2. When `--subroutine` is set (or when `existing_handoff.subroutine` is present), resolve both the top-level and subroutine effective manifests with the same merge rule the validator uses.

11. **Shared-business two-behavior contract.** Read `shared_business_exact_canonical` and `shared_business_root_discovery` from whichever host Workstream 6 chose. Resolver lists candidates and marks `AMBIGUOUS` when a shared-business path is outside both lists. Never auto-select.

12. **Delta carry-through.** When `--existing-handoff` is provided, preserve `delta.items_excluded` verbatim. Do not re-resolve keys touched by excluded items. Advanced fields (`fidelity_sources`, `libraries.force_load`, `outputs.ownership`, `work.items`, `options`, `user_confirmation`) copy through unchanged from the existing handoff and from the overlay; nothing synthesizes them.

13. **`media_path` single-owner declaration.** Register `media_path` as a resolver-skip key in a structured location (the same canonical-path host, under a `resolver_skip` key). This is the enforcement point for the "one-owner-only" invariant; the test asserts that exactly one of `{resolver, Step 2.6 prose}` produces `media_path`.

14. **Tests.** Create a fixture builder that spins up a temporary `.spec`-shaped directory, writes the minimum files the resolver reads (skill manifest subset, `skill-dependencies.yaml` subset, shared-business files), runs `draft()`, and asserts targeted keys on the `ResolverReport`. Add: single-file input, directory input, deliverable-backed input, overlay preservation, invalid-overlay, shared-business ambiguity, subroutine manifest, delta preservation, `media_path` single-owner, canonical-path drift, hook-parity (complete synthetic handoff feeding `validate-handoff-schema.ts`).

15. **Runbooks.** Update `.claude/workflow/orchestrator/invoke-contract.md` Step 2 to call the resolver. Update `.claude/workflow/orchestrator/input-resolution.md` with the `user_overlay` shape and `ResolverReport` consumption. Add `.claude/workflow/orchestrator/handoff-drafting.md`. Add the single-paragraph HALT note. No changes elsewhere.

16. **Verify.** `bun run hooks:typecheck` passes. `bun run hooks:verify` passes. Golden tests from Precursors 1 and 2 still pass.

# Risks

1. **Validator behavior change during path-security extraction.** The single most likely way to break the build is a refactor that shifts an error message by a character. Mitigation: before any move, write golden tests against the current validator error strings for a fixed list of inputs. After the move, the same tests must pass unchanged. If they don't, the extraction is wrong.

2. **Subroutine-loader extraction destabilizes the validator.** Similar to the above: `loadSubroutineInputs` touches frontmatter parsing and file-existence checks that the validator depends on. Mitigation: golden tests on validator behavior for subroutine-bearing handoffs before and after extraction.

3. **Canonical-path spike blows up and blocks the resolver.** If the generator extension turns into a week of governance debates, the resolver never lands. Mitigation: strict time-box (roughly one implementation session). If the spike isn't clearly small, stop and use an adjacent contract file. Record the reason.

4. **Test bloat.** Ten-plus fixtures is a lot for v1. Mitigation: one fixture builder helper that accepts a declarative spec (skills, manifest entries, shared-business files) and produces a tempdir. Each fixture file becomes short — under 50 lines of setup plus assertions. Assert on targeted keys, not on full JSON snapshots.

5. **Hook-parity test mis-framed.** A naive test feeds the raw `draft_handoff` into `validate-handoff-schema.ts` and gets failures unrelated to `verified_inputs` (for example, missing `user_confirmation`). Mitigation: the fixture must build a complete synthetic handoff — every required top-level key populated, every referenced file created — and vary only `verified_inputs`. That is the only way to isolate the `verified_inputs` boundary.

6. **CLI lock-in.** Picking wrong flag names commits the orchestrator runbook to them. Mitigation: treat the CLI as internal — no external stability guarantees for v1. The runbook can be updated in sync with CLI changes until `handoff-drafting.md` is marked stable.

7. **Output-path synthesis creep.** The plan lists `outputs.log_path` and `outputs.deliverable_path` / `outputs.deliverable_dir` as in-scope. Tempting to synthesize these from `[skill]/[project]/[timestamp]` patterns. Mitigation: v1 emits output paths only from (a) existing handoff, (b) user overlay, or (c) an explicit blueprint phase contract. If the resolver cannot prove an output path, it emits `MISSING` with `producer_skill`/`ask_user` next-steps, not a naming-convention guess.

8. **Scope creep on `fidelity_sources` / `libraries.force_load`.** These are prompt-facing. A resolver that starts synthesizing them reinvents half the blueprint system. Mitigation: explicit v1 exclusion; pass-through only from overlay or existing handoff. Fixture asserts no synthesis.

9. **Shared-business declarative lists growing ad hoc.** Teams may add keys to `shared_business_exact_canonical` without thinking. Mitigation: the list lives in the same file as the canonical paths, governed by the same review path. Adding a key is a plan-level decision, not an implementation-phase drive-by.

# Simpler Alternative

If implementation time compresses, the minimum viable slice retains these items and drops the others:

Keep in v1:
- Three precursor refactors (path-security, subroutine loader, `HandoffObject` export).
- Resolver types and CLI skeleton.
- Overlay preservation (non-negotiable — this is the core bug fix).
- Required-input resolution via manifest + `skill-dependencies.yaml`.
- Canonical-path host (adjacent file is fine — don't spike the generator if time is tight).
- Shared-business two-behavior contract (non-negotiable — the other core bug fix).
- Subroutine mirroring (non-negotiable — most real use of `dev-build-astro` is subroutine-bearing).
- `media_path` single-owner declaration.
- Hook-parity test and overlay-preservation test.
- Runbook updates (non-negotiable — the resolver is invisible without them).

Defer to v1.1 if needed:
- Prior-log inspection (Level 3 of precedence). Orchestrator can still pass prior-verified paths through `user_overlay` or `--existing-handoff`.
- Delta carry-through with re-resolution avoidance. For v1.1, `--existing-handoff` + `--delta-scope` copy excluded items verbatim from the existing handoff's fields — which works correctly as long as the v1 resolver does not synthesize advanced fields at all.
- Canonical-path drift test. The drift test prevents future regressions, but v1 correctness does not depend on it.

Do not defer:
- Overlay preservation (fixes the core bug).
- Shared-business two-behavior contract (fixes the other core bug).
- Hook-parity test (proves the `verified_inputs` boundary is preserved).
- Subroutine mirroring (the highest-traffic real use case).

The deferrable items are ones where "nothing is worse than v1 prose-only" — adding them later doesn't re-introduce the bugs this issue is about.

# Checklist

- [ ] Precursor 1: extract `validatePathSecurity` / `validateOutputPathPolicy` into `.claude/hooks/infrastructure/path-security.ts`. Validator imports the helpers. Golden tests assert byte-identical error messages.
- [ ] Precursor 2: extract `loadSubroutineInputs` / `subroutineFileExists` / `resolveSubroutinePath` into `skill-registry.ts` (or adjacent). Validator imports the helpers. Golden tests assert subroutine-handoff behavior unchanged.
- [ ] Precursor 3: export `HandoffObject` from `contracts.ts`. Validator imports it.
- [ ] Add `ResolverReport`, `ResolverField`, `ResolverSource`, `VerificationAction`, `OrchestratorNextStep`, `UserOverlay` to `contracts.ts` with closed-union `status` and `source`.
- [ ] Create `.claude/hooks/infrastructure/handoff-resolver.ts` with an exported `draft(input: ResolverInput): ResolverReport` and a thin CLI adapter.
- [ ] CLI rejects malformed args with non-zero exit; writes JSON-only to stdout on success.
- [ ] Overlay parser rejects unknown top-level keys with non-zero exit.
- [ ] Overlay parser rejects path-security-invalid paths with non-zero exit (uses `path-security.ts`).
- [ ] Time-box canonical-path spike on `generate-skill-deps.ts`. If small, use `skill-dependencies.yaml`; else adjacent contract file. Record the decision.
- [ ] Add one typed loader for `skill-dependencies.yaml` (and one for the canonical-path host if separate).
- [ ] Implement eight-level precedence for manifest-required inputs, first match wins, no semantic tiebreakers.
- [ ] Mark every path-backed / deliverable-backed resolved field with `verification_required: true`.
- [ ] Never emit `verified_inputs`. Never emit `user_confirmation.proceed: true`.
- [ ] Invalid overlay paths → `ambiguous_fields` with `source: user_overlay` and `fix_overlay` next-step. No replacement.
- [ ] Use the shared subroutine loader from Precursor 2; do not copy.
- [ ] Shared-business: exact-named → canonical; broad-discovery → root; other → AMBIGUOUS or MISSING.
- [ ] `media_path` declared as resolver-skip in the canonical-path host. Migrate Step 2.6 only if the same patch owns it.
- [ ] Delta: `--existing-handoff` + `--delta-scope`; excluded items verbatim; advanced fields pass-through.
- [ ] Fixture builder helper for temporary `.spec` dirs with cleanup.
- [ ] Fixtures: single-file, directory, deliverable-backed, overlay preservation, invalid overlay, shared-business ambiguity, subroutine, delta, `media_path` single-owner, canonical-path drift, hook-parity.
- [ ] Hook-parity test builds a complete synthetic handoff (all required keys, files created) and varies only `verified_inputs`.
- [ ] Co-ship runbook updates: `invoke-contract.md` Step 2 only, `input-resolution.md`, new `handoff-drafting.md`, single-paragraph HALT note.
- [ ] `bun run hooks:typecheck` passes. `bun run hooks:verify` passes.
- [ ] Precursor golden tests still pass at final verification.

## Rebuttal Addendum

Codex's independent implementation position agrees with mine on almost every concrete move. Both positions land on: precursor extraction of path-security helpers, resolver built as pure helpers first and CLI adapter second, canonical-path host decided early but not by forcing generator redesign, strict `user_overlay` parsing with non-zero exit on unknown keys, RESOLVED being draft-time only, `verified_inputs` never emitted by the resolver, hook-parity test that constructs a complete synthetic handoff, and `media_path` declared as resolver-skip for v1 unless a same-patch migration happens. The implementation phase does not have a fundamental architectural fork.

The differences are narrow but real.

### Refinements I accept from Codex

1. **The implementation brief wording "reuse `paths.ts` path-security rules" is imprecise.** My independent position caught the same thing (path-security helpers are private to `validate-handoff-schema.ts`, not in `paths.ts`). Codex names it more cleanly: "extract shared path policy helpers into a small infrastructure module, likely `.claude/hooks/infrastructure/path-security.ts`, and update the validator to use them." That module name is the right one. Accept.

2. **`ResolverSource` should carry a separate reason/detail field for ambiguity.** Codex's suggestion — `reason: 'multiple_candidates' | 'invalid_overlay_missing_on_disk' | 'no_contract_for_shared_business_candidate'` — is cleaner than my implicit "the orchestrator infers the reason from context" approach. A closed reason enum makes the orchestrator's branching mechanical. Accept: add a `reason` field to `ResolverField` (or to a nested `ambiguity` object) with a closed union including at least those three values and `invalid_overlay_path_security` for CLI-rejected cases logged on the report rather than exiting.

3. **`VerificationAction` shape should be explicit: `key`, `action`, `target`, `reason`.** My position called the fields out less formally. Codex's shape is what the orchestrator actually consumes. Accept verbatim.

4. **Resolver tests should build temporary `.spec` fixtures with cleanup.** Codex and I both arrived at this; Codex phrased the anti-pattern sharply: "Resolver tests should build temporary `.spec` fixtures under a test-owned directory, like existing hook tests do, and clean them up. They should assert report shape and key diagnostics rather than snapshotting huge JSON blobs." Accept as a test-style invariant written into the plan.

5. **Output paths are not fully solvable by this resolver.** Codex's Risk #4 — "v1 should draft output paths only from explicit handoff, overlay, or a concrete contract. If the resolver cannot prove an output path, it should emit MISSING or an orchestrator next step rather than inventing a naming convention" — is tighter than my Risk #7 framing of the same concern. Accept the tighter framing.

### Positions of mine Codex did not address

1. **The subroutine loader is also private inside the validator, and the plan word "mirror" reads as "duplicate."** Codex's checklist says "Share the effective manifest loader logic for top-level and subroutine manifests" — which is directionally right — but does not call out that the subroutine loader is *currently* private inside `validate-handoff-schema.ts` (`loadSubroutineInputs` near the top of the file), just as the path-security helpers are. The extraction is a real precursor refactor that needs golden tests, not a passing "use the same loader" line in the checklist. I want this promoted to Precursor 2 with the same rigor as the path-security extraction.

2. **`HandoffObject` should be promoted out of the validator.** Codex does not mention `HandoffObject` at all. The validator's local `HandoffObject` interface is the natural shape for `ResolverReport.draft_handoff: Partial<HandoffObject>`. Redefining it in `contracts.ts` without moving it is how drift starts. I want this as Precursor 3 — small, zero-behavior — and I want `contracts.ts` (currently 42 lines) to own the canonical `HandoffObject`.

3. **The resolver is a library first, a CLI second.** Codex's ordering is "CLI skeleton → resolution engine" with exported pure helpers called out in framing. I agree with the framing but want the *test surface* to target the pure `draft(input): ResolverReport` function, not the CLI. Tests that spawn subprocesses are slower and hide errors. This matters for idempotence verification, which is a planning-level non-negotiable.

4. **Runbooks co-ship.** Codex's step 9 ("Runbooks and tests") lands runbooks at the end. I want them in the *same patch* as the resolver, not in a later step. The risk of resolver-before-runbook or runbook-before-resolver is the same class of drift that caused this whole issue — implementation-surface and documented-behavior out of sync. I want this written as an invariant, not as an ordering preference.

5. **Canonical-path host is a time-boxed spike, not a flat preference.** Codex's step 4 says "Decide the canonical-path/shared-business host here. Prefer `skill-dependencies.yaml` only if generator preservation is a small diff; otherwise add a dedicated adjacent contract file and make the runbook point to it." That's directionally right, but it reads as "make a decision." My version is stronger: spike it in code, with a time-box, and fall back on hard evidence of scope blowing up. Looking at `generate-skill-deps.ts` specifically (lines 22–78: existing manual-field preservation is a clean list with `fallback_option`, `fallback_description`, `prerequisite`, `note`), extending it to preserve two more fields (`canonical_paths`, `shared_business_mode`) is almost certainly small — on the order of 10 lines of generator change plus a matching runbook note. The spike will likely succeed. But it has to actually be tried before the fallback is chosen, or "fallback" becomes "default."

6. **`media_path` skip should be declarative, not an implicit special case.** Codex's checklist item "Keep `media_path` skipped in resolver v1 unless the same patch migrates Step 2.6" leaves the mechanism unspecified. My position is that the skip-declaration lives in the same canonical-path host file under a `resolver_skip` key. This matters because when a future implementation wants to migrate Step 2.6, the change is flipping a declarative flag, not hunting for a magic string. The one-owner test reads the same declarative source the resolver does.

### Real forks remaining for synthesis

Three, and all are small. None require user choice.

- **Fork A: subroutine loader extraction as a Precursor.** Claude (me): yes, extract it in Precursor 2 with golden tests, same rigor as path-security. Codex: the checklist says "share the effective manifest loader logic" but does not make it a precursor. Recommended resolution: Claude. The extraction is the exact refactor that prevents the drift this issue is about.

- **Fork B: `HandoffObject` promotion as a Precursor.** Claude: yes, Precursor 3. Codex: silent. Recommended resolution: Claude. `contracts.ts` is the natural home, it's tiny, and redefining `HandoffObject` in the resolver file creates a second source of truth for the handoff shape.

- **Fork C: runbook co-shipment as an invariant, not an ordering preference.** Claude: invariant — same patch. Codex: step 9, which is close to the end. Recommended resolution: Claude. The synthesis should state plainly that the resolver module and the three runbook updates ship together in the same patch, because partial ship creates an orchestrator–tool mismatch that is exactly the "documented-behavior drift" problem this issue addresses.

Outside those three, Codex's position and mine are aligned. Codex's refinements on `ResolverSource.reason`, `VerificationAction` shape, test-fixture hygiene, and output-path discipline are folded in above and should go into the synthesis verbatim.

### Round 2 — Claude's response to Codex's rebuttal

The user explicitly asked for a deeper debate, so this round responds to Codex's rebuttal addendum. Two of the three forks I flagged in round 1 are now closed by Codex's direct agreement — Codex accepted path-security extraction as a Precursor, subroutine-loader extraction as shared infrastructure, and `HandoffObject` promotion out of the validator. That leaves runbook co-shipment as the only round-1 fork still in play, and Codex's step 8 in the merged execution order matches my invariant ("Co-ship the runbook changes in the same implementation patch"). All three round-1 forks are therefore resolved in favor of my position by explicit agreement. Synthesis should adopt that shape without further argument.

Codex's rebuttal raises two tempers against my round-1 position. On both, Codex is right, and I concede.

**Concession 1 — Commit boundary is hygiene, not contract.** My round-1 text said "Implement in this order. Each step is a separate commit." Codex correctly observes that commit boundaries are a review-shape recommendation, not an implementation correctness constraint. The real invariants are (a) each precursor passes `bun run hooks:typecheck` and `bun run hooks:verify` on its own before the next lands, and (b) each precursor has golden tests proving validator behavior is preserved byte-for-byte. Whether those invariants are satisfied by three separate commits, one structured commit with three internal sections, or an interactive rebase is a local workflow choice. The synthesis should state the invariants ("separate, reviewable, independently verified work chunks with golden tests") and drop the commit-boundary requirement. My round-1 framing over-constrained.

**Concession 2 — The canonical-path drift test is non-deferrable.** My round-1 "Simpler Alternative" listed "Canonical-path drift test" as a deferrable v1.1 candidate on the argument that v1 correctness does not depend on it. Codex correctly points out that this contradicts the approved planning brief's own acceptance criterion: "Canonical paths have one machine-readable source, referenced by both the resolver and the runbook kit; a drift test enforces consistency." More important, the drift test is the mechanism that prevents the exact class of silent contract drift this issue exists to eliminate. Shipping v1 without it means shipping v1 without the enforcement that the fix actually landed. The drift test joins Codex's and my shared non-deferrable list: overlay preservation, shared-business two-behavior contract, hook-parity test, subroutine mirroring, runbook updates, resolver skeleton, **and canonical-path drift test**. My round-1 simpler-alternative framing was wrong on this point and is retracted.

**Acceptance with a small addition — Pre-spike decision point.** Codex's rebuttal adds: "the implementation plan should define the fallback decision point before editing `generate-skill-deps.ts`." This is good process hygiene and I accept it. Concretely, the fallback criterion is: if preserving `canonical_paths`, `shared_business_mode`, and `resolver_skip` per input requires extending the existing `fallback_option` / `fallback_description` / `prerequisite` / `note` preservation pattern beyond a roughly 30-line diff in `generate-skill-deps.ts` (the current 158-line file), or if the preservation logic needs cross-input state the generator does not currently model, fall back to the adjacent contract file immediately. Write this criterion into the implementation plan's Workstream 5 before the spike starts, not after.

**Execution order.** Codex's 8-step merged order (path-security precursor → subroutine loader precursor → HandoffObject export + resolver types → library-first `draft()` with CLI adapter → canonical-host spike with pre-defined fallback → overlay + manifest + canonical + shared-business + media-skip before prior-log/blueprint → keep all v1 tests including drift → co-ship runbooks) is equivalent to my 16-step order compressed. Adopt Codex's 8-step presentation in the synthesis; my 16-step breakdown is finer granularity inside the same shape.

**Net round-2 outcome.** Zero open forks remain. The synthesized implementation plan can be written as a clean judgement of the merged position: my three precursors plus Codex's two tempers plus Codex's pre-spike decision-point addition. No user choice required.

## Addendum Log

- Claude's independent implementation position written from the approved `planning/plan.md`, `implementation/plan.md` scaffold, and live repo surfaces: `.claude/hooks/infrastructure/paths.ts`, `.claude/hooks/infrastructure/skill-registry.ts`, `.claude/hooks/validation/validate-handoff-schema.ts` (specifically the private `validatePathSecurity` at line 202, `validateOutputPathPolicy` at line 271, `loadSubroutineInputs` / `subroutineFileExists` / `resolveSubroutinePath` near the top, and the local `HandoffObject` interface), `.claude/hooks/types/contracts.ts` (42 lines, trivially extensible), and `.claude/workflow/scripts/generate-skill-deps.ts` (158 lines with an existing manual-field preservation pattern at lines 22–78 and the "Manual fields... preserved on regeneration" note at line 138).
- Rebuttal addendum written after reading `implementation/codex.md`'s independent position only; Codex's rebuttal addendum was not read or answered.
- Round-2 rebuttal added at user's explicit request for deeper debate, after reading `implementation/codex.md`'s rebuttal addendum. Both of Codex's tempers (commit-boundary framing and drift-test non-deferrability) conceded as correct; pre-spike decision-point addition accepted. Zero open forks remain.
