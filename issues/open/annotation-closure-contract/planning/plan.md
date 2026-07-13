# Planning Brief

Imported seed: `issues/open/annotation-closure-contract.md`

## User Intent Snapshot

Requested change: Make the framework's annotation-closure proof contract enforceable at the boundary agents actually call, so an agent cannot mark a client's Lens annotation "done" without evidence that a refine round applied it.

Outcome sought: Closing a client annotation through any reachable entrypoint — including the canonical runner entrypoint — requires proof tied to the applied-annotations manifest, the lossy markdown artifact can no longer silently swallow client payloads, and closure audits are reachable by default.

Why this matters now: A live client round was closed in Lens with three edits never made and one client-uploaded image never seen; the client discovered it on the shipped site. The bypass used the documented happy path and left no trace in framework state.

Constraints and exclusions: The consumer site's content repairs and the agent's own judgment errors are out of scope. The connector's existing one-confirmation/N-dispatch loop, continue-then-HALT contract, and runner-only Lens byte flow must not be weakened.

Decision trigger: The enforcement point, flag semantics, blast radius, artifact fix, audit read, proof shape, and rollout posture are operator-locked (grill round 1). Planning is done when the consultants have turned those locked decisions into one executable design with acceptance criteria the fixtures can check.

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

## Deliverables

- A runner-level closure-proof requirement on `lens resolve`: required manifest reference, runner-verified disposition membership, hard failure on bare-id calls with a typed error naming the connector lane.
- A PreToolUse enforcement rule mirroring `skill-invocation-non-canonical` that blocks state-mutating integration commands invoked outside the connector lane.
- A framework-wide rename of `--confirmed-by-user` to an honest agent-acknowledgement flag across all integration `writeCommands`, with every skill invariant that cites it as an operator gate updated.
- A markdown projection from `lens pull` that renders client-supplied payloads (replacement images at minimum) and carries an explicit non-authoritative banner pointing at the canonical JSON snapshot.
- A first-class closure-verification read returning the resolved set with its proof references, with `pull`'s `open` default unchanged.
- Fixture coverage proving the bypass path now fails deterministically.

## Inputs Reviewed

- Seed report: `issues/open/annotation-closure-contract.md` (imported; also the lifecycle `seed_path`).
- Live surfaces: `integrations/_runner.ts`, `integrations/lens/commands/resolve.ts`, `integrations/lens/commands/pull.ts`, `integrations/lens/shared.ts` (`buildLensMarkdown`, `writeLensArtifacts`).
- Connector contract: `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`.
- Architecture claim: `.claude/docs/architecture.md` ("Commands run through the one canonical entrypoint").
- Enforcement precedent: `.claude/hooks/infrastructure/enforcement/rules/` (no rule references integrations or Lens).

## Findings

- `assertWriteGuard` (`integrations/_runner.ts:45-55`) checks only `String(args['confirmed-by-user']) === 'true'` for commands listed in `writeCommands`. Confirmed live.
- `lens resolve` (`integrations/lens/commands/resolve.ts`) requires only `--id` and PATCHes `status: 'resolved'`. No manifest, disposition, or review-state input exists at this layer. Confirmed live.
- `lens pull` (`integrations/lens/commands/pull.ts:13`) defaults `status` to `'open'`. Confirmed live.
- `buildLensMarkdown` (`integrations/lens/shared.ts`) renders id, status, a `formatTargetSummary` of the target, comment, created, updated (plus resolved when present). Client-uploaded replacement images inside `target` are not rendered, and nothing marks the markdown non-authoritative. Confirmed live.
- The connector's `connectors/resolve` subroutine implements the full proof contract (manifest consumption, disposition filter, `RESOLVE_CONFIRMATION_REQUIRED`, N guarded single-id dispatches, continue-then-HALT). Confirmed live. Nothing invokes or requires it on the direct runner path.
- The enforcement-rule precedent `skill-invocation-non-canonical` exists for framework-skill invocation; no enforcement rule references the integration runner (grep over `.claude/hooks/infrastructure/enforcement/rules/` returned nothing for `lens`/`integration`).

## Decision Framing

All seven forks are operator-locked (grill round 1, 2026-07-13). Consultants inherit these as settled and do not re-open them:

1. **Enforcement point — both layers.** The runner's `lens resolve` itself requires manifest-tied evidence, AND a PreToolUse enforcement rule mirroring `skill-invocation-non-canonical` blocks direct invocation of state-mutating integration commands outside the connector lane.
2. **`--confirmed-by-user` — renamed agent acknowledgement.** The flag is renamed to an honest agent-acknowledgement name (exact name is a consultant design point), kept as a deliberate-write speed bump, and every skill invariant citing it as an operator gate is updated. The operator gate is the connector's `RESOLVE_CONFIRMATION_REQUIRED` halt plus the manifest evidence.
3. **Blast radius — framework-wide.** The flag rename and settled semantics apply to all integration `writeCommands`; closure-proof evidence itself stays Lens-only.
4. **Artifact fidelity — render and mark.** Client-supplied payloads (replacement images at minimum) are rendered into the markdown projection, AND it carries an explicit non-authoritative banner pointing at the canonical JSON snapshot.
5. **Audit reachability — first-class verification read.** `pull` keeps its `open` default; a named closure-verification read returns the resolved set with its proof references.
6. **Proof shape — runner reads the manifest.** `resolve` takes a required manifest reference (the refine round's `_applied-annotations.json`) and the runner itself verifies the id appears in the latest round block with disposition `applied_design`/`applied_content` before dispatching.
7. **Rollout — hard break.** Bare-id resolve fails immediately with a typed error naming the connector lane and the required evidence; no deprecation window.

Remaining design points for the consultant round: the renamed flag's exact name, the hook guard's recognition mechanism for the connector lane, the verification read's command shape and output contract, and how the runner-side manifest check composes with the connector's existing idempotent re-run rule.

## Detailed Checklist

### Workstream A: Closure proof at the runner boundary

- [ ] Design the required manifest-reference argument for `lens resolve` and the runner-side check: id present in the latest round block with disposition `applied_design`/`applied_content`.
- [ ] Specify the typed error for a bare-id resolve, naming the connector lane and the required evidence (hard break, no deprecation window).
- [ ] Update the connector's N single-id dispatch loop to pass the manifest reference; loop semantics otherwise unchanged.
- [ ] Compose the runner-side manifest check with the connector's idempotent re-run rule for already-resolved ids.

### Workstream B: Write-guard honesty (framework-wide)

- [ ] Choose the honest agent-acknowledgement flag name and rename across `assertWriteGuard` and all integration `writeCommands`.
- [ ] Inventory every skill invariant citing `--confirmed-by-user` as an operator gate and update it to cite the connector halt plus manifest evidence instead.

### Workstream C: Artifact fidelity

- [ ] Render client-supplied payloads (replacement images at minimum) into the markdown projection.
- [ ] Add the explicit non-authoritative banner pointing at the canonical JSON snapshot.
- [ ] Keep the canonical JSON snapshot byte-contract unchanged (connector `pull` copy-out prohibition intact).

### Workstream D: Audit reachability

- [ ] Design the first-class closure-verification read: command shape, proof-reference output contract.
- [ ] Keep `pull`'s `open` default and the connector's explicit-status pulls unchanged.

### Workstream E: Enforcement layer

- [ ] Specify the PreToolUse rule blocking state-mutating integration commands outside the connector lane, mirroring `skill-invocation-non-canonical`, including how the connector lane is recognized.

### Verification

- [ ] Fixture: closure attempted outside the connector lane fails deterministically.
- [ ] Fixture: connector-lane closure with a valid manifest still succeeds end to end.
- [ ] Regression: connector halt codes (`MISSING_APPLIED_ANNOTATIONS`, `RESOLVE_CONFIRMATION_REQUIRED`, `LENS_RUNNER_COMMAND_FAILED`) unchanged.

## Acceptance Criteria

- [ ] An agent that has not run a refine round cannot close an annotation through any reachable entrypoint, including the canonical runner entrypoint.
- [ ] Closing an annotation requires evidence tied to an applied-annotations manifest, not a bare id plus a caller-typed flag.
- [ ] `--confirmed-by-user` is renamed framework-wide to an agent-acknowledgement flag and no skill invariant cites it as an operator gate.
- [ ] No artifact emitted by the Lens integration silently drops client-supplied payloads; the markdown projection renders them and is explicitly marked non-authoritative.
- [ ] Verifying which annotations were closed, and on what proof, is reachable through a first-class verification read without overriding a default filter that hides them.
- [ ] A state-mutating integration command invoked outside the connector lane is blocked at the tool boundary by an enforcement rule.
- [ ] Fixture coverage for the bypass path: closure attempted outside the connector lane fails deterministically rather than succeeding silently.

## Done Means

An agent calling the canonical runner entrypoint with a bare annotation id and a self-typed flag can no longer close a client's request; the proof contract the connector already specifies is mandatory at the boundary, the artifacts agents read carry the client's full payload or an explicit non-authoritative marking, and a closure can be audited without knowing to override a hiding filter.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map used to locate the connector, refine, and hook surfaces (partial read: Skills section; Docs/Hooks rows located via targeted search).
- `integrations/_runner.ts` - `assertWriteGuard`, the only write gate at the runner layer.
- `integrations/lens/commands/resolve.ts` - the bare-id mutation primitive.
- `integrations/lens/commands/pull.ts` - the `open` default status filter and dual-artifact emission.
- `integrations/lens/shared.ts` - `buildLensMarkdown`/`writeLensArtifacts`, the lossy unmarked markdown projection.
- `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md` - the closure-proof contract this issue makes enforceable.
- `.claude/docs/architecture.md` - the canonical-entrypoint statement that makes the defect systemic.
- `.claude/hooks/infrastructure/enforcement/rules/` - searched surface establishing that no enforcement rule covers integration writes.

## Doc/Code Tensions

1. The connector claims gate ownership nothing enforces: `dev-lens-connector` owns the Lens operator gates and typed halts, but no surface requires the lane before a Lens write, while `.claude/docs/architecture.md` designates the runner as directly callable. Confirmed against both live surfaces.
2. `--confirmed-by-user` is named as a human gate and verified as caller-supplied string equality (`integrations/_runner.ts:45-55`). Confirmed.
3. The anti-reshaping rule binds the consumer, not the producer: `connectors/pull` prohibits reshaping on copy-out while `writeLensArtifacts` emits a reshaped lossy markdown sibling unmarked. Confirmed.
4. Terminology carried from the seed: *integration* runner commands vs *connector subroutines* of the `dev-lens-connector` skill; "resolve" used only for the Lens closure operation.

## Addendum Log

- 2026-07-13: Imported from seed `issues/open/annotation-closure-contract.md`; all seed-asserted contracts re-confirmed against live surfaces.
- 2026-07-13: Planning grill round 1 — operator locked all seven forks (enforcement point, flag rename, framework-wide blast radius, render+mark artifact, verification read, runner-read manifest proof, hard-break rollout).
