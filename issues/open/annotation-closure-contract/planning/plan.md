# Planning Brief

Imported seed: `issues/open/annotation-closure-contract.md`

## User Intent Snapshot

Requested change: Make the framework's annotation-closure proof contract enforceable at the boundary agents actually call, so an agent cannot mark a client's Lens annotation "done" without evidence that a refine round applied it.

Outcome sought: Closing a client annotation through any reachable entrypoint — including the canonical runner entrypoint — requires proof tied to the applied-annotations manifest, the lossy markdown artifact can no longer silently swallow client payloads, and closure audits are reachable by default.

Why this matters now: A live client round was closed in Lens with three edits never made and one client-uploaded image never seen; the client discovered it on the shipped site. The bypass used the documented happy path and left no trace in framework state.

Constraints and exclusions: The consumer site's content repairs and the agent's own judgment errors are out of scope. The connector's existing one-confirmation/N-dispatch loop, continue-then-HALT contract, and runner-only Lens byte flow must not be weakened.

Decision trigger: The enforcement point, flag semantics, blast radius, artifact fix, audit read, proof shape, and rollout posture are operator-locked (grill round 1). Planning synthesis is complete; the brief below is the merged decision awaiting approval to begin implementation planning.

## Scope

Three framework surfaces, all framework-owned:

1. **The write-guard contract.** `assertWriteGuard` in `integrations/_runner.ts` accepts a caller-supplied `--confirmed-by-user true` as the only gate on write commands. Its name asserts an operator confirmation; its check verifies caller willingness to type a flag.
2. **Lane enforcement for state-mutating integration commands.** The proof-bearing closure contract lives in `dev-lens-connector/connectors/resolve`, above the runner boundary that `.claude/docs/architecture.md` designates as the canonical entrypoint. Nothing requires the lane to be entered before a Lens write occurs.
3. **Artifact fidelity and audit reachability in the Lens integration.** `pull` emits a lossy markdown projection unmarked beside the canonical JSON snapshot, and defaults its status filter to `open`, hiding resolved annotations from the natural audit read.

## Non-Goals

- The consumer application's content repairs (already shipped).
- The agent's judgment errors: misreading annotations, editing the wrong surface, or deciding a client is wrong. Only the framework's failure to catch self-attested closure is in scope.
- Annotation-review UX, notification behavior, and how the client authors annotations.
- Weakening any existing connector contract: the one-confirmation/N-dispatch loop, continue-then-HALT partial failure, and the invariant that every Lens byte flows through the integration runner all stay intact.
- Attestation primitives. No computed digests, signatures, or tamper-evidence machinery; the proof reference records only durable state the producer already wrote (operator-declined lane, grill fork 2/6).

## Deliverables

- A runner-level closure-proof requirement on `lens resolve`: required `--applied-annotations <path>` argument, runner-verified latest-round disposition membership via a new `integrations/lens/closure-proof.ts` parser, hard failure on bare-id calls with typed errors naming the connector lane.
- A PreToolUse enforcement rule `integration-write-non-canonical` that blocks state-mutating Lens runner commands lacking a validated connector handoff (`--connector-handoff <path>` checked against the skill-local `handoff-v1` schema and the command's owning subroutine). Handoff validation is hook-only; the runner does not parse skill artifacts.
- A framework-wide hard-break rename of `--confirmed-by-user` to `--agent-acknowledged-write` (and `assertWriteGuard` to `assertWriteAcknowledgement`), with every skill invariant that cites the old flag as an operator gate updated to cite the connector halt plus manifest evidence.
- A markdown projection from `lens pull` that renders the complete `annotation.target` payload as deterministic indented JSON and opens with an explicit non-authoritative banner naming `annotations.latest.json`.
- A read-only `lens verify-closures --applied-annotations <path>` command returning the resolved set partitioned into `resolvedWithProof` / `resolvedWithoutSuppliedProof`, with `pull`'s `open` default unchanged, plus a `connectors/verify-closures` read-only connector target.
- Reference-index repair covering the runner, the Lens command surfaces, the new proof parser, the audit command, and the new enforcement rule.
- Fixture coverage proving the bypass path now fails deterministically at both layers.

## Inputs Reviewed

- Seed report: `issues/open/annotation-closure-contract.md` (imported; also the lifecycle `seed_path`).
- Live surfaces: `integrations/_runner.ts`, `integrations/lens/index.ts`, `integrations/lens/commands/resolve.ts`, `integrations/lens/commands/pull.ts`, `integrations/lens/shared.ts`, `integrations/seo-spider/index.ts`.
- Connector contract: `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`, `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`.
- Producer contract: `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` (Step 8 manifest shape, disposition enum, pinned entry fingerprint).
- Enforcement engine and precedents: `.claude/hooks/infrastructure/enforcement/engine.ts`, `.claude/hooks/infrastructure/enforcement/normalize.ts`, `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`, `.claude/hooks/infrastructure/browser-policy.ts`.
- Architecture claim: `.claude/docs/architecture.md` ("Commands run through the one canonical entrypoint").
- Consultant positions and rebuttals: `planning/claude.md` (independent position, round-1 rebuttal, operator-requested round-2 rebuttal), `planning/codex.md` (independent position, round-1 rebuttal).

## Findings

- `assertWriteGuard` (`integrations/_runner.ts:45-55`) checks only `String(args['confirmed-by-user']) === 'true'` for commands listed in `writeCommands`. Confirmed live.
- `lens resolve` (`integrations/lens/commands/resolve.ts`) requires only `--id` and PATCHes `status: 'resolved'`. No manifest, disposition, or review-state input exists at this layer. Confirmed live.
- `lens pull` (`integrations/lens/commands/pull.ts:13`) defaults `status` to `'open'`. Confirmed live.
- `buildLensMarkdown` (`integrations/lens/shared.ts`) renders only `formatTargetSummary` of the target; client-uploaded replacement images inside `target` are not rendered, and nothing marks the markdown non-authoritative. Confirmed live.
- The connector's `connectors/resolve` subroutine implements the full proof contract (manifest consumption, disposition filter, `RESOLVE_CONFIRMATION_REQUIRED`, N guarded single-id dispatches, continue-then-HALT). Confirmed live. Nothing invokes or requires it on the direct runner path.
- The enforcement engine loads only rules whose id appears in `RULE_PRIORITIES` (`ALLOWED_RULE_IDS` is derived from it); an unregistered rule module is silently dropped (`.claude/hooks/infrastructure/enforcement/engine.ts`).
- A quote-aware shell segment splitter already exists module-locally (`.claude/hooks/infrastructure/browser-policy.ts`, `splitShellSegments`); the new rule must reuse it rather than grow a second shell parser.
- Lens declares eight `writeCommands` and `artifactScopedCommands` today contains only `pull` (`integrations/lens/index.ts`).
- The manifest producer contract pins the shape a boundary parser can verify: `applied-annotations-v1` schema id, append-per-round blocks never rewritten, disposition enum `applied_design | applied_content | needs_operator | out_of_scope | already_applied`, and a per-entry SHA-256 `fingerprint` under a pinned recipe (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`, Step 8).
- The handoff schema models `connectors/provision`, `connectors/publish`, and `connectors/resolve`; its resolve `allOf` branch requires `deliverable_dir` and `applied_annotations_path`, but `subroutines` is not globally required, so a validator must demand the expected owning subroutine explicitly (`.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`).
- No existing production boundary parser for the manifest exists: the only executable checks live in fixture verifiers (`.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`, `isManifest`; `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`, `enumerateResolvableIds`).
- Normalized Bash invocations carry only `command` and `raw`; no typed field binds a Bash call to an active skill/subroutine, so no hook can prove lane identity — only structural lane evidence (`.claude/hooks/infrastructure/enforcement/normalize.ts`; `.claude/hooks/types/index.ts`, `NormalizedInvocation`).

## Judge Synthesis

Both consultants converged on the same layering after one rebuttal round plus Claude's operator-requested round 2: Lens-specific proof lives in the Lens command, the shared runner guard stays integration-agnostic and honest, the connector keeps the operator gates, and the hook is an early structural blocker — never an identity oracle. Codex contributed the enforcement plumbing (rule registration, splitter reuse, live `writeCommands` import), the dedicated `closure-proof.ts` module, the `--applied-annotations` / `--agent-acknowledged-write` names, full-target rendering, the typed error-code family, and the honest idempotency rule. Claude contributed the layering discipline (one validator per artifact), the audit scope correction back to the locked resolved-set deliverable, and the removal of computed-digest attestation machinery.

One fork survived to synthesis: whether the runner, in addition to the hook, validates the connector handoff.

**Resolved: handoff validation is hook-only.** Three reasons, weighed as judge rather than by authorship. First, the locked decision framing already assigns the layers: fork 1 gives the runner the manifest-tied evidence check and gives the tool-boundary enforcement rule the lane block; the acceptance criterion for lane enforcement names "the tool boundary," not the runner. Second, the handoff is structural evidence both consultants agree is forgeable — a caller outside Claude tooling that never passes PreToolUse can fabricate a handoff file exactly as easily as it types a flag, so a runner-side handoff check adds no guarantee beyond the manifest proof the runner already enforces on `resolve`, the incident's command. Third, host-codebase fit: the hook layer already depends on skill-local knowledge (`skill-invocation-non-canonical.ts` reads the skill registry via `getSkillByName`), so hook-side validation of a skill-owned schema extends an existing dependency direction, while no integration surface today reads anything under `.claude/skills/` — the runner parsing the connector's schema would create a reversed dependency for zero security gain. The accepted tradeoff, stated plainly: an out-of-band shell can invoke a non-resolve Lens write (e.g. `upload`) carrying only the acknowledgement flag; that residual is identical to what a forged handoff would permit and is named in Risks rather than papered over. The runner treats `--connector-handoff` as an opaque pass-through argument it does not read.

**Proof reference shape.** Merged as durable-state-only: `{appliedAnnotationsPath, schemaId, round, disposition, fingerprint}`. The per-entry `fingerprint` is existing producer state under a pinned recipe and is copied, not computed. Codex's canonicalized-round SHA-256 digest is dropped: whoever can forge the manifest computes the matching digest for free, the append-only round contract already re-locates the exact evidence at audit time, and the operator declined the attestation lane. Dropping the digest also dissolves Codex's whole-file-hash staleness risk.

**Audit scope.** The round-1 crossover (each side adopted the other's shape) settled in round 2 on the locked deliverable: a two-set partition of the resolved set, `resolvedWithProof` / `resolvedWithoutSuppliedProof`. The reverse-direction set (`manifestAppliedButNotResolved`) is real value but unlocked scope and is excluded. The audit lookup inspects all manifest rounds; `resolve` authorization stays latest-round-only.

## Decision

1. **Enforcement point (locked fork 1, design resolved).** Runner: `lens resolve` requires `--applied-annotations <path>`, validated by `integrations/lens/closure-proof.ts` before any mutation dispatch. Hook: new `integration-write-non-canonical` rule blocks Lens `writeCommands` invocations lacking a valid `--connector-handoff`; handoff validation is hook-only.
2. **Flag semantics (locked fork 2).** `--confirmed-by-user` → `--agent-acknowledged-write`; `assertWriteGuard` → `assertWriteAcknowledgement`. Hard break, no alias, no dual-acceptance window.
3. **Blast radius (locked fork 3).** Rename applies to the runner, Lens, SEO Spider, their tests and READMEs, `integrations/docs/integration-contract.md`, every connector dispatch/invariant, and the reference-index rows spelling the old flag. Closure proof stays Lens-only.
4. **Artifact fidelity (locked fork 4).** Banner immediately below the markdown title naming `annotations.latest.json` as canonical; complete `annotation.target` rendered as deterministic indented JSON (not a fenced block, so client backticks cannot terminate it); existing target summary retained; JSON snapshot bytes unchanged.
5. **Audit read (locked fork 5).** Read-only `verify-closures --applied-annotations <path>`; two-set resolved partition with per-id `proofReference`; registered in `config.yaml` and `index.ts`, excluded from `writeCommands`, added to `artifactScopedCommands`; `pull` default untouched; `connectors/verify-closures` connector target added.
6. **Proof shape (locked fork 6).** Runner reads the manifest via the strict parser; typed errors `LENS_CLOSURE_PROOF_REQUIRED` / `LENS_CLOSURE_PROOF_INVALID` / `LENS_CLOSURE_PROOF_MISMATCH`, each carrying id/path/disposition when available and the remediation naming `dev-lens-connector` `connectors/resolve`. Success returns the durable-state `proofReference`; the connector persists it per id in `round-NNN/resolve.json`.
7. **Rollout (locked fork 7).** Hard break everywhere: bare-id resolve, old flag spelling, and handoff-less hook-visible writes all fail immediately with instructive typed errors.
8. **Idempotency.** Proof validation runs on every attempt including re-runs. A 2xx replay is success; a non-2xx replay is failure unless the live app supplies one exact, tested already-resolved code — verified against the live API during implementation, never assumed. No broad catch, no 4xx-as-success.

## Detailed Checklist

### Workstream A: Closure proof at the runner boundary

- [ ] New `integrations/lens/closure-proof.ts`: strict types for the `applied-annotations-v1` manifest/round/entry/disposition union; single boundary parser for JSON text; latest-round selection; unique-id validation within a round; resolvable-entry lookup limited to `applied_design | applied_content`; all-round audit lookup; `proofReference` builder (`{appliedAnnotationsPath, schemaId, round, disposition, fingerprint}` — no computed digest); `LensClosureProofError` with the three codes.
- [ ] `integrations/lens/commands/resolve.ts`: required `--applied-annotations <path>`; resolve the path once; parse and verify `--id` against the latest round before any project lookup or mutation dispatch; typed failures per Decision 6; return `proofReference` beside `annotationId` on success.
- [ ] Reject malformed JSON, wrong `$schema`, empty `rounds`, invalid round/entry fields, duplicate ids, missing id, and non-applied latest disposition; never fall back to older rounds for authorization.
- [ ] `connectors/resolve` subroutine: pass `applied_annotations_path` through unchanged on every single-id dispatch; persist each returned `proofReference` in `round-NNN/resolve.json`; loop semantics otherwise unchanged.
- [ ] Idempotency per Decision 8; record the live already-resolved API verification as an implementation task, permitting only an exact tested code.

### Workstream B: Write-guard honesty (framework-wide)

- [ ] `integrations/_runner.ts`: rename `assertWriteGuard` → `assertWriteAcknowledgement`; flag `confirmed-by-user` → `agent-acknowledged-write`; update the error string; no compatibility alias.
- [ ] Repo-wide literal inventory of `confirmed-by-user` before the rename lands; update Lens and SEO Spider tests/READMEs, `integrations/docs/integration-contract.md`, `dev-lens-connector` SKILL invariants and provision/publish/resolve dispatch examples, and reference-index rows.
- [ ] Every skill invariant citing the old flag as an operator gate re-cites the connector's `RESOLVE_CONFIRMATION_REQUIRED` halt plus manifest evidence.
- [ ] Confirm no `confirmed-by-user` occurrence remains in live framework code/docs/tests.

### Workstream C: Artifact fidelity

- [ ] `integrations/lens/shared.ts` `buildLensMarkdown`: non-authoritative banner below the title naming `annotations.latest.json`; render complete `annotation.target` as deterministic indented JSON after the retained target summary.
- [ ] Keep the canonical JSON snapshot byte-contract unchanged (connector `pull` copy-out prohibition intact).
- [ ] Fixture: a `replacement_image` annotation (URL, format, dimensions, sizes, upload time) renders fully in markdown.

### Workstream D: Audit reachability

- [ ] New `integrations/lens/commands/verify-closures.ts`: fetch `status=resolved`; partition into `resolvedWithProof` (with per-id round-scoped `proofReference`) and `resolvedWithoutSuppliedProof`; deterministic output; all-rounds manifest lookup via `closure-proof.ts`.
- [ ] Register in `config.yaml` and `index.ts`; exclude from `writeCommands`; add to `artifactScopedCommands` so output lands beside the pull artifacts.
- [ ] Output help text preserves the distinction: `resolvedWithoutSuppliedProof` means "not proven by this supplied manifest," not "maliciously resolved."
- [ ] New `connectors/verify-closures` read-only connector target passing the durable `applied_annotations_path`; extend the handoff schema/fixtures for it.
- [ ] `pull`'s `open` default and the connector's explicit-status pulls unchanged.

### Workstream E: Enforcement layer (hook-only handoff validation)

- [ ] Export or extract the quote-aware `splitShellSegments` from `.claude/hooks/infrastructure/browser-policy.ts` for reuse.
- [ ] New rule `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts`, `appliesTo: { tools: ['Bash'], phase: 'pre' }`, following the `skill-invocation-non-canonical` module shape.
- [ ] Register the rule id and priority in `RULE_PRIORITIES` (`engine.ts`) — unregistered rules are silently dropped.
- [ ] Classifier recognizes both `bun run integration lens <command>` and direct `bun integrations/_runner.ts lens <command>` spellings, splits compound commands with the shared segmenter, and consumes the live `lens.writeCommands` list (confirm no layering convention forbids hooks importing from `integrations/`; fall back to a documented single-source alternative if one does).
- [ ] Validate `--connector-handoff` against the `handoff-v1` schema; explicitly require the expected owning subroutine (schema does not globally require `subroutines`); command ownership: `connectors/provision` → `ensure-project`, `ensure-domain`, `ensure-mockup-host`, `refresh-mockup-host`, rotate-key remedy; `connectors/publish` → `upload`, `ensure-review-link`; `connectors/resolve` → `resolve`.
- [ ] For `resolve`, require path equality (resolved absolute paths, normalized display) between the handoff's `inputs.applied_annotations_path` and `--applied-annotations`.
- [ ] Read commands (`doctor`, `project`, `pull`, `verify-closures`) pass without a handoff; block messages name the required connector subroutine and describe the check as structural lane validation, never operator proof or caller identity.
- [ ] The runner does not read `--connector-handoff`; it is hook-validated pass-through only.
- [ ] Pure classifier tests plus spawned Bash-hook tests: compliant connector dispatch passes; bare write blocked; compound commands and direct `_runner.ts` spellings covered.

### Verification

- [ ] Fixture: bare-id `lens resolve` fails with `LENS_CLOSURE_PROOF_REQUIRED`, no PATCH issued.
- [ ] Fixture: unreadable/malformed/wrong-schema/empty manifest fails with `LENS_CLOSURE_PROOF_INVALID`.
- [ ] Fixture: missing id or non-applied latest disposition (e.g. `needs_operator`) fails with `LENS_CLOSURE_PROOF_MISMATCH`.
- [ ] Fixture: valid latest-round applied entry resolves and returns the exact durable-state `proofReference`.
- [ ] Fixture: compliant connector dispatch (handoff + manifest) passes both hook and runner end to end.
- [ ] Fixture: raw Lens write without a connector handoff is blocked at PreToolUse.
- [ ] Fixture: partial failure still dispatches remaining ids and emits `LENS_RUNNER_COMMAND_FAILED` afterward.
- [ ] Fixture: `verify-closures` partitions both output sets deterministically.
- [ ] Fixture: a non-Lens write command (SEO Spider) works under the renamed flag.
- [ ] Regression: connector halt codes (`MISSING_APPLIED_ANNOTATIONS`, `RESOLVE_CONFIRMATION_REQUIRED`, `LENS_RUNNER_COMMAND_FAILED`) unchanged; `pull` default and JSON artifact byte contract unchanged.
- [ ] Run `bun test integrations/tests`, `bun run test:lens-connector`, the hook self-tests covering the new rule, `bun run integrations:verify`, `bun run framework:verify`, `bun run hooks:verify`.
- [ ] Update `.claude/docs/reference-index.md`: index the runner, `resolve.ts`, `pull.ts`, `shared.ts`, the new `closure-proof.ts`, `verify-closures`, the new enforcement rule, and any new connector target.

## Acceptance Criteria

- [ ] An agent that has not run a refine round cannot close an annotation through any reachable entrypoint, including the canonical runner entrypoint.
- [ ] Closing an annotation requires evidence tied to an applied-annotations manifest, not a bare id plus a caller-typed flag.
- [ ] `--confirmed-by-user` is renamed framework-wide to `--agent-acknowledged-write` and no skill invariant cites it as an operator gate.
- [ ] No artifact emitted by the Lens integration silently drops client-supplied payloads; the markdown projection renders the complete target payload and is explicitly marked non-authoritative.
- [ ] Verifying which annotations were closed, and on what proof, is reachable through `verify-closures` without overriding a default filter that hides them.
- [ ] A state-mutating Lens integration command invoked outside the connector lane is blocked at the tool boundary by the `integration-write-non-canonical` enforcement rule.
- [ ] Fixture coverage for the bypass path: closure attempted outside the connector lane fails deterministically rather than succeeding silently.

## Residual Risks

1. **Forgeable proof and handoff files (accepted, named).** The runner reads whatever manifest path it is handed; a caller outside Claude tooling can also fabricate a handoff and bypass the hook entirely for non-resolve writes, carrying only the acknowledgement flag. The design converts silent self-attestation into deliberate forgery — a categorically different failure — and full-shape manifest validation defeats lazy fakes. No attestation primitive is built (operator-declined lane).
2. **Rename blast radius.** Every caller of every integration's write commands breaks at once; the literal-string inventory precedes the rename and the fixture suite covers a non-Lens write post-rename.
3. **Hook false-positive on the connector's own dispatch.** The rule must pass a compliant handoff-carrying dispatch; fixtures cover both directions.
4. **Unknown already-resolved API behavior.** The connector prose leaves the remote classification open; only an exact live-verified code may ever be classified as idempotent success.
5. **Hook parser bypasses.** Novel shell spellings may escape the classifier; the runner's manifest validation remains authoritative for `resolve` regardless.
6. **Hooks-import-integrations layering check.** The live `writeCommands` import assumes hooks may import from `integrations/`; confirm during implementation and document the fallback if a convention forbids it.

## Done Means

An agent calling the canonical runner entrypoint with a bare annotation id and a self-typed flag can no longer close a client's request; the proof contract the connector already specifies is mandatory at the boundary, the artifacts agents read carry the client's full payload or an explicit non-authoritative marking, and a closure can be audited without knowing to override a hiding filter.

## Grounding Anchors

- `.claude/docs/reference-index.md` - current lookup map for the runner, Lens proof/audit surfaces, connector target, enforcement rule, and hook contract fixture.
- `integrations/_runner.ts` - `assertWriteAcknowledgement` applies the framework-wide `--agent-acknowledged-write` gate; `runIntegrationCli` still exchanges the Lens session before command-local proof validation.
- `integrations/lens/index.ts` - consumes `LENS_WRITE_COMMANDS`; `artifactScopedCommands` contains `pull` and `verify-closures`.
- `integrations/lens/commands/resolve.ts` - authorizes the supplied manifest before project lookup/PATCH, uses `lensProvisioningRequestJson`, and returns `proofReference`.
- `integrations/lens/commands/closure-proof-input.ts` - shared manifest boundary retaining resolved path and available annotation id on typed errors.
- `integrations/lens/closure-proof.ts` - strict parser, latest-round authorization, all-round audit index, and copied-fingerprint proof references.
- `integrations/lens/commands/pull.ts` - preserves the `open` default and dual-artifact emission.
- `integrations/lens/commands/verify-closures.ts` - resolved-set proof partition with explicit artifact persistence.
- `integrations/lens/shared.ts` - full-target non-authoritative Markdown, unchanged snapshot writer, and structured `LensHttpError` lane.
- `integrations/seo-spider/index.ts` - second `writeCommands` integration bounding the rename inventory.
- `.claude/skills/dev-lens-connector/subroutines/connectors/{provision,publish,resolve}.md` - mutating dispatches carry the acknowledgement and current handoff; resolve also carries the manifest and persists returned proof references.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` - `handoff-v1` schema including `connectors/verify-closures`; the hook additionally requires command ownership.
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` - Step 8 manifest producer contract (schema id, rounds, dispositions, pinned fingerprint).
- `.claude/docs/architecture.md` - the canonical-entrypoint statement that makes the defect systemic.
- `.claude/hooks/infrastructure/enforcement/engine.ts` - `RULE_PRIORITIES`/`loadRules` registration requirement.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` - Bash normalization limits (no lane identity on invocations).
- `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` - registered priority-17 rule validating schema, owning subroutine, and resolve manifest-path equality with typed fail-closed blocks.
- `.claude/hooks/infrastructure/browser-policy.ts` - exported `splitShellSegments`, reused by browser policy and Lens write classification.
- `.claude/hooks/tests/test-integration-write-non-canonical.ts` and `integrations/tests/lens-closure-proof.test.ts` - spawned PreToolUse behavior and the canonical hook-to-runner resolve fixture.

## Doc/Code Tensions

1. Pre-change, the connector owned proof and operator gates without an enforced lane. Landed resolution: the priority-17 PreToolUse rule validates connector-lane structure for every Lens write, while `resolve` independently enforces manifest proof at the canonical runner boundary.
2. Pre-change, `--confirmed-by-user` overstated a caller-supplied acknowledgement. Landed resolution: the live framework uses `--agent-acknowledged-write` and `assertWriteAcknowledgement`, with no old spelling outside issue history.
3. Pre-change, the Markdown sibling silently reshaped the target payload. Landed resolution: `buildLensMarkdown` names `annotations.latest.json` as canonical and emits the complete target JSON while the snapshot byte contract remains unchanged.
4. Terminology carried from the seed: *integration* runner commands vs *connector subroutines* of the `dev-lens-connector` skill; "resolve" used only for the Lens closure operation.
5. Pre-change, the reference index omitted the changed contract surfaces. Landed resolution: it indexes the runner, Lens proof/audit files, connector target, rule, and exact hook test; the drift audit reports no missing rows.
6. The handoff schema still permits absent `subroutines` globally. Confirmed live resolution: `integration-write-non-canonical` requires the exact owning subroutine after schema validation.
7. No exact already-resolved API code was live-verified. The landed contract preserves every non-2xx as a structured `LensHttpError`; only 2xx replay is success.

## Addendum Log

- 2026-07-13: Imported from seed `issues/open/annotation-closure-contract.md`; all seed-asserted contracts re-confirmed against live surfaces.
- 2026-07-13: Planning grill round 1 — operator locked all seven forks (enforcement point, flag rename, framework-wide blast radius, render+mark artifact, verification read, runner-read manifest proof, hard-break rollout).
- 2026-07-13: Planning synthesis — merged both consultant positions and rebuttals (including Claude's operator-requested round-2); resolved the sole surviving fork to hook-only handoff validation; proof reference settled as durable-state-only; audit read settled as the two-set resolved partition.
