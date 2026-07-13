# Implementation Brief

## Inherited Intent Snapshot

Requested change: Enforce the annotation-closure proof contract at the boundaries agents actually call — runner-level manifest proof on `lens resolve`, hook-level connector-lane enforcement for all Lens writes, the honest `--agent-acknowledged-write` rename framework-wide, full-payload markdown fidelity, and a reachable `verify-closures` audit read.

Execution outcome sought: A bare-id `lens resolve` with a self-typed flag fails with a typed error at the runner; any Lens write outside the connector lane is blocked at PreToolUse; closures return and persist a durable `proofReference`; audits need no hidden filter override.

Why this implementation matters now: A live client round was closed with edits never made, through the documented canonical entrypoint, leaving no framework trace.

Constraints and exclusions: The connector's one-confirmation/N-dispatch loop, continue-then-HALT, and runner-only Lens byte flow stay intact. No attestation primitives. Handoff validation is hook-only; the runner never reads `--connector-handoff`. Hard break, no aliases.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths — concretely: reuse `lensProvisioningRequestJson` (unrenamed), `writeLensCommandArtifact`, `writeRoundArtifact`, Ajv 2020, and `splitShellSegments`; add no new dependency and no second manifest parser, shell parser, state writer, or command list.

Execution trigger: Implementation synthesis approved (`I-ready`).

## Implementation Scope

All eight planning decisions in `planning/plan.md` `## Decision`, executed as six ordered stages. Target surfaces: `integrations/_runner.ts`, `integrations/lens/` (new `closure-proof.ts`, `write-commands.ts`, `commands/verify-closures.ts`; changed `index.ts`, `config.yaml`, `commands/resolve.ts`, `shared.ts`), `integrations/tests/`, `integrations/seo-spider/` docs/tests, `integrations/docs/integration-contract.md`, `.claude/skills/dev-lens-connector/` (SKILL, schema, provision/publish/resolve subroutines, new verify-closures subroutine, fixture verifier), `.claude/hooks/infrastructure/` (browser-policy export, enforcement engine registration, new rule), `package.json` (`hooks:selftest` chain), `.claude/docs/reference-index.md`.

## Non-Goals

Inherited unchanged from `planning/plan.md` `## Non-Goals`: no consumer-site repairs, no agent-judgment scope, no annotation-authoring UX, no weakening of connector contracts, no computed digests or signatures. Additionally settled during implementation debate: no rename of `lensProvisioningRequestJson` (reuse as-is; avoid unrelated call-site churn), no relocation of `splitShellSegments` (export in place), no `manifestAppliedButNotResolved` reverse audit set.

## Deliverables

1. `integrations/lens/closure-proof.ts` — strict parser, latest-round authorization, all-round audit lookup, `proofReference` builder, `LensClosureProofError` (`LENS_CLOSURE_PROOF_REQUIRED` / `LENS_CLOSURE_PROOF_INVALID` / `LENS_CLOSURE_PROOF_MISMATCH`).
2. `resolve.ts` requiring `--applied-annotations`, validating before any project lookup or PATCH, dispatching the PATCH through the structured `LensHttpError` helper, returning `proofReference`.
3. Framework-wide hard rename `--confirmed-by-user` → `--agent-acknowledged-write`, `assertWriteGuard` → `assertWriteAcknowledgement`.
4. `buildLensMarkdown` banner + complete `annotation.target` rendered as indented deterministic JSON; snapshot bytes untouched.
5. `integrations/lens/commands/verify-closures.ts` (read-only two-set partition, persisted artifact) + `connectors/verify-closures` target.
6. Connector propagation: every mutating provision/publish/resolve dispatch gains `--connector-handoff`; resolve dispatch gains `--applied-annotations` and persists `proofReference` per id.
7. `integrations/lens/write-commands.ts` leaf constant; new enforcement rule `integration-write-non-canonical` (hook-only handoff validation, fail-closed).
8. Reference-index repair and the full fixture/verification battery.

## Risks

1. **Critical — fail-open hook.** `runEnforcement` converts a thrown rule error into a warning and continues (`.claude/hooks/infrastructure/enforcement/engine.ts`, `runEnforcement`). Every expected invalid state (missing flag, unreadable/invalid handoff JSON, schema error, wrong owning subroutine, unsafe path, resolve manifest-path mismatch) returns a typed block result, never throws; branch-complete unit plus spawned-hook tests prove each blocks.
2. **Critical — hook blocks the canonical lane if propagation lags.** Live provision/publish/resolve dispatches carry no `--connector-handoff` today; the rule must land only after Stage 3 updates every mutating dispatch, and fixtures cover the full command-to-owner map (`.claude/skills/dev-lens-connector/subroutines/connectors/provision.md`; `publish.md`; `resolve.md`).
3. **High — two silent registration traps.** An id absent from `RULE_PRIORITIES` is silently dropped by `loadRules` (`engine.ts`); a hook test file not appended to the `hooks:selftest` chain never runs (`package.json`). Mitigation: the rule's test asserts presence via `listRules()` and joins the chain.
4. **High — artifact scoping is not persistence, and the writer nests.** `artifactScopedCommands` only scopes `ctx.artifactDir`; `verify-closures` must call `writeLensCommandArtifact` itself, with a payload that omits `projectId` (the helper nests output under `payload.projectId` when present), and the test asserts the exact on-disk path and bytes (`integrations/_runner.ts`, `resolveArtifactDir`; `integrations/lens/shared.ts`, `writeLensCommandArtifact`).
5. **High — idempotency needs the structured error lane.** `lensRequestJson` throws a plain `Error`; only `lensProvisioningRequestJson` throws `LensHttpError` with status/code (`integrations/lens/shared.ts`). Resolve's PATCH switches helpers; no already-resolved success is classified until one exact live-verified code lands with a fixture.
6. **Medium — rename blast radius.** 81 occurrences of `confirmed-by-user` across 18 files at inventory time; `integrations/tests/lens.test.ts` alone asserts the exact `writeCommands` array. Stage 0 exits only on a green integrations suite.
7. **Medium — classifier misses or over-blocks.** Both write integrations name their mutation `resolve` (`integrations/seo-spider/index.ts`, `writeCommands`), so the classifier keys on the `lens` integration positional; recognized shapes are exactly `bun run integration lens <cmd>` and `bun integrations/_runner.ts lens <cmd>` (slash-normalized), per split segment, flags in both `--flag value` and `--flag=value` forms. Novel spellings escaping the classifier are accepted residual: the runner's manifest proof stays authoritative for `resolve`.
8. **Medium — Windows path equality.** The resolve handoff/manifest path comparison uses `path.resolve` normalization and case-insensitive comparison on win32, printing both originals in the block message.
9. **Medium — auth exchange precedes proof.** `runIntegrationCli` performs the session exchange before the command runs and `resolve` is not credential-tolerant (`integrations/_runner.ts`; `integrations/lens/index.ts`, `credentialTolerantCommands`). Accepted: the enforced boundary is "no project lookup, no PATCH before proof," not "no HTTP."

## Ordered Execution Structure

### Stage 0 — Gated hard rename (Workstream B)

- [x] `integrations/_runner.ts`: `assertWriteGuard` → `assertWriteAcknowledgement`; `confirmed-by-user` → `agent-acknowledged-write`; error string updated; no alias.
- [x] Update `integrations/tests/runner.test.ts`, `lens.test.ts`, `seo-spider.test.ts` (including exact `writeCommands` assertions).
- [x] Update `integrations/lens/README.md`, `integrations/seo-spider/README.md`, `integrations/docs/integration-contract.md`, `.claude/docs/reference-index.md` rows spelling the old flag.
- [x] Update `dev-lens-connector` `SKILL.md` + `provision.md` + `publish.md` + `resolve.md`: renamed flag in every dispatch example; every invariant citing the old flag as an operator gate re-cites the `RESOLVE_CONFIRMATION_REQUIRED` halt plus manifest evidence.
- [x] Gate: `bun test integrations/tests` green; `confirmed-by-user` grep hits only under `issues/`. No later stage begins before this gate.

### Stage 1 — Closure-proof core (Workstream A)

- [x] New `integrations/lens/closure-proof.ts`: strict types redeclared (no import from `.claude/skills/**`); single JSON-text boundary parser rejecting malformed JSON, wrong `$schema`, empty `rounds`, invalid round/entry fields, duplicate ids in a round; latest-round selection (never falls back to older rounds for authorization); resolvable lookup limited to `applied_design | applied_content`; all-round audit lookup; `proofReference` builder (`{appliedAnnotationsPath, schemaId, round, disposition, fingerprint}` — fingerprint copied from producer state, never computed); discriminated `LensClosureProofError` with the three codes, structured path/id/disposition fields, remediation naming `dev-lens-connector` `connectors/resolve`. Pure functions; I/O stays at the command boundary.
- [x] Fixture tests before touching `resolve.ts`: valid multi-round; malformed JSON; wrong schema; empty rounds; invalid entry fields; duplicate ids; missing id; `needs_operator` latest disposition; id applied in an earlier round but non-applied in the latest.
- [x] `integrations/lens/commands/resolve.ts`: required non-empty `--applied-annotations`; resolve the path once; authorize `--id` before `getLensProjectId` and before the PATCH; PATCH via `lensProvisioningRequestJson` (unrenamed) so failures carry `LensHttpError` status/code; return `proofReference` beside existing success fields.
- [x] Idempotency per planning Decision 8: proof validated on every attempt; 2xx replay is success; non-2xx replay fails unless one exact live-verified already-resolved code is added with a fixture; no message-substring or broad-4xx classification.
- [x] Boundary fixtures: bare-id → `LENS_CLOSURE_PROOF_REQUIRED` with no project GET and no PATCH (auth exchange excluded from the guarantee); invalid manifests → `INVALID`; missing/non-applied → `MISMATCH`; valid → exact `proofReference`.

### Stage 2 — Markdown fidelity (Workstream C) — parallel with Stage 3

- [x] `integrations/lens/shared.ts` `buildLensMarkdown`: non-authoritative banner naming `annotations.latest.json` directly below the title; retain the target summary line; render complete `annotation.target` as `JSON.stringify(target, null, 2)` indented plain text (not fenced) under a deterministic label; no key sorting — determinism comes from the snapshot's own bytes.
- [x] Byte-freeze test: `annotations.latest.json` identical before/after; `replacement_image` fixture (URL, format, dimensions, sizes, upload time) fully present in markdown; `writeLensArtifacts` contract unchanged.

### Stage 3 — Audit read and connector propagation (Workstream D + connector half of A/E)

- [x] New `integrations/lens/commands/verify-closures.ts`: parse the supplied manifest via `closure-proof.ts`; fetch `status=resolved`; normalize through `parseLensAnnotation`; sort deterministically by id; partition into `resolvedWithProof` (per-id round-scoped `proofReference`) / `resolvedWithoutSuppliedProof`; persist via `writeLensCommandArtifact` with a payload omitting `projectId`; return artifact path plus both sets; test asserts the exact on-disk `verify-closures.latest.json` path and bytes.
- [x] Register: `config.yaml` `commands` + `index.ts` command map + `artifactScopedCommands`; excluded from `writeCommands`; `pull`'s `open` default untouched; existing `annotations.read` scope covers the fetch.
- [x] Output/help text: `resolvedWithoutSuppliedProof` means "not proven by this supplied manifest," not "maliciously resolved."
- [x] `connectors/resolve.md`: dispatch gains `--applied-annotations`; Step 3 idempotency prose tightened to exact-live-verified-code-only; Step 4 persists each returned `proofReference` in `round-NNN/resolve.json` through the existing `writeRoundArtifact` lane; confirmation, N-dispatch, continuation, and terminal `LENS_RUNNER_COMMAND_FAILED` semantics unchanged.
- [x] Every mutating dispatch gains `--connector-handoff <current handoff path>` under the fixed owner map — `connectors/provision`: `ensure-project`, `ensure-domain`, `ensure-mockup-host`, `refresh-mockup-host`, `rotate-key` remedy (when dispatched); `connectors/publish`: `upload`, `ensure-review-link`; `connectors/resolve`: `resolve`.
- [x] New `connectors/verify-closures` subroutine (read-only, no operator write confirmation, no review-state mutation): requires both `deliverable_dir` and `applied_annotations_path`; schema `subroutines` enum entry + `allOf` branch requiring both inputs; `CONNECTOR_TARGETS` and `REQUIRED_INPUTS_BY_TARGET` in `verify-connector-fixtures.ts` extended; SKILL subroutine inventory updated; positive/negative handoff fixtures added.

### Stage 4 — Hook enforcement (Workstream E; requires Stage 3 complete)

- [x] Export `splitShellSegments` in place from `.claude/hooks/infrastructure/browser-policy.ts` (no relocation).
- [x] New `integrations/lens/write-commands.ts`: dependency-free `LENS_WRITE_COMMANDS` constant; `index.ts` consumes it; lens test asserts module/`writeCommands` equality. The rule imports this leaf, never `integrations/lens/index.ts` (which loads every command handler).
- [x] New rule `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` (`appliesTo: { tools: ['Bash'], phase: 'pre' }`, `skill-invocation-non-canonical` module shape). Classifier: per split segment, recognize exactly `bun run integration lens <cmd>` and `bun integrations/_runner.ts lens <cmd>` (slash-normalized paths), key on the `lens` positional, check `LENS_WRITE_COMMANDS` membership, parse flags in both value forms, never evaluate shell text.
- [x] Handoff validation: repo-contained non-sensitive path (`validatePathSecurity`); JSON boundary parse; schema compiled with the installed Ajv 2020 lane (`operator-invariants.ts` precedent); explicit owning-subroutine requirement per the Stage 3 map (schema validity alone is insufficient — `subroutines` is optional); for `resolve`, path equality between `inputs.applied_annotations_path` and `--applied-annotations` (`path.resolve`, case-insensitive on win32, both originals in the block message).
- [x] Fail-closed: every expected invalid state returns a typed block result; no throw paths for anticipated inputs.
- [x] Registration: id + priority in `RULE_PRIORITIES` (next free critical slot after lifecycle gates) with an order assertion; test file appended to `hooks:selftest` in `package.json`; test asserts rule presence via `listRules()`.
- [x] Fixtures: compliant handoff-carrying dispatch passes; bare Lens write blocks; each invalid-handoff state blocks; compound segments classified independently; direct `_runner.ts` spelling; quoted paths and `--flag=value`; Lens read commands (incl. `verify-closures`) pass without a handoff; `seo-spider resolve` passes (out of Lens scope); block messages name the required connector subroutine as structural lane validation, never operator proof or caller identity.
- [x] The runner never reads `--connector-handoff` (opaque pass-through).

### Stage 5 — Index repair and full verification

- [x] `.claude/docs/reference-index.md`: rows for `integrations/_runner.ts`, `lens/index.ts`, `lens/config.yaml`, `resolve.ts`, `pull.ts`, `shared.ts`, `closure-proof.ts`, `verify-closures.ts`, `write-commands.ts`, the new enforcement rule, and the new connector target.
- [x] End-to-end fixtures: compliant connector dispatch (handoff + manifest) passes hook and runner; raw write blocked at PreToolUse; partial failure continues then `LENS_RUNNER_COMMAND_FAILED`; SEO Spider write works under the renamed flag; `verify-closures` two-set output deterministic.
- [x] Battery: `bun test integrations/tests`, `bun run test:mockup-refine`, `bun run test:lens-connector`, `bun run hooks:verify`, `bun run integrations:verify`, `bun run framework:verify`; final grep — zero `confirmed-by-user` and zero `assertWriteGuard` outside `issues/`.
- [x] `git --no-pager diff` review: only issue-scoped surfaces changed; unrelated working-tree content (e.g. `issues/open/publish-subpath-contract/`) preserved.

## Review Addendum

### Quality Self-Check

Assessed current C-fix inventory: `.claude/hooks/infrastructure/browser-policy.ts`, `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts`, `.claude/skills/dev-lens-connector/SKILL.md`, `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`, `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`, `integrations/lens/closure-proof.ts`, `integrations/lens/commands/closure-proof-input.ts`, `integrations/tests/lens-closure-proof.test.ts`, `integrations/tests/lens-verify-closures.test.ts`, `integrations/tests/lens.test.ts`, `planning/plan.md`, and this implementation plan. TypeScript uses Tier 1 because the sidecar has no TypeScript-specific band; Markdown uses the Agent Markdown band. The repair reuses the existing parser, command loader, hook classifier, connector fixture harness, and test contexts; it adds no dependency, parser, command path, or runtime fallback.

Measurement method: a Bun one-off using installed `@babel/parser` and `@babel/traverse` measured McCabe decision points, physical function lines, declared parameters, and lexical control-flow depth for every extracted or modified promoted surface; `rg` checked unsupported retry promises and export references; `git status --short` supplied the dirty inventory; line counts covered the modified skill/subroutine; `Measure-Command { bun test integrations/tests/lens-closure-proof.test.ts }` measured the declared 2,000 ms focused budget. Diff-bounded review treats unchanged `validateHandoff` complexity and unrelated pre-existing long test callbacks as context because this pass neither edits nor couples to those functions.

- AQ-COMPLEXITY-01 — resolved — Complexity — `splitShellSegments` measures McCabe 4 versus threshold 10 after extraction; `scanShellCharacter` measures 9 and `shellSeparatorLength` 6, so the breach was not moved to a helper and the classifier fixtures preserve behavior.
- AQ-COMPLEXITY-02 — resolved — Complexity — connector fixture `run` measures McCabe 1 versus threshold 10; its single-purpose registration groups measure 1–4, `reportResults` measures 5, and no extracted helper exceeds 10.
- AQ-FUNCTION-SIZE-01 — resolved — Function size — connector fixture `run` spans 20 physical lines versus threshold 50; extracted groups span 4–36 lines, all below threshold.
- AQ-DEADCODE-01 — resolved — Dead code — `APPLIED_ANNOTATIONS_SCHEMA_ID` is module-private and `rg` finds no external consumer or new unused export.
- AQ-FUNCTION-SIZE-02 — resolved — Function size — the artifact-fidelity and verify-closures test callbacks now span 32 and 25 physical lines versus threshold 50; fixture/context helpers span at most 32 lines.
- AQ-SIGNATURE-01 — resolved — Signature width — hook-rule `block` now accepts 2 parameters versus threshold 3 by carrying the write/result/owner diagnostic facts in `WriteValidationContext`; modified helpers accept at most 2 parameters.
- AQ-NESTING-01 — pass — Nesting — measured promoted surfaces have maximum lexical control-flow depth 2 versus threshold 4.
- AQ-AGENT-MARKDOWN-01 — pass — Agent Markdown — the modified connector skill is 164 lines and the resolve subroutine is 72 lines, below their 500/100-line bands; machine-parsed identifiers and halt codes remain unchanged.
- AQ-COGNITIVE-01 — not measured — Readability — no SonarSource-compatible analyzer is configured and cyclomatic complexity was not substituted; `eslint-plugin-sonarjs` remains the smallest optional analyzer.
- AQ-DRY-01 — not measured by analyzer — Duplication — jscpd is not installed; manual repair-diff inspection found no 100-token/10-line clone family or re-inlined single-source constant, and each extracted fixture group owns a distinct contract family.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — Halstead Volume was not computed, so Visual Studio rebased MI was not fabricated; an analyzer emitting Halstead Volume, McCabe, and LOC remains the smallest optional path.
- AQ-SPEED-01 — pass — Execution speed — the focused 14-test proof/boundary suite measured 295.951 ms against the declared 2,000 ms budget; no changed loop repeats parsing, I/O, or pure computation.
- AQ-ELEGANCE-01 — pass with explicit extraction rationale — the single-call fixture groups are the operator-promoted remedy for a 271-line, McCabe-50 runner; each names one existing fixture family, while runtime remediation remains one command map and one error type.

### Review - Codex

- Last review date: 2026-07-13
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check found no blocking defect or unresolved required fix. The closure-proof boundary, connector ownership rule, read-only audit, artifact fidelity, hard rename, command-aware remediation, and exact-code-only retry contract all match the plan and pass the issue-specific battery; the two red browser-adapter assertions reproduce unchanged on `main` and are outside this issue.

#### Fix Checklist

- [x] Medium — Verified command-aware closure-proof remediation. `loadClosureProofInput` now routes missing/invalid `verify-closures` manifests to the read-only `connectors/verify-closures` target while `resolve` retains `connectors/resolve`.
  - [x] Preserve `connectors/resolve` remediation for `lens resolve`, use `connectors/verify-closures` for the audit command, and retain the existing structured annotation-id/path fields.
  - [x] Add focused required/invalid audit-command assertions so both connector names are locked to their owning command.
- [x] Medium — Verified partial-retry guidance against Decision 8. `connectors/resolve` Steps 3 and 5 plus `partialFailureGate` now treat every non-2xx as failure until one exact already-resolved code is live-verified and fixture-covered.
  - [x] Remove the unsupported idempotent-success promise from the subroutine and fixture diagnostic while preserving manifest-order N-dispatch, continue-then-HALT, and failed-id reporting.
  - [x] Update the connector fixture expectation to assert the exact-live-code-only retry contract.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-03 — high — Complexity — the newly coupled fixture validator `validateHandoff` measures McCabe 20 versus the advisory threshold 10 (base 1, eight `if`, two loops, nine `&&`/`||` decisions); the smallest remedy is to extract root-envelope validation and per-target required-input validation while keeping the existing fixture contract.
- AQ-FUNCTION-SIZE-03 — low — Function size — the two new `lens-closure-proof.test.ts` `describe` registration callbacks span 63 and 135 physical lines versus the advisory threshold 50; split parser and runner-boundary registrations into narrower topic suites without changing individual test behavior.
- AQ-COGNITIVE-01 — not measured — Readability — no SonarSource-compatible analyzer is configured; `eslint-plugin-sonarjs` remains the smallest optional analyzer and cyclomatic complexity was not substituted.
- AQ-DRY-01 — not measured by analyzer — Duplication — jscpd is not installed; manual full-diff inspection found no qualifying 100-token/10-line clone family, duplicate-density growth, or re-inlined single-source constant.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — Halstead Volume was not computed, so Visual Studio rebased MI was not fabricated; an analyzer emitting Halstead Volume, McCabe, and LOC is the smallest optional path.
- AQ-NESTING-01 — pass — Nesting — new and modified operational functions remain at maximum lexical control-flow depth 4 versus threshold 4.
- AQ-SIGNATURE-01 — pass — Signature width — new and modified issue-owned functions declare at most three parameters; unchanged runner/shared connector signatures were not worsened.
- AQ-DEADCODE-01 — pass — Dead code — every new export, file, command, schema target, and write-command constant has a live production or contract consumer; old symbols have zero live references outside issue history.
- AQ-AGENT-MARKDOWN-01 — pass — Agent Markdown — the 592-line reference index retains its contents aid, the connector skill is below 500 lines, and each changed/new connector subroutine is below 100 lines.
- AQ-SPEED-01 — pass — Execution speed — the focused 16-test proof/audit boundary suite completed in 336 ms against the declared 2,000 ms budget; qualitative loop inspection found no repeated parsing or I/O that can be hoisted.

### Review - Claude

- Last review date: 2026-07-13
- Checked by agent: Claude
- Checker LLM: claude-fable-5
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verified every required fix and operator-promoted quality item against live surfaces: both grounding sections now state landed reality, `loadClosureProofInput` selects remediation from a closed command map while retaining structured id/path fields, retry guidance is exact-live-code-only on all three surfaces, the end-to-end fixture derives the spawned hook command and `runIntegrationCli` call from one `runnerArgs` array with `proofReference` and bare-id-failure assertions, and every promoted refactor measures within band. Re-run battery green; the only red battery item (`hooks:verify` → `framework:verify`) remains the pre-existing `main` drift between `.claude/settings.json` (quoted `$CLAUDE_PROJECT_DIR` hook commands) and `test-browser-path-policy-hooks.ts` expectations, out of this issue's scope.

#### Fix Checklist

- [x] Refresh `## Grounding Anchors` and `## Doc/Code Tensions` in `implementation/plan.md` to post-implementation reality: anchors still assert pre-change contracts as current (`assertWriteGuard`, resolve's bare `--id` PATCH via `lensRequestJson`, module-local `splitShellSegments`, dispatches lacking `--connector-handoff`, missing index rows), and each tension's `resolved by Stage N` clause should state the landed resolution.

Re-check verification (2026-07-13, all against live worktree surfaces): grounding-section repair confirmed — `## Grounding Anchors` and `## Doc/Code Tensions` in `implementation/plan.md` describe post-implementation contracts, including the command-aware remediation map and exact-code-only retry tensions 7–8; `closure-proof-input.ts` maps `Resolve`→`connectors/resolve` and `Verify-closures`→`connectors/verify-closures` while preserving `appliedAnnotationsPath`/`annotationId`/`disposition` structured fields; `resolve.md` Steps 3 and 5 both state proof revalidation with every non-2xx a typed failure until one exact live-verified code lands, and `verify-connector-fixtures.ts` carries zero idempotent-success wording; `lens-closure-proof.test.ts` runs one canonical command through the spawned PreToolUse hook and `runIntegrationCli` from a shared `runnerArgs` array, asserting `proofReference` and the canonical-runner bare-id failure; `reference-index.md` carries the `test-integration-write-non-canonical.ts` row plus an 11-link contents aid and the drift audit returns empty `rows`; `APPLIED_ANNOTATIONS_SCHEMA_ID` is module-private and `findAuditClosureProof` has zero references anywhere. Re-run battery: `bun test integrations/tests` 150/150 (664 ms), `test:lens-connector` 32/32, `test:mockup-refine` pass, `hooks:typecheck` clean, `test-integration-write-non-canonical` 8/8, `test-browser-policy-classifier` 6/6, old-symbol grep zero hits outside `issues/`.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

No advisory threshold is exceeded on the re-check surface. Prior items AQ-COMPLEXITY-01/-02, AQ-DEADCODE-01, and AQ-SIZE-01 were operator-promoted and are resolved: manual McCabe decision-point counts this pass measure `parseEntry` 9 (base 1; 3 `if` plus one `||` operand and 4 conditional expressions), `validateWriteInvocation` 5, `loadValidatedHandoff` 9, `validateResolveManifest` 5, with `block` at 2 declared parameters and every refactored function below the 50-line band; `splitShellSegments` and its extracted `scanShellCharacter`/`shellSeparatorLength` helpers stay within band and the classifier fixtures pass unchanged; `findAuditClosureProof` no longer exists. Cognitive complexity and Maintainability Index: not measured — no SonarSource-algorithm analyzer or Halstead computation was run this pass; `eslint-plugin-sonarjs` remains the smallest optional analyzer. Duplication: not measured by tool (jscpd not installed); manual inspection of the repair diff found no qualifying clone family and no re-inlined single-source constant. Execution speed: the focused closure suite runs inside the declared 2,000 ms budget and the full integrations suite completed in 664 ms this pass; the existing `test-hook-runtime-overhead.ts` gate covers the rule's module-load cost.

### Promoted Quality Fixes

- [x] Codex review AQ-COMPLEXITY-01: reduce `splitShellSegments` below the at-most-10 McCabe band by separating quote/escape scanning from separator emission without changing classifier behavior.
- [x] Codex review AQ-COMPLEXITY-02 and AQ-FUNCTION-SIZE-01: split `verify-connector-fixtures.ts` `run` into single-purpose fixture-group functions below the complexity and 50-line thresholds.
- [x] Codex review AQ-DEADCODE-01: make `APPLIED_ANNOTATIONS_SCHEMA_ID` module-private because no external consumer requires the export.
- [x] Codex review AQ-FUNCTION-SIZE-02: extract setup helpers so the artifact-fidelity and verify-closures test callbacks remain below 50 physical lines.
- [x] Codex review AQ-SIGNATURE-01: reduce the local hook-rule `block` helper to at most three declared parameters by grouping the diagnostic context.
- [x] AQ-COMPLEXITY-01: reduce `parseEntry` to the at-most-10 McCabe band by extracting disposition-specific semantic validation without adding a second parser.
- [x] AQ-COMPLEXITY-02 and AQ-FUNCTION-SIZE-01/AQ-SIZE-01: reduce `validateWriteInvocation` below both the at-most-10 McCabe and 50-line bands by extracting validated handoff loading and resolve-path matching.
- [x] AQ-DEADCODE-01: remove the production export `findAuditClosureProof` and have its fixture consume the production audit index directly.
- [x] AQ-AGENT-MARKDOWN-01: add a short contents aid to the long reference index while preserving its existing table structure and machine-relevant paths.
- [x] AQ-SPEED-01: declare and measure a proportional focused repair-pass timing budget for the new hook-to-runner boundary fixture.

### Independent QA Repair Review

Independent QA found one fixture-precision gap during the pass: the hook command and runner argv were initially duplicated, so the test could drift while remaining semantically similar. The fixture was corrected to derive the spawned PreToolUse command and `runIntegrationCli` invocation from one `runnerArgs` array, and the focused 14-test suite passed after that repair. All Codex and Claude required fixes, all operator-promoted quality items, the six implementation stages, and the regression checklist are verified complete.

Verification reproduced: `bun test integrations/tests` 149/149; `bun run test:lens-connector` 32/32; focused hook enforcement 8/8; `test:mockup-refine`, `integrations:verify`, `docs:audit-drift`, `skills:scan`, `contracts:verify`, reference-index drift audit, old-symbol grep, and `git diff --check` passed. `hooks:verify` and therefore `framework:verify` reach only the two pre-existing browser adapter expectation failures; the focused browser test reproduced the same 9-pass/2-fail result on the control root. No issue-specific defect or unresolved checklist item remains.

Quality evidence was reproduced against the repair inventory: `parseEntry` McCabe 9; `validateWriteInvocation` 4; `loadValidatedHandoff` 9; `validateResolveManifest` 5; function spans 24, 10, 38, and 22 lines respectively; the end-to-end callback spans 45 lines; signatures remain at most 3 parameters and lexical control-flow depth remains at most 1. The reference index is 592 lines with an 11-link contents aid, `findAuditClosureProof` and both old symbols have zero live references, and the focused suite measured 303.9234 ms against its 2,000 ms budget. Cognitive complexity, automated duplicate density, and Maintainability Index remain honestly not measured because no Sonar-compatible analyzer, jscpd, or Halstead computation is configured; manual changed-diff inspection found no qualifying clone family, re-inlined constant, or hot-loop regression.

Final C-fix QA independently verified the two Codex contract repairs and five remaining promoted checklist lines. Command-aware remediation preserves structured fields and routes resolve/audit errors to their respective connector subroutines; retry guidance retains manifest-order continuation, terminal failed-id reporting, and exact-live-code-only non-2xx handling. The full integration suite passed 150/150, connector fixtures passed 32/32, focused hook suites passed 6/6 and 8/8, hook typecheck and diff checks passed, and the focused closure suite measured 294.8782 ms against 2,000 ms. Babel measurements reproduced `splitShellSegments`/scanner/separator McCabe 4/9/6, fixture `run` McCabe 1 over 20 lines with groups at McCabe 1–4 and at most 36 lines, callbacks at 32/25 lines, and `block` at two parameters. No new defect, regression, naming drift, qualifying duplicate, or unresolved promoted item was found.

## Regression Checklist

- [x] Connector halt codes unchanged: `MISSING_APPLIED_ANNOTATIONS`, `RESOLVE_CONFIRMATION_REQUIRED`, `LENS_RUNNER_COMMAND_FAILED`.
- [x] One-confirmation/N-dispatch, continue-then-HALT, and manifest-order dispatch semantics unchanged.
- [x] `pull`'s `open` default unchanged; connector explicit-status pulls unchanged.
- [x] `annotations.latest.json` byte contract unchanged; copy-out prohibition intact.
- [x] `assertWriteAcknowledgement` still gates every `writeCommands` entry for all integrations; SEO Spider write path functional.
- [x] Existing enforcement rules unaffected: rule ordering assertion covers prior priorities.
- [x] `splitShellSegments` behavior byte-identical after the export (browser-policy self-tests still green).

## Rollout Notes

Hard break by design (planning Decision 7): bare-id resolve, old flag spelling, and handoff-less hook-visible writes all fail immediately with instructive typed errors naming the connector lane. No dual-acceptance window. Stage order is the rollout control: the hook rule (Stage 4) must not land before connector propagation (Stage 3), or the canonical lane blocks itself. The live already-resolved API code remains an in-implementation verification task; until verified, every non-2xx replay is a failure.

## Done Means

A bare annotation id plus a self-typed flag can no longer close a client's request through any reachable entrypoint; closures carry durable proof references; the markdown artifact shows the full client payload behind an explicit non-authoritative banner; resolved-state audits are one read-only command away; and the misleading operator-confirmation vocabulary is gone framework-wide.

## Grounding Anchors

- `planning/plan.md` — inherited decision brief; all eight decisions and residual risks.
- `integrations/_runner.ts` — `assertWriteAcknowledgement`, `runIntegrationCli` auth-exchange ordering, `resolveArtifactDir`.
- `integrations/lens/index.ts` — consumes `LENS_WRITE_COMMANDS`; `artifactScopedCommands` contains `pull` and `verify-closures`; credential-tolerant commands remain unchanged.
- `integrations/lens/commands/resolve.ts` — proof authorization precedes project lookup/PATCH; PATCH uses `lensProvisioningRequestJson` and success returns `proofReference`.
- `integrations/lens/commands/closure-proof-input.ts` — shared manifest read boundary preserving resolved path and available annotation id across typed errors.
- `integrations/lens/closure-proof.ts` — strict parser, latest-round authorization, all-round audit index, and copied-fingerprint proof builder.
- `integrations/lens/commands/pull.ts` — `open` default, dual-artifact emission.
- `integrations/lens/commands/verify-closures.ts` — resolved-set partition and explicit artifact persistence without a `projectId` payload field.
- `integrations/lens/shared.ts` — structured `LensHttpError`; full-target non-authoritative Markdown; unchanged snapshot writer; command-artifact projectId-nesting branch.
- `integrations/lens/config.yaml` — `verify-closures` registration and existing `annotations.read` scope.
- `integrations/seo-spider/index.ts` — `writeCommands: ['resolve']`, the name collision forcing positional keying.
- `.claude/hooks/infrastructure/enforcement/engine.ts` — `RULE_PRIORITIES`/`loadRules` silent drop; `runEnforcement` fail-open catch.
- `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` — registered priority-17 fail-closed rule with extracted handoff loading and resolve-path validation.
- `.claude/hooks/infrastructure/browser-policy.ts` — exported `splitShellSegments`, reused without relocation.
- `.claude/hooks/infrastructure/operator-invariants.ts` — Ajv 2020 usage precedent.
- `.claude/hooks/infrastructure/path-security.ts` — `validatePathSecurity` for handoff paths.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — `handoff-v1`; `connectors/verify-closures`; `subroutines` remains globally optional and the rule explicitly requires ownership.
- `.claude/skills/dev-lens-connector/subroutines/connectors/{provision,publish,resolve}.md` — every mutating dispatch carries the acknowledgement and current handoff; resolve also carries the manifest and persists returned proof references.
- `.claude/skills/dev-lens-connector/subroutines/connectors/verify-closures.md` — read-only dual-input audit target.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — `CONNECTOR_TARGETS`, `REQUIRED_INPUTS_BY_TARGET`, `enumerateResolvableIds`.
- `.claude/skills/dev-lens-connector/scripts/libraries/review-state.ts` — `writeRoundArtifact` durable-state lane for `proofReference`.
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` — Step 8 producer contract, pinned fingerprint recipe.
- `package.json` — `integration` script, `hooks:selftest` chain, `ajv` dependency.
- `.claude/docs/reference-index.md` — current contents aid and exact rows for every changed indexed surface, including `.claude/hooks/tests/test-integration-write-non-canonical.ts`.
- `integrations/tests/lens-closure-proof.test.ts` — structured error-field assertions plus one canonical command passing the spawned PreToolUse hook and `runIntegrationCli`, with PATCH/proof assertions.

## Doc/Code Tensions

1. Pre-change, `connectors/resolve.md` promised structured `LensHttpError` status/code while resolve used `lensRequestJson`. Landed resolution: resolve PATCHes through `lensProvisioningRequestJson`; required/invalid proof errors also retain the known annotation id and resolved manifest path when available.
2. Pre-change, provision/publish/resolve dispatches lacked `--connector-handoff`. Landed resolution: every mutating dispatch carries its current handoff, and the priority-17 rule validates the fixed owner map before browser policy.
3. `artifactScopedCommands` still scopes only the directory; persistence remains command-owned. Landed resolution: `verify-closures` calls `writeLensCommandArtifact` with a payload omitting `projectId`, and its byte-level test asserts the exact output path.
4. Pre-change, the index omitted changed runner/Lens/hook surfaces. Landed resolution: all implementation rows plus the exact hook test row are present, the index has a short contents aid, and drift audit returns an empty row set.
5. The handoff schema still does not globally require `subroutines`. Confirmed resolution: the rule requires the expected owning subroutine explicitly after schema validation.
6. The installed Ajv 2020 lane compiles the handoff schema regexes under Bun with `unicodeRegExp: false`; the hook keeps that explicit option without changing schema semantics.
7. The read-only `connectors/verify-closures` documentation diverged from the shared runtime error suffix, which routed missing/invalid audit manifests to mutating `connectors/resolve`. Landed resolution: `loadClosureProofInput` selects remediation from a closed command map, required/invalid audit tests lock `connectors/verify-closures`, and resolve tests retain `connectors/resolve` plus structured id/path fields.
8. Decision 8 and `connectors/resolve` Step 3 kept every non-2xx replay as failure until one exact code is verified, but Step 5, the skill halt table, and `partialFailureGate` promised already-resolved idempotent success. Landed resolution: all three guidance surfaces now state proof revalidation plus exact-live-code-only classification, while the fixture still proves manifest-order continuation and failed-id reporting.

## Addendum Log

- 2026-07-13: Re-check cycle - Checked by agent Codex; Checker LLM GPT-5 Codex; no required findings, 2 advisory threshold items, and cognitive-complexity/duplicate-density/Maintainability-Index measurement gaps; composed verdict remains merge-ready awaiting operator approval and phase holds at C-ready.
- 2026-07-13: Re-check cycle - Checked by agent Claude; Checker LLM claude-fable-5; verified all required fixes and operator-promoted quality items against live surfaces with a green re-run battery; no advisory threshold exceeded (cognitive-complexity/MI/duplication remain unmeasured); both reviewer checklists clean, composed verdict merge-ready awaiting operator approval; phase holds at C-ready.
- 2026-07-13: Final C-fix independent QA — verified both Codex contract repairs and all remaining promoted quality fixes; full integration, connector, hook, typecheck, timing, and diff checks passed with no new defect.

- 2026-07-13: C-fix audit repair pass — fixed both active Codex contract findings and all six operator-promoted quality items; focused verification is green pending mandatory independent QA.

- 2026-07-13: Review cycle - Checked by agent Codex; Checker LLM GPT-5 Codex; 2 required findings and 6 threshold advisory items; cognitive complexity, duplicate density, and Maintainability Index not measured; issue targets C-fix.

- 2026-07-13: Independent QA repair review — verified every required and promoted fix plus all stage/regression checklists; corrected the E2E fixture to share one runner argument source across hook and runner boundaries; reproduced the green issue-specific battery and the unchanged two-test browser baseline.
- 2026-07-13: C-fix repair pass — implemented all Codex/Claude required fixes, promoted the measured complexity/size/dead-code/index/timing advisories, refreshed both grounding sections, and completed the issue-specific verification battery before independent QA.
- 2026-07-13: Review cycle - Checked by agent Codex; Checker LLM GPT-5 Codex; 8 advisory items with cognitive-complexity, duplicate-density, and MI measurement gaps plus no declared timing budget; four required fixes keep the issue in C-fix.
- 2026-07-13: Review cycle - Checked by agent Claude; Checker LLM claude-fable-5; 4 advisory items plus cognitive-complexity/MI/duplication measurement gaps and no declared timing budget; one required fix (stale grounding sections) and the peer's open items compose to C-fix; pre-existing `hooks:verify` failure traced to `main` and excluded.
- 2026-07-13: Scaffold created at import; awaits planning synthesis approval.
- 2026-07-13: Implementation synthesis — merged both consultant positions and rebuttals into the six-stage execution brief: rename-first gated ordering adopted (Claude, conceded by Codex); connector handoff propagation restored as a Stage 3 prerequisite for the hook (Codex critical catch); fail-closed typed blocks, artifact persistence/nesting contract, dual-input verify-closures target, and Ajv reuse adopted from Codex; `splitShellSegments` export-in-place and unrenamed `lensProvisioningRequestJson` settled as the minimal-diff options.
