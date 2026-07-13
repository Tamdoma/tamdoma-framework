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
- [ ] Battery: `bun test integrations/tests`, `bun run test:mockup-refine`, `bun run test:lens-connector`, `bun run hooks:verify`, `bun run integrations:verify`, `bun run framework:verify`; final grep — zero `confirmed-by-user` and zero `assertWriteGuard` outside `issues/`.
  - QA evidence: the issue-specific suites and all non-hook framework checks pass; `hooks:verify` and `framework:verify` stop at the same two pre-existing `test-browser-path-policy-hooks.ts` command-string assertions against unchanged `.claude/settings.json`.
- [x] `git --no-pager diff` review: only issue-scoped surfaces changed; unrelated working-tree content (e.g. `issues/open/publish-subpath-contract/`) preserved.

## Review Addendum

### Quality Self-Check

Assessed inventory and Tier-2 selection: TypeScript/Tier 1 — `.claude/hooks/infrastructure/browser-policy.ts`, `.claude/hooks/infrastructure/enforcement/engine.ts`, `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts`, `.claude/hooks/tests/test-integration-write-non-canonical.ts`, `.claude/hooks/tests/test-rule-pipeline-order.ts`, `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`, `integrations/_runner.ts`, `integrations/lens/index.ts`, `integrations/lens/shared.ts`, `integrations/lens/closure-proof.ts`, `integrations/lens/write-commands.ts`, `integrations/lens/commands/closure-proof-input.ts`, `integrations/lens/commands/resolve.ts`, `integrations/lens/commands/verify-closures.ts`, `integrations/tests/lens.test.ts`, `integrations/tests/lens-closure-proof.test.ts`, `integrations/tests/lens-verify-closures.test.ts`, `integrations/tests/runner.test.ts`, and `integrations/tests/seo-spider.test.ts`. Agent Markdown/Tier 1 — `.claude/docs/reference-index.md`, `.claude/skills/dev-lens-connector/SKILL.md`, `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md`, `publish.md`, `resolve.md`, and `verify-closures.md`, plus `integrations/docs/integration-contract.md`, `integrations/lens/README.md`, and `integrations/seo-spider/README.md`. Structured config/fixture/Tier 1 — `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`, both new verify-closures handoff fixtures, `integrations/lens/config.yaml`, and `package.json`. HTML, CSS, accessibility, web-performance, and Python dimensions are not applicable to this diff because it adds no such runtime surface.

Direct dependency and clone relationships: `LENS_WRITE_COMMANDS` is consumed by Lens registration and hook classification; `loadClosureProofInput` is shared by resolve and verify-closures; the strict manifest parser feeds latest-round authorization and the once-built all-round audit index; the connector schema feeds both hook Ajv validation and fixture validation; the new hook test is registered in `hooks:selftest`; connector subroutine/schema/index rows cover each new runtime surface. No dependency was added. The initially duplicated manifest read boundary was consolidated before this report.

Measurement method: a Bun one-off using the installed `@babel/parser` and `@babel/traverse` measured changed TypeScript functions for physical lines, parameters, McCabe decision points, and maximum lexical control-flow depth; `rg` reference inventory checked every new export/command/schema value; `Get-Content` measured changed Markdown line counts; `git status --porcelain` supplied the 33-file inventory. Cognitive complexity, Halstead volume, and automated duplicate-line density were not produced because the repository has no configured Sonar, MI, or jscpd analyzer.

- AQ-COMPLEXITY-01 — medium — Complexity — `parseEntry` measured 14 versus the advisory 10 band (McCabe/NIST: one base plus its disposition/type/optional-field/semantic decision points); the smallest optional remedy is to split disposition-specific semantic validation if the operator promotes this item.
- AQ-COMPLEXITY-02 — medium — Complexity — `validateWriteInvocation` measured 15 versus the advisory 10 band, within the 11–15 justification band; its linear fail-closed sequence intentionally keeps every anticipated invalid state typed, and the smallest optional remedy is to extract validated handoff loading and resolve-path matching.
- AQ-FUNCTION-SIZE-01 — low — Function size — `validateWriteInvocation` measured 57 physical lines versus the advisory 50-line threshold; the smallest remedy is the same two-way extraction as AQ-COMPLEXITY-02.
- AQ-NESTING-01 — low — Nesting/signature width — new or behavior-changed logic measured maximum depth 3 versus threshold 4 and at most 3 declared parameters versus threshold 3; no remedy indicated.
- AQ-COGNITIVE-01 — low — Readability — Sonar cognitive complexity was not measured because no compatible analyzer is configured; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-DRY-01 — low — Duplication — automated duplicate-line density was not measured because jscpd is not installed; manual changed-surface inspection found no remaining 100-token/10-line clone family and no re-inlined single-source constant after `loadClosureProofInput` consolidation; the smallest optional analyzer is jscpd.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased MI was not measured because Halstead Volume was not computed; the smallest optional analyzer is one that emits Halstead Volume plus McCabe and LOC inputs for the documented formula.
- AQ-DEAD-CODE-01 — low — Dead code — `rg` showed every new export, command, rule id, schema target, fixture, and subroutine has a live consumer or verification reference, measured 0 unused surfaces versus threshold 0; no remedy indicated.
- AQ-AGENT-MARKDOWN-01 — low — Agent Markdown — the modified 577-line reference index and several pre-existing 100+ line reference/subroutine guides remain above the advisory short-TOC threshold; the issue-required rows and command corrections do not duplicate governing behavior, and the smallest optional remedy is a later scoped contents index rather than broadening this issue.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; qualitative hot-loop inspection found no unbounded repeated parse/I/O, and verify-closures now builds the all-round proof index once before its single annotation partition loop. The concrete integration and hook fixture commands remain the available timing workload.
- AQ-ELEGANCE-01 — low — Elegance/churn — the change reuses the runner, Ajv 2020, structured Lens HTTP helper, artifact writers, shell segmenter, connector schema, and review-state lane; no single-call-site abstraction, information-free comment, or new dependency was found. The remaining advisory threshold items above are not promoted implementation work.

### Independent QA Review

Independent full-diff review found no remaining implementation defect. One low-severity documentation gap was found and repaired during QA: the Lens README rotate/upload examples and the reference-index upload synopsis now carry the hook-required `--connector-handoff`. Reinspection found every documented Lens write command carries both the renamed acknowledgement and connector handoff, and no old guard spelling remains outside `issues/`.

QA reran `bun test integrations/tests` (146/146), `bun run test:lens-connector` (32/32), and the focused hook suite (8/8), including the late quoted-Windows-backslash regression. Previously recorded passing evidence also covers `integrations:verify`, `test:mockup-refine`, `hooks:typecheck`, `contracts:verify` (warnings only), `docs:audit-drift`, `skills:scan`, and `git diff --check`. The only incomplete battery items are `hooks:verify` and `framework:verify`; both reach the same two pre-existing browser hook adapter assertions where tests expect a relative Bun command but unchanged `.claude/settings.json` uses `$CLAUDE_PROJECT_DIR`. This is not connected to the issue diff.

The QA measurement independently reproduced AQ-COMPLEXITY-01 (`parseEntry`: McCabe 14, 27 physical lines, 3 parameters), AQ-COMPLEXITY-02 and AQ-FUNCTION-SIZE-01 (`validateWriteInvocation`: McCabe 15, 57 physical lines, 2 parameters) with Bun plus the installed Babel parser/traverse. Manual relationship inspection confirmed the shared proof-input loader and write-command leaf eliminate the relevant duplicate sources. Cognitive complexity, automated clone density/DRY, and MI remain unmeasured because no compatible analyzer is configured; their advisory status is unchanged.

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
- `integrations/_runner.ts` — `assertWriteGuard`, `runIntegrationCli` auth-exchange ordering, `resolveArtifactDir`.
- `integrations/lens/index.ts` — `writeCommands`, `artifactScopedCommands`, `credentialTolerantCommands`; imports all handlers.
- `integrations/lens/commands/resolve.ts` — bare `--id` PATCH via `lensRequestJson`.
- `integrations/lens/commands/pull.ts` — `open` default, dual-artifact emission.
- `integrations/lens/shared.ts` — `lensRequestJson` vs `lensProvisioningRequestJson`/`LensHttpError`; `buildLensMarkdown`; `writeLensArtifacts`; `writeLensCommandArtifact` projectId-nesting branch.
- `integrations/lens/config.yaml` — command registration, `required_scopes` incl. `annotations.read`.
- `integrations/seo-spider/index.ts` — `writeCommands: ['resolve']`, the name collision forcing positional keying.
- `.claude/hooks/infrastructure/enforcement/engine.ts` — `RULE_PRIORITIES`/`loadRules` silent drop; `runEnforcement` fail-open catch.
- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` — rule module shape precedent.
- `.claude/hooks/infrastructure/browser-policy.ts` — module-local `splitShellSegments` to export.
- `.claude/hooks/infrastructure/operator-invariants.ts` — Ajv 2020 usage precedent.
- `.claude/hooks/infrastructure/path-security.ts` — `validatePathSecurity` for handoff paths.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — `handoff-v1`; `subroutines` optional; per-target `allOf` branches.
- `.claude/skills/dev-lens-connector/subroutines/connectors/{provision,publish,resolve}.md` — mutating dispatches currently lacking `--connector-handoff`; resolve Step 3/4 contract.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — `CONNECTOR_TARGETS`, `REQUIRED_INPUTS_BY_TARGET`, `enumerateResolvableIds`.
- `.claude/skills/dev-lens-connector/scripts/libraries/review-state.ts` — `writeRoundArtifact` durable-state lane for `proofReference`.
- `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts` — `isManifest` fixture evidence (too permissive to import).
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` — Step 8 producer contract, pinned fingerprint recipe.
- `package.json` — `integration` script, `hooks:selftest` chain, `ajv` dependency.
- `.claude/docs/reference-index.md` — index rows to repair.

## Doc/Code Tensions

1. `connectors/resolve.md` Step 3 promises `LensHttpError` status/code recording, but the live resolve path throws a plain `Error` via `lensRequestJson`; resolved by switching the PATCH to `lensProvisioningRequestJson` in Stage 1.
2. The live provision/publish/resolve subroutines dispatch mutating commands without `--connector-handoff`, which the new hook rule will require; resolved by Stage 3 propagation landing before Stage 4.
3. `artifactScopedCommands` implies artifact output but only scopes a directory; persistence is command-owned, and `writeLensCommandArtifact` nests under `payload.projectId` when present; resolved by the Stage 3 payload contract and byte-level test.
4. The reference index omits the runner and the Lens `index`/`config`/`resolve`/`pull`/`shared` surfaces this issue changes; repaired in Stage 5.
5. The handoff schema does not globally require `subroutines`, so schema validity alone cannot prove lane ownership; the rule requires the owning subroutine explicitly.
6. The installed Ajv 2020 lane compiles the existing handoff schema regexes under Bun only with `unicodeRegExp: false`; the hook validator uses that explicit option without changing schema semantics.

## Addendum Log

- 2026-07-13: Scaffold created at import; awaits planning synthesis approval.
- 2026-07-13: Implementation synthesis — merged both consultant positions and rebuttals into the six-stage execution brief: rename-first gated ordering adopted (Claude, conceded by Codex); connector handoff propagation restored as a Stage 3 prerequisite for the hook (Codex critical catch); fail-closed typed blocks, artifact persistence/nesting contract, dual-input verify-closures target, and Ajv reuse adopted from Codex; `splitShellSegments` export-in-place and unrenamed `lensProvisioningRequestJson` settled as the minimal-diff options.
- 2026-07-13: Implementation pass — executed all six stages, consolidated the shared manifest input boundary, and recorded the advisory Quality Self-Check before independent QA.
- 2026-07-13: Independent QA — reviewed all 33 changed surfaces, repaired one low-severity handoff-documentation omission, reran the integration/connector/focused-hook suites, reproduced the three advisory quality measurements, and found no remaining issue-related defect; the full hook/framework battery remains blocked only by two pre-existing browser adapter assertions.
