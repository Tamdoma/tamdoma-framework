# Position

The locked direction is sound, but it should be implemented as two deliberately different guarantees:

1. **Closure correctness is a runner invariant.** `lens resolve` must validate a real `applied-annotations-v1` manifest before it can issue the PATCH. That is the non-bypassable fix for the incident because the current handler accepts only an annotation id and immediately sends `{ status: 'resolved' }`. (`integrations/lens/commands/resolve.ts`, `resolve`)
2. **Connector-lane enforcement is routing discipline.** The PreToolUse rule should block a raw state-mutating Lens runner command unless the command carries a validated canonical handoff selecting the owning `dev-lens-connector` subroutine. The hook must not be described as proof of operator approval: the normalized Bash invocation exposes the command and raw tool input, but no existing typed field binds that Bash call to the skill/subroutine that spawned it. (`.claude/hooks/infrastructure/enforcement/normalize.ts`, `normalizeInvocation`; `.claude/hooks/types/index.ts`, `NormalizedInvocation`)

This separation matters. The runner can prove that the requested annotation appears in the latest refine round with an applied disposition. The hook can prove that the command has the structural inputs of the connector lane. Neither the agent acknowledgement nor the hook can prove that a human personally approved the write; that human gate remains the connector's `RESOLVE_CONFIRMATION_REQUIRED` halt over the enumerated id set. (`.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`, Steps 1-3)

The implementation should keep the documented single integration entrypoint, `bun run integration <slug> <command>`, and strengthen its arguments rather than introducing a parallel write runner. Both configured framework overviews name that command as the canonical integration entrypoint. (`.claude/docs/framework-overview.md`, `## Integrations`; `.claude/docs/architecture.md`, `## Integration Auto-Discovery`)

# Recommended Direction

## 1. Make the generic write guard honest

Rename `--confirmed-by-user true` to **`--agent-acknowledged-write true`** and rename `assertWriteGuard` to `assertWriteAcknowledgement`. The flag should mean exactly one thing: the invoking agent is deliberately requesting a command listed in `writeCommands`. It is a speed bump, not an operator-attestation mechanism.

Apply the rename through the runner, both command-bearing integrations, their tests, their READMEs, the integration contract, and every Lens connector dispatch/invariant. The current live inventory is bounded: the runner guard, Lens and SEO Spider docs/tests, the Lens connector skill and its provision/publish/resolve subroutines, and the reference-index rows that spell the old flag. (`integrations/_runner.ts`, `assertWriteGuard`; `integrations/lens/index.ts`, `writeCommands`; `integrations/seo-spider/index.ts`, `writeCommands`; `.claude/skills/dev-lens-connector/SKILL.md`, `## Invariants`)

Do not replace it with another claim about user approval, do not add a compatibility alias, and do not accept both names during rollout. The operator locked a hard break, and accepting the old spelling would preserve the misleading contract.

## 2. Put a strict closure-proof parser at the Lens boundary

Add one integration-local pure module, preferably `integrations/lens/closure-proof.ts`, that owns:

- strict types for the `applied-annotations-v1` manifest, round, entry, and disposition union;
- one boundary parser for JSON text;
- latest-round selection;
- unique annotation-id validation within a round;
- resolvable-entry lookup limited to `applied_design | applied_content`;
- a stable proof-reference builder; and
- `LensClosureProofError` with specific error codes.

This is a justified new primitive. The executable schema checks currently live only inside the mockup-refine fixture runner, while the connector fixture helper performs an unchecked `JSON.parse` cast and filters the last array entry. Neither is a production integration boundary parser that `resolve` can reuse. (`.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`, `isManifest`; `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`, `enumerateResolvableIds`)

The parser should reject malformed JSON, the wrong `$schema`, an empty `rounds` array, invalid round/entry fields, duplicate ids, a missing annotation id, and a latest-round entry whose disposition is not resolvable. It should not search older rounds when the latest round contains no resolvable match: the connector contract explicitly enumerates the latest round block. (`.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`, Step 1; `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`, Step 8)

Use a required runner argument named **`--applied-annotations <path>`**. Resolve the path exactly once, read and parse it before any project lookup/session exchange-dependent mutation, and verify `--id` against the latest round. The connector should pass its existing `applied_annotations_path` value through unchanged on every single-id dispatch.

Use these error codes:

- `LENS_CLOSURE_PROOF_REQUIRED` when the argument is absent;
- `LENS_CLOSURE_PROOF_INVALID` when the file cannot be read or parsed as the schema; and
- `LENS_CLOSURE_PROOF_MISMATCH` when the requested id is absent from the latest round or has a non-applied disposition.

Every error should include the annotation id when available, the supplied path when available, the relevant disposition when available, and the remediation: invoke `dev-lens-connector` with `connectors/resolve`. A bare-id call must fail before any PATCH is attempted.

On success, return a `proofReference` beside `annotationId` containing:

- normalized manifest path;
- schema id;
- round number;
- a SHA-256 of the canonicalized selected round block, not the whole append-only file;
- the entry fingerprint; and
- the applied disposition.

Hashing the selected round avoids invalidating an earlier proof reference when a later legal round is appended. The connector's `round-NNN/resolve.json` should store the runner's returned `proofReference` per id while preserving its existing rule not to duplicate the manifest's disposition as independently authored connector state. The connector already owns that durable resolve artifact; `.temp/integrations/lens/` is explicitly scratch-only. (`.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`, Step 4; `integrations/lens/README.md`, durable review-state ownership)

## 3. Compose proof validation with idempotent re-runs without inventing success

Run proof validation on every attempt, including a re-run after partial failure. A previously resolved id does not get a proof bypass merely because its remote state may already be `resolved`.

Keep the connector's N-dispatch, continue-then-HALT, and per-id outcome flow unchanged. The current runner throws `LensHttpError` for non-2xx responses, and the connector contract itself marks the exact already-resolved API classification as pending live verification. (`integrations/lens/shared.ts`, `LensHttpError` and `lensRequestJson`; `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`, Step 3)

Therefore, do not add a broad catch or string-based fallback in the runner. Treat a 2xx replay as success. Treat a non-2xx replay as failure unless the live app contract supplies one exact, tested already-resolved error code; only then may the connector classify that specific code as idempotent success. This preserves the existing continue-then-HALT behavior and avoids success-shaped handling of an unknown remote failure.

## 4. Recognize the connector lane through a validated handoff, not another boolean

Add a required **`--connector-handoff <path>`** argument to state-mutating Lens commands. The PreToolUse rule and runner should validate the file against `dev-lens-connector`'s `handoff-v1` schema and require the subroutine that owns the command. The live Lens handoff shape does not carry a `skill` field; connector ownership comes from choosing this skill-local schema, not from invented caller metadata. (`.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`; `.claude/skills/dev-lens-connector/fixtures/handoffs/client-review.json`)

Command ownership should be:

- `connectors/provision`: `ensure-project`, `ensure-domain`, `ensure-mockup-host`, `refresh-mockup-host`, and the explicit rotate-key remedy;
- `connectors/publish`: `upload` and `ensure-review-link`;
- `connectors/resolve`: `resolve`.

For `resolve`, additionally require the handoff's `inputs.applied_annotations_path` to resolve to the same path as `--applied-annotations`. The existing handoff schema already makes `deliverable_dir` and `applied_annotations_path` mandatory when `connectors/resolve` is selected. (`.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`, `allOf` resolve branch)

Implement a new `integration-write-non-canonical` enforcement rule for normalized `Bash` invocations and register its priority in the rule engine allowlist. The Bash adapter already runs the unified enforcement engine, and the engine currently ignores any rule id absent from its fixed allowlist. (`.claude/hooks/pretool/pretool-bash-astro-init.ts`, `main`; `.claude/hooks/infrastructure/enforcement/engine.ts`, `RULE_PRIORITIES` and `loadRules`)

The classifier should:

- recognize both `bun run integration lens <command>` and direct `bun integrations/_runner.ts lens <command>` spellings;
- load the live Lens `writeCommands` list instead of duplicating it in the rule;
- split compound shell commands with the existing quote-aware shell segmentation logic rather than a naïve substring test;
- allow Lens read commands such as `doctor`, `project`, and `pull` without a connector handoff;
- block a Lens write with a missing, unreadable, malformed, wrong-skill, wrong-subroutine, or command-mismatched handoff; and
- emit one typed block naming the required connector subroutine.

The quote-aware segmentation primitive already exists in `browser-policy.ts`; expose or extract it for reuse so the new rule does not create a second shell parser. (`.claude/hooks/infrastructure/browser-policy.ts`, `splitShellSegments`)

This rule is defense in depth, not an identity oracle. The bounded searched surfaces contain no active-subroutine provenance on a Bash invocation: normalization records only `command` and `raw`, the shared hook type has no connector identity field, and the Bash hook does not derive one. (`.claude/hooks/infrastructure/enforcement/normalize.ts`, Bash branch; `.claude/hooks/types/index.ts`, `NormalizedInvocation`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`, `main`)

The runner must perform the same handoff-to-command check because hooks protect the normal agent tool path, while the runner is the actual command boundary. For `resolve`, manifest validation remains the security-relevant closure guarantee even if a stale canonical handoff is reused.

## 5. Render the complete target payload and mark markdown as secondary

Keep `annotations.latest.json` byte-shape unchanged. In `buildLensMarkdown`, add a banner immediately below the title:

> Non-authoritative projection. Use `annotations.latest.json` for the complete canonical annotation payload.

Retain the current human-readable target summary, then render the complete `annotation.target` object as deterministic, indented JSON for every annotation. Rendering the complete object is safer and simpler than maintaining a second allowlist of client payload fields; it necessarily includes the observed `replacement_image` object and future target fields already preserved by the canonical parser. The current markdown renders only `formatTargetSummary`, while the refine fixture demonstrates that `replacement_image` carries URL, format, dimensions, sizes, and upload time inside `target`. (`integrations/lens/shared.ts`, `formatTargetSummary` and `buildLensMarkdown`; `.claude/skills/design-create-mockup/test/refine-fixtures/two-round-baseline/snapshots/round-1.json`, annotation `a5`)

Use indented JSON rather than a fenced code block so a client string containing backticks cannot terminate the presentation block. Do not reshape or omit the canonical JSON snapshot.

## 6. Add one first-class closure audit command

Add read-only command **`verify-closures --applied-annotations <path>`** to Lens. Register it in `config.yaml` and `index.ts`, but not in `writeCommands`.

The command should reuse the closure-proof parser, fetch `status=resolved`, and return three explicit collections:

- `resolvedWithProof`: remote resolved ids that have an `applied_design` or `applied_content` entry in the supplied manifest, each with the round-scoped `proofReference`;
- `resolvedWithoutSuppliedProof`: remote resolved ids absent from every resolvable manifest entry; and
- `manifestAppliedButNotResolved`: resolvable manifest ids absent from the remote resolved set.

This shape makes the audit useful in both directions: it exposes unproven closures and refine work that was never closed. It should inspect all manifest rounds for audit history while `resolve` continues to authorize only against the latest round. The ordinary `pull` command should retain its current `open` default. (`integrations/lens/commands/pull.ts`, `pull`)

The connector should add `connectors/verify-closures` as a read-only target that passes its durable `applied_annotations_path` to the runner command and writes the returned audit beside the round artifacts. This extends the existing connector partition instead of creating an unrelated audit skill; the connector already owns Lens review-state durability and every Lens runner dispatch. (`.claude/skills/dev-lens-connector/SKILL.md`, purpose and durable-state contract)

## 7. Repair the indexed contract surface

Update the reference index in the same implementation. Its Lens rows accurately describe the five current connector targets and the upload command, but the Root Artifacts section does not index the runner, `resolve.ts`, `pull.ts`, or `shared.ts`, even though those are the live contract surfaces this issue changes. (`.claude/docs/reference-index.md`, Skills rows for `dev-lens-connector` and Root Artifacts Lens rows)

Add the new proof parser, audit command, hook rule/test, and any new connector target to the index. This is index coverage drift, not a runtime defect, but leaving it uncorrected would make the configured grounding map miss the enforcement boundary again.

# Risks

1. **False confidence in caller identity.** A validated handoff is stronger than a self-declared boolean, but the current hook protocol does not bind a Bash call to an active connector subroutine. Documentation and diagnostics must call this structural lane validation, never operator proof. (`.claude/hooks/types/index.ts`, `NormalizedInvocation`)
2. **Manifest mutation after closure.** A whole-file hash would become stale when the append-only producer adds a later round. Use a canonical selected-round digest and persist the runner-returned proof reference in `resolve.json`.
3. **Path alias mismatch.** Compare resolved absolute paths for handoff/CLI equality, but return a normalized stable display path. Do not compare raw strings.
4. **Global flag-rename blast radius.** SEO Spider has its own guarded `resolve`; its README and tests must move in the same hard-break change even though Lens-only closure proof does not apply to it. (`integrations/seo-spider/index.ts`, `writeCommands`; `integrations/seo-spider/README.md`, resolve command)
5. **Unknown already-resolved API behavior.** The current connector prose explicitly leaves the remote classification open. Do not turn arbitrary 4xx responses into success to satisfy a fixture. (`.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`, Step 3)
6. **Audit interpretation.** `resolvedWithoutSuppliedProof` means “not proven by this supplied manifest,” not necessarily “maliciously resolved.” The field name and output help text must preserve that distinction.
7. **Hook parser bypasses.** Direct runner spellings and compound commands need fixtures. The runner's own handoff and proof validation remains authoritative if a novel shell spelling escapes the hook.

# Simpler Alternative

The smallest safe incident fix is runner-side manifest validation on `lens resolve`, the honest flag rename, full target rendering, and `verify-closures`. That would prevent the actual bare-id closure bypass even without a PreToolUse rule.

I do not recommend stopping there because it fails the operator-locked lane-enforcement acceptance criterion. The hook/handoff layer should be included, with its limitation stated honestly: it enforces structural routing, while the manifest parser enforces closure correctness.

# Checklist

## Runner and shared integration contract

- [ ] Rename `assertWriteGuard` to `assertWriteAcknowledgement` in `integrations/_runner.ts`.
- [ ] Replace `--confirmed-by-user` with `--agent-acknowledged-write` with no compatibility alias.
- [ ] Add strict `integrations/lens/closure-proof.ts` types, parser, errors, latest-round lookup, all-round audit lookup, canonical round digest, and proof-reference builder.
- [ ] Add runner-level Lens write-lane validation against `--connector-handoff`.
- [ ] Ensure missing acknowledgement, handoff failure, and closure-proof failure all occur before mutation dispatch.

## Lens resolve and connector composition

- [ ] Require `--applied-annotations` in `integrations/lens/commands/resolve.ts`.
- [ ] Validate the requested id against the latest round's applied dispositions before PATCH.
- [ ] Return `proofReference` with the successful command result.
- [ ] Update `connectors/resolve` to pass acknowledgement, handoff, manifest path, and one id per dispatch.
- [ ] Persist each returned proof reference in `round-NNN/resolve.json`.
- [ ] Preserve one confirmation for the enumerated set, manifest order, N single-id dispatches, continue-then-HALT, and the three named connector halt codes.
- [ ] Verify the live already-resolved response before allowing any exact non-2xx idempotent classification.

## Hook enforcement

- [ ] Reuse/export the existing quote-aware shell segment splitter.
- [ ] Add `integration-write-non-canonical.ts` for PreToolUse Bash enforcement.
- [ ] Register the rule id and priority in `engine.ts`.
- [ ] Validate the Lens connector handoff schema, subroutine, command ownership, and resolve manifest-path equality.
- [ ] Keep read commands outside the write-lane gate.
- [ ] Add pure classifier tests and spawned Bash-hook tests, including compound commands and direct `_runner.ts` invocation.

## Artifact fidelity

- [ ] Add the non-authoritative markdown banner pointing to `annotations.latest.json`.
- [ ] Render the full target object as deterministic indented JSON while preserving the existing target summary.
- [ ] Add a `replacement_image` fixture containing URL, format, dimensions, sizes, and upload time.
- [ ] Assert the canonical JSON artifact shape is unchanged.

## Closure audit

- [ ] Add `integrations/lens/commands/verify-closures.ts` and register it as read-only.
- [ ] Return `resolvedWithProof`, `resolvedWithoutSuppliedProof`, and `manifestAppliedButNotResolved` deterministically.
- [ ] Add `connectors/verify-closures` and extend the connector handoff schema/fixture coverage.
- [ ] Keep `pull` defaulting to `open`.

## Framework-wide rename and documentation

- [ ] Update Lens and SEO Spider tests and READMEs.
- [ ] Update `integrations/docs/integration-contract.md`.
- [ ] Update every Lens connector invariant and provision/publish/resolve command example.
- [ ] Update `.claude/docs/reference-index.md` for the changed and newly added contract surfaces.
- [ ] Confirm no `confirmed-by-user` occurrence remains in live framework code/docs/tests.

## Verification

- [ ] Fixture: bare-id `lens resolve` fails with `LENS_CLOSURE_PROOF_REQUIRED` and issues no PATCH.
- [ ] Fixture: unreadable/malformed/wrong-schema/empty manifest fails with `LENS_CLOSURE_PROOF_INVALID`.
- [ ] Fixture: missing id or non-applied latest disposition fails with `LENS_CLOSURE_PROOF_MISMATCH`.
- [ ] Fixture: valid latest-round applied entry resolves and returns the exact proof reference.
- [ ] Fixture: valid connector handoff plus manifest succeeds end to end.
- [ ] Fixture: raw Lens write without a connector handoff is blocked at PreToolUse.
- [ ] Fixture: valid read commands remain allowed.
- [ ] Fixture: partial failure still dispatches the remaining ids and emits `LENS_RUNNER_COMMAND_FAILED` afterward.
- [ ] Fixture: closure audit classifies all three output sets.
- [ ] Run `bun test integrations/tests`.
- [ ] Run `bun run test:lens-connector`.
- [ ] Run the hook self-tests covering the new rule.
- [ ] Run `bun run integrations:verify` and `bun run framework:verify`.

## Rebuttal Addendum

Claude's central layering is correct and should survive synthesis: Lens-specific proof belongs at `lens resolve`, the generic runner guard should express only deliberate agent write intent, the connector keeps the operator-confirmation/N-dispatch contract, and the hook is an early structural blocker rather than an authority oracle. The current runner and connector contracts support that split. (`integrations/_runner.ts`, `assertWriteGuard`; `integrations/lens/commands/resolve.ts`, `resolve`; `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`, Steps 1-3)

I would make the following corrections before adopting Claude's direction:

1. **Argument-shape enforcement alone does not satisfy the locked connector-lane decision.** A direct caller can supply both Claude's proposed `--manifest` and `--acknowledge-write`; for the other seven commands in Lens's live `writeCommands`, acknowledgement is the only proposed distinguishing argument. Such calls would pass the hook without ever carrying connector structure, recreating the plan's lane-enforcement gap even though `resolve` itself would still be proof-safe. (`integrations/lens/index.ts`, `writeCommands`; `.claude/hooks/infrastructure/enforcement/normalize.ts`, Bash branch)

   Require `--connector-handoff <path>` for Lens writes and validate it against the existing Lens skill-local handoff schema, the command's owning `connectors/*` subroutine, and, for `resolve`, path equality between `inputs.applied_annotations_path` and the proof argument. The schema already models `connectors/provision`, `connectors/publish`, and `connectors/resolve`, and its resolve branch already requires `applied_annotations_path`; the validator must additionally require the expected subroutine because `subroutines` is not globally required by the schema. (`.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`, `subroutines` and resolve `allOf` branch)

   This is still structural evidence, not proof that the connector is actively executing. Claude is right that normalized Bash state carries only the command and raw input, with no active skill/subroutine provenance. The plan and diagnostics must state that limitation explicitly rather than claiming caller identity. (`.claude/hooks/infrastructure/enforcement/normalize.ts`, Bash branch; `.claude/hooks/types/index.ts`, `NormalizedInvocation`)

2. **Do not copy Lens's eight write commands into a static hook declaration.** The authoritative list already exists as `lens.writeCommands`; a second list would drift whenever the integration registry changes. The classifier should consume that live list, and its fixtures should cover both canonical runner spellings and compound commands using the existing quote-aware segmenter. (`integrations/lens/index.ts`, `lens.writeCommands`; `.claude/hooks/infrastructure/browser-policy.ts`, `splitShellSegments`)

3. **Use the established artifact name at the CLI boundary and a reusable production parser.** `--applied-annotations` is more precise than generic `--manifest` and matches the connector's durable `applied_annotations_path` vocabulary. The executable schema check currently exists only in the refine fixture verifier, while the connector fixture helper performs an unchecked cast before selecting the last round; neither is a production boundary parser shared by `resolve` and the audit read. (`.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`, input `applied_annotations_path`; `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`, `isManifest`; `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`, `enumerateResolvableIds`)

   A single-purpose `closure-proof.ts` remains preferable to adding another unrelated responsibility to `shared.ts`: both `resolve` and the new read command need the same strict `applied-annotations-v1` parser, latest-round authorization lookup, all-round audit lookup, and proof-reference builder. The live producer contract supplies the schema id, append-only rounds, pinned entry fingerprint, and exact disposition enum needed for that module. (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`, Step 8 and pinned fingerprint recipe)

4. **The idempotent re-run rule is not yet "unaffected."** Proof validation can be repeated safely, but the remote already-resolved classification is explicitly pending live verification. The live HTTP helper throws `LensHttpError` for non-2xx responses, while the connector prose tentatively permits a specifically named already-resolved 4xx. Synthesis should preserve this as a required verification item and permit only an exact tested code, never a broad 4xx-as-success path. (`integrations/lens/shared.ts`, `LensHttpError` and `lensRequestJson`; `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`, Step 3)

5. **Make the audit output and artifact location explicit.** Claude's narrower resolved-set focus is sufficient for the locked deliverable and is a useful scope correction to my independent position: `manifestAppliedButNotResolved` can be omitted. The command should still partition the resolved set into `resolvedWithProof` and `resolvedWithoutSuppliedProof`, because a per-id boolean does not give callers a deterministic unproven-closure collection. If its output is to live beside pull artifacts, the command must join `artifactScopedCommands`; today only `pull` receives project-scoped artifact placement. (`integrations/lens/index.ts`, `artifactScopedCommands`; `integrations/_runner.ts`, `resolveArtifactDir` and `runIntegrationCli`)

6. **Render the whole target payload, not a field-specific subset.** The acceptance criterion says no emitted artifact may silently drop client-supplied payloads. Rendering deterministic indented JSON for `annotation.target` meets that contract without maintaining another payload-field allowlist, while the current markdown renders only a short target summary. (`integrations/lens/shared.ts`, `formatTargetSummary` and `buildLensMarkdown`)

The remaining naming choice is low risk but I retain `--agent-acknowledged-write`: it names both the actor and the fact being recorded, whereas `--acknowledge-write` reads as an imperative without identifying whose acknowledgement it represents. Both are materially more honest than the current human-confirmation claim; synthesis can choose the former without changing the architecture. (`integrations/_runner.ts`, `assertWriteGuard`)

## Addendum Log

- 2026-07-13: Scaffold created at import.
- 2026-07-13: Added Codex's independent planning position grounded in the runner, Lens proof/artifact surfaces, connector contracts, hook engine, and integration tests.
- 2026-07-13: Planning rebuttal round 1 accepted the shared layering, required structural handoff validation over argument-only hook checks, preserved the unresolved idempotency verification, and narrowed the audit output to the resolved set.
