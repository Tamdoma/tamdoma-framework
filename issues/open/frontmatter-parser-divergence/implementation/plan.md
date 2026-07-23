# Implementation Plan

## Inherited Intent Snapshot

- Requested change: Route every production frontmatter parse through `frontmatter-utils.ts`, make the single-owner convention self-enforcing with a registered closure gate, and replace silent parse-failure fallbacks with observable diagnostics.
- Execution outcome sought: An operator directive written to a framework-owned configuration surface is either honored or observably rejected — never silently discarded; a reintroduced local fence pattern fails `hooks:selftest`.
- Why this implementation matters now: A default Windows checkout materializes a CRLF `config.md` that the severity-resolution hook cannot parse, so an authorized validation-profile downgrade is accepted and silently ignored.
- Constraints and exclusions: Inherited from `planning/plan.md` Non-Goals — no operator-local git configuration changes; do not revert the one-off LF conversion before the parser repair lands; no severity-policy audit; no repo-wide line-ending renormalization; separate from the skill-contract issues.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths — concretely: every converted site is a deletion-plus-one-call change, the redundant posttool state parse is removed rather than modernized, and no new logging, dedupe, or parser abstraction is introduced.
- Execution trigger: Operator approves this synthesis (`I-ready`), then `implement-issue` executes Workstreams A→D in order.

## Implementation Scope

The full closure inventory from the approved planning Scope, executed as four ordered workstreams:

- **A — Utility and helper surface.** Three new lexical operations in `frontmatter-utils.ts`; `extractFrontmatter` rebuilt on the split operation so production carries exactly one fence expression; one pure warning constructor plus emit wrapper in `hook-logger.ts`.
- **B — Conversions.** All twelve closure-inventory sites converted: typed reads at framework-written surfaces, preserved lexical field extraction at skill-authored surfaces, lexical rewrite/removal at write/strip sites, and the posttool double-parse eliminated by snapshot derivation.
- **C — Closure gate.** `test-frontmatter-fence-closure.ts` on the `test-effective-phase-closure.ts` model, fixture-proven, registered atomically in `package.json:hooks:selftest` and `BASELINE_TARGETS`.
- **D — Defense in depth.** `.gitattributes` pin for `.claude/workflow/.spec-template/*.md`.

## Non-Goals

Inherited from `planning/plan.md` unchanged. Additionally, implementation-scoped exclusions settled in consultation:

- No frontmatter service class, parser registry, AST-based gate detector, warning bus, or process-global warning dedupe.
- No strict-YAML upgrade of the skill-authored field readers (`validate-tool-budget`, `skill-naming`) — their accepted inputs and field extraction are preserved; only fence resolution and observability change.
- No new blocking failures: the only blocking behavior touched is `operator-invariants.ts`, which already throws on invalid declarations; its missing-fence case joins the existing `INV_INVALID_DECLARATION` family rather than becoming a warning.

## Deliverables

1. `frontmatter-utils.ts` exposing four operations built on one fence expression: `splitFrontmatter(content): { frontmatter: string; body: string } | null` (normalized fence inner text plus normalized remainder; `null` when no complete fence), `rewriteFrontmatter(content, transform: (frontmatter: string) => string): string | null` (lexical body transform, whole-document reassembly, never YAML reserialization), `removeFrontmatter(content): string` (fence stripped when present, normalized content unchanged otherwise), and the existing `extractFrontmatter` rebuilt to parse `splitFrontmatter(content).frontmatter` with its `null` vs `_error` contract intact.
2. `hook-logger.ts` gains `frontmatterParseWarning(path, reason)` — a pure constructor for the stable `frontmatter-parse-failed` code, uniform message, and `{ path, reason }` meta, with a formatted-string form for the `console.warn` validator lane and a thin `emit('WARN', ...)` wrapper for direct adapters. No emit inside the constructor; no dedupe state. `pushWarn` is used only where a touched caller already owns a `RuleResult`.
3. Every closure-inventory fence declaration removed; each converted site wired to its class-appropriate diagnostic per `## Warning Semantics By Site Class`.
4. `posttool-agent.ts` derives mode, blueprint, phase, and phase index from the `WorkspaceStateSnapshot` already returned by `readEffectivePhaseSnapshot()`; the second frontmatter parse in `parseStateContext` is deleted; the `parallel_execution` task count remains a body-level lexical scan of the snapshot content.
5. `test-frontmatter-fence-closure.ts` with in-file fixture self-checks (four positive legacy shapes, two negative shapes), registered immediately after `test-effective-phase-closure.ts` at the same index in both `package.json:hooks:selftest` and `test-hooks-selftest-sandbox-wiring.ts:BASELINE_TARGETS` in one atomic change.
6. `.gitattributes` line `.claude/workflow/.spec-template/*.md text eol=lf`.

## Warning Semantics By Site Class

The planning acceptance criterion ("a configuration surface that exists but cannot be parsed produces a non-blocking, session-visible warning at every repaired call site, distinguishable from an absent surface") lands differently per operation kind, because only the typed read can observe a YAML failure:

- **Typed-read sites** (`validation-profile.ts`, `paths.ts:activeWorkspace`, `validate-phase-sequence.ts`, `validate-state-transition.ts`, posttool via snapshot): file absent → current silent default; `extractFrontmatter` returns `_error`, or existing content yields no fence → warn through the site's lane, then proceed on the approved fallback. Infrastructure and direct adapters use the `emit('WARN', ...)` wrapper (stdout lane).
- **Operator-invariant declarations** (`operator-invariants.ts`): missing fence or `_error` → the existing blocking `INV_INVALID_DECLARATION` throw family. No warning lane; this surface already fails loudly by contract, and the whole-document-YAML fallback is removed as accidental permissiveness.
- **Lexical skill-surface sites** (`validate-tool-budget.ts`, `skill-naming.ts`): both are path-gated to `SKILL.md`, so the input population is skill files where frontmatter is the framework contract. Content read but `splitFrontmatter` returns `null` → one `frontmatterParseWarning`-formatted string threaded into the validator's own return shape (`warnings: string[]` / `warning?: string`), surfaced by `index.ts:validateWarnings` over `console.warn` (stderr lane). Validator outcomes and accepted inputs are unchanged — the warning is additive observability only. No strict YAML parse is added at these sites; the observable failure class is lexical no-fence.
- **Rewrite/strip sites** (`ensure-spec-exists.ts`, `hook-state-checkpoint.ts`, `validate-paragraph-rhythm.ts`): no parse occurs and no new diagnostic is added; `null`/no-fence keeps each site's current no-op behavior, fixed by regression tests.

## Risks

Severity-ordered; each carries its mitigation inside the workstream checklists.

1. **High — rewrite operations can alter document boundaries.** Wrong closing-fence newline ownership adds or removes blank lines, shifts paragraph reporting, or corrupts state markdown. Mitigation: table-driven whole-string output assertions for no-body, one-body-newline, LF, CRLF, CRCRLF, CR, and BOM inputs land in Workstream A before any writer converts (A2), and rewrite-site regressions assert body preservation (B9).
2. **High — typed conversions can narrow accepted inputs.** `extractFrontmatter` runs strict `js-yaml`. Framework-written surfaces are framework-emitted LF YAML, and each conversion ships a focused test proving current accepted inputs still resolve. The one sanctioned narrowing is `operator-invariants.ts` (see `## Doc/Code Tensions`), gated on the `INV-*.md` sweep in B5.
3. **High — warning output can interfere with hook protocol output.** `emit` writes WARN to stdout; validator warnings flow to stderr via `console.warn` in `index.ts:validateWarnings`. Each site keeps its established lane; nothing routes validator warnings through `emit` or vice versa; direct adapters are tested at their entrypoint.
4. **Medium — detector precision.** Too narrow misses named-constant or `new RegExp` reintroductions; too broad flags `HORIZONTAL_RULE_PATTERN` or template literals that write `---\n`. Both fixture classes land with the gate itself (C2), not after.
5. **Medium — registration drift.** `test-hooks-selftest-sandbox-wiring.ts` compares the full ordered `[...BASELINE_TARGETS, ...SANCTIONED_ADDITIONS]` list against the `hooks:selftest` chain by exact serialization, so package and inventory registration are one atomic change verified immediately (C3).
6. **Medium — warning cardinality under caches.** `validation-profile` re-resolves on a 5s TTL; `paths.ts:activeWorkspace` caches null results until reset. Warn-per-resolve is the intended semantic (no dedupe state); focused tests pin observed counts at both cache boundaries (B1, B4).

## Ordered Execution Structure

Each step verifiable before the next begins; every conversion is one commit-sized unit (delete local pattern → call utility → wire diagnostic → land focused test).

### Workstream A — Utility and helper (blocks everything else)

- [x] A1. Add `splitFrontmatter`, `rewriteFrontmatter`, `removeFrontmatter` to `frontmatter-utils.ts`, all routed through `normalizeNewlines`; rebuild `extractFrontmatter` on `splitFrontmatter` so the module — and production as a whole — contains exactly one fence expression.
- [x] A2. Table-driven unit tests: LF/CRLF/CRCRLF/CR/BOM inputs × {valid fence, malformed YAML, no fence, fence-only, empty} for all four operations, including exact whole-string reassembly fidelity for split and rewrite and the closing-fence newline-ownership contract.
- [x] A3. Add `frontmatterParseWarning` (pure constructor + formatted-string form) and the direct `emit('WARN', ...)` wrapper to `hook-logger.ts` beside `emit`; unit-assert the stable `frontmatter-parse-failed` code and `{ path, reason }` shape.
- [x] A4. `bun run hooks:typecheck` passes.

### Workstream B — Conversions (behavioral bypasses first, rewrite/strip last)

- [x] B1. `validation-profile.ts:getProfileName`: typed read; absent → silent default; `_error` or no-fence-on-existing-content → warn via the emit wrapper, then default; delete the local fence regex and the bare `catch` swallow. Focused test asserts warning cardinality across the 5s TTL.
- [x] B2. E2E canary: a CRLF template-derived `config.md` with `validation_profile` set resolves the operator's profile on Windows bytes. Runs from here to the end of the issue.
- [x] B3. `posttool-agent.ts`: construct the progression context from `phaseRead.snapshot` (mode, blueprint, phase, index); first verify `WorkspaceStateSnapshot` exposes every field `parseStateContext` extracts and add any missing field to `phase-actor.ts:parseWorkspaceStateSnapshot` (the sanctioned owner), never a local re-parse; keep the `parallel_execution` task count as a body-level lexical scan of `phaseRead.content`; delete `parseStateContext`'s fence parse. Focused test over current accepted state files in `test-phase-actor.ts`'s home patterns.
- [x] B4. `paths.ts:activeWorkspace`: typed read; delete the inline `\r\n`-only replace; warn on `_error`/no-fence via the emit wrapper; test asserts cardinality under the null-result cache and `resetWorkspaceCache`.
- [x] B5. `operator-invariants.ts:parseFrontmatter`: typed read via `extractFrontmatter`; delete the CRLF-only replace, the local fence, and the whole-document-YAML fallback; missing fence and `_error` reject through `INV_INVALID_DECLARATION`. Landing conditions: (a) sweep shipped and fixture `INV-*.md` files proving none relies on fence-less parsing; (b) missing-fence regression added in `test-validate-handoff-schema-invariants.ts`.
- [x] B6. `validate-tool-budget.ts:parseSkillMcpTools`: `splitFrontmatter`, keep the `mcp_tools:` line-walk; delete `FRONTMATTER_PATTERN`; on content-present-but-no-fence push one `frontmatterParseWarning`-formatted string into `warnings`; before/after input-acceptance test.
- [x] B7. `skill-naming.ts:extractSkillName`: `splitFrontmatter`, keep field extraction; delete `FRONTMATTER_BLOCK_PATTERN`; on content-present-but-no-fence return the formatted warning through the existing `warning?` field with the validation outcome unchanged; before/after input-acceptance test.
- [x] B8. `validate-phase-sequence.ts` + `validate-state-transition.ts`: typed reads; delete both local fence constants; existing tests assert no behavior change.
- [x] B9. `ensure-spec-exists.ts:migrateLegacyRootMode` + `hook-state-checkpoint.ts:advancePhaseFromSnapshot`: `rewriteFrontmatter`; regressions in `test-migrate-mode-source.ts` and the checkpoint test home assert body preservation and field semantics across newline variants, including whole-document LF output matching shipping write behavior.
- [x] B10. `hook-state-checkpoint.ts:syncPendingCheckpointToStateMd`: `splitFrontmatter` for match-and-reassemble; delete the local fence.
- [x] B11. `validate-paragraph-rhythm.ts`: `removeFrontmatter`; delete its `FRONTMATTER_PATTERN`; `HORIZONTAL_RULE_PATTERN` untouched; paragraph line-reporting regression in `test-paragraph-rhythm.ts`.
- [x] B12. Pre-gate sweep: manual grep confirms no fence-shaped pattern remains outside `frontmatter-utils.ts` in production sources.

### Workstream C — Closure gate

- [x] C1. Write `test-frontmatter-fence-closure.ts` on the `test-effective-phase-closure.ts` structure: recursive production walk excluding `tests/`, detector local to the test file, `frontmatter-utils.ts` the sole approved owner, violation-list assertion naming offending paths.
- [x] C2. In-file fixture self-checks: positives for raw literal, named constant, CR-tolerant variant, and `new RegExp` construction; negatives for `/^---+$/` and template literals writing `---\n`.
- [x] C3. Insert into `package.json:hooks:selftest` immediately after `test-effective-phase-closure.ts` and into `BASELINE_TARGETS` at the matching index in one change; `bun run hooks:selftest` passes.
- [x] C4. Negative proof: temporarily reintroduce a synthetic fence in a scratch production file → gate fails naming the path → revert.

### Workstream D — Pin and closeout

- [x] D1. Append `.claude/workflow/.spec-template/*.md text eol=lf` to `.gitattributes`; no renormalization of unrelated files.
- [x] D2. `bun run hooks:typecheck` and `bun run hooks:verify` pass end to end.

## Review Addendum

- [x] Contract compliance: all production fence parsing is routed through `frontmatter-utils.ts`; the approved strict invariant behavior, lexical skill readers, snapshot reuse, warning lanes, and LF pin are implemented.
- [x] Missed-file and closure review: the recursive gate passes; its temporary synthetic-production-file negative proof failed with the exact scratch path before the file was removed.
- [x] Regression and verification review: focused newline, profile, workspace-cache, migration, paragraph, phase-advancement, invariant, root-guard, and closure tests pass; `hooks:typecheck`, `hooks:selftest`, and `hooks:verify` pass.
- [x] Scope review: no policy audit, global parser abstraction, warning dedupe, unrelated line-ending normalization, or operator-local Git change was added.
- [x] Duplication and placement review: the shared utility and logger seams were reused, the new registered test follows the effective-phase closure-gate placement, and the indexed test row was added in the same pass.
- [x] QA execution note: no agent-spawn tool was available in this environment, so the mandatory reviewer pass was completed as a degraded self-QA against the active worktree diff and verification evidence.

### Quality Self-Check

Assessed inventory and bands: Tier 1 was applied to the TypeScript changes in `.claude/hooks/index.ts`; `infrastructure/{ensure-spec-exists,frontmatter-utils,hook-logger,hook-state-checkpoint,operator-invariants,paths,phase-actor,validation-profile}.ts`; `posttool/posttool-agent.ts`; `validation/{skill-naming,validate-paragraph-rhythm,validate-phase-sequence,validate-state-transition,validate-tool-budget}.ts`; and tests `{test-frontmatter-fence-closure,test-hooks-selftest-sandbox-wiring,test-migrate-mode-source,test-paragraph-rhythm,test-phase-advancement,test-root-state-guard,test-validate-handoff-schema-invariants,test-workspace-paths}.ts`. The sidecar defines no TypeScript-specific Tier-2 band. The Agent Markdown band was applied to `.claude/docs/reference-index.md` and this implementation plan; configuration/generated-artifact review covered `.claude/hooks/checksums.json`, `.gitattributes`, and `package.json`. CSS, HTML/accessibility, web-performance, and Python bands are not applicable to this diff because it changes none of those surfaces. Direct dependency relationships added by the change are the production consumers to `frontmatter-utils.ts`, warning consumers to `hook-logger.ts`, `paths.ts` to those two modules, the registered closure gate to `package.json`/`BASELINE_TARGETS`, and the generated checksum/index rows to their new or changed hook surfaces.

Measurement method: `git diff --unified=0` supplied changed-line ranges; a temporary TypeScript-compiler AST measurement selected 65 changed function-like bodies and counted the sidecar's decision points, lexical control-flow nesting, physical body lines, and declared parameters. `git diff --numstat` measured 545 added and 266 deleted lines across 27 files. A normalized contiguous-window scan of 101 added blocks searched every 10-line window with at least 100 tokens. Repository grep counted references to every new export and private helper. Timing used shell `SECONDS` around the final `bun run hooks:verify`; correctness evidence also includes `bun run hooks:typecheck`, direct focused tests, and `git diff --check`.

- AQ-FUNCTION-SIZE-01 — low — Function size — `syncPendingCheckpointToStateMd` measured 59 physical lines and the updated root-state-guard test callback measured 52, versus the 50-line advisory threshold (ESLint/Clean Code/Sandi Metz); the smallest optional remedy is to extract the checkpoint body-reassembly branch and fixture setup if this advisory is promoted.
- AQ-EXECUTION-01 — low — Execution speed — final `bun run hooks:verify` measured 100 seconds with no declared issue timing budget; qualitative inspection found no newly added unbounded nested-loop recomputation, and the smallest optional remedy is to declare a verification budget before optimizing the serial selftest chain.
- AQ-CHURN-01 — low — Churn and clones — `stateContextFromSnapshot` has one production call site (plus a closure assertion) and intentionally isolates the typed snapshot-to-progression mapping; no future consumer is named, so the smallest optional remedy is to inline it if the operator values element count over the isolated mapping seam.
- AQ-COGNITIVE-01 — low — Readability — Sonar cognitive complexity was not measured because no compatible SonarJS analyzer is installed; the smallest optional analyzer is `eslint-plugin-sonarjs` with its cognitive-complexity rule and threshold 15.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased MI was not measured because Halstead Volume was not computed and no installed analyzer supplies it; the smallest optional remedy is a TypeScript Halstead/MI analyzer using the sidecar formula.
- AQ-COMPLEXITY-01 — low — Complexity — the AST decision-point count measured a maximum cyclomatic complexity of 10 in `advancePhaseFromSnapshot` and `parseWorkspaceStateSnapshot`, meeting the at-most-10 McCabe/NIST advisory threshold; no changed function entered the 11–15 justification band.
- AQ-NESTING-01 — low — Nesting — maximum lexical control-flow depth was 4 in `parseMcpToolsFrontmatter`, meeting the at-most-4 ESLint/Linux advisory threshold.
- AQ-SIGNATURE-01 — low — Signature width — maximum declared parameters were 3, meeting the at-most-3 ESLint/Clean Code advisory threshold.
- AQ-DRY-01 — low — DRY — the normalized 10-line/100-token changed-block scan found zero qualifying clone families, yielding 0 duplicated qualifying lines out of 545 added lines (0%, below the 3% Sonar new-code threshold); the single frontmatter fence constant is enforced by the closure test.
- AQ-DEAD-CODE-01 — low — Dead code — recursive reference search found consumers for every new export and private helper, the new test is present in both ordered registration surfaces, and the generated checksum/index entries resolve; zero unused exports, files, dependencies, or representable states were introduced.
- AQ-ELEGANCE-01 — low — Elegance and Agent Markdown — tests pass, the change removes local parsers and the posttool double parse, names the remaining lexical behavior, adds one index row without changing heading structure, and introduces no information-free comments or contradictory documentation; Beck/Ousterhout red-flag count is zero on the changed surfaces.

## Regression Checklist

- [x] Fence handling resolves identically for LF, CRLF, CRCRLF, CR, and BOM-prefixed inputs at every converted site (utility table tests + per-site focused tests).
- [x] E2E: CRLF `config.md` with `validation_profile` set is honored on a default Windows checkout without git or line-ending intervention.
- [x] Skill-authored surfaces accept the same inputs before and after conversion (`validate-tool-budget`, `skill-naming`), with the new no-fence warning additive only.
- [x] Framework-written surfaces resolve current state files identically through typed reads (`validation-profile`, `paths`, phase/state validators, posttool-via-snapshot).
- [x] `operator-invariants.ts`: existing valid `INV-*.md` declarations still parse; missing fence rejects via `INV_INVALID_DECLARATION` (sanctioned narrowing, see Doc/Code Tensions).
- [x] Rewrite sites preserve body content and field semantics across newline variants; removal site keeps paragraph line reporting stable.
- [x] Warning cardinality pinned per consumer: validation-profile 5s TTL, `activeWorkspace` null cache; validator-lane warnings appear on stderr, emit-lane on stdout, with no cross-lane routing.
- [x] Closure gate passes on the repaired tree, fails on a synthetic reintroduced fence, and `test-hooks-selftest-sandbox-wiring.ts` passes with the new registration.
- [x] No behavior change at `validate-phase-sequence` / `validate-state-transition` (existing tests).

## Rollout Notes

- Existing checkouts keep CRLF template bytes until next materialization; acceptable because the parser repair, not the `.gitattributes` pin, is the fix.
- The one-off local LF conversion applied to `config.md` during diagnosis stays in place until this repair lands (inherited constraint).
- Behavior change worth naming: a `config.md` whose frontmatter regex-matched today despite invalid YAML now warns and falls back — intended observability.
- Sanctioned input narrowing: fence-less `INV-*.md` files, previously accepted via the whole-document-YAML fallback, now reject with `INV_INVALID_DECLARATION`. The B5 sweep proves no shipped or fixture declaration is affected; check-issue should treat this as approved, not regression.
- `rewriteFrontmatter` writes whole-document LF; a hand-edited CRLF state file becomes LF on first rewrite — matches shipping primary-path behavior.

## Done Means

Every production hook parses frontmatter through `frontmatter-utils.ts`'s single fence expression, a registered fixture-proven gate blocks reintroductions through `hooks:selftest`, and a directive the framework cannot read warns through the site's established lane instead of silently defaulting — with the CRLF `config.md` profile honored end to end.

## Grounding Anchors

- `.claude/docs/reference-index.md` - Hooks/Schemas index slice and relevant selftest, schema, and `.gitattributes` rows.
- `.claude/docs/llm-context.md` - framework vocabulary for state surfaces and operator-authored invariants.
- `.claude/workflow/orchestrator/handoff-schema.md` - normative operator-invariant declaration format.
- `.claude/schemas/operator-invariant.schema.yaml` - closed invariant frontmatter schema.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` - `normalizeNewlines`, single fence expression, `null` vs `_error` contract; base for the three new operations.
- `.claude/hooks/infrastructure/hook-logger.ts` - `emit` stdout WARN lane, `pushWarn`/`RuleResult` aggregation, home of the new pure constructor.
- `.claude/hooks/index.ts` - `validateWarnings` stderr `console.warn` lane over the validators' own return shapes.
- `.claude/hooks/infrastructure/validation-profile.ts` - primary defect site; 5s TTL cache governs warning cardinality.
- `.claude/hooks/infrastructure/paths.ts` - `activeWorkspace` null-result cache and inline CRLF-only replace to delete.
- `.claude/hooks/infrastructure/phase-actor.ts` - `parseWorkspaceStateSnapshot` / `readEffectivePhaseSnapshot`, the sanctioned typed snapshot owner for B3.
- `.claude/hooks/posttool/posttool-agent.ts` - `processAgentProgression` double parse eliminated by snapshot derivation.
- `.claude/hooks/infrastructure/operator-invariants.ts` - whole-document-YAML fallback removed; `INV_INVALID_DECLARATION` family.
- `.claude/hooks/validation/validate-tool-budget.ts` - SKILL.md path gate, `FRONTMATTER_PATTERN`, `mcp_tools:` line-walk, `warnings: string[]` lane.
- `.claude/hooks/validation/skill-naming.ts` - SKILL.md gate, `FRONTMATTER_BLOCK_PATTERN`, `warning?` lane, null-name no-op.
- `.claude/hooks/validation/validate-phase-sequence.ts` and `.claude/hooks/validation/validate-state-transition.ts` - correct-but-local fence constants.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/infrastructure/ensure-spec-exists.ts`, `.claude/hooks/validation/validate-paragraph-rhythm.ts` - rewrite, migration, and removal consumers; `HORIZONTAL_RULE_PATTERN` gate negative.
- `.claude/hooks/tests/test-effective-phase-closure.ts` - closure-gate structural precedent (production walk, detector self-check).
- `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts` - exact ordered `BASELINE_TARGETS` registration constraint.
- `.claude/hooks/tests/test-migrate-mode-source.ts`, `test-paragraph-rhythm.ts`, `test-workspace-paths.ts`, `test-phase-actor.ts`, `test-validate-handoff-schema-invariants.ts` - existing consumer-owned regression homes.
- `package.json` - `hooks:selftest` chain into `hooks:verify:core` / `framework:verify:core`.
- `.claude/workflow/.spec-template/config.md` and `.gitattributes` - CRLF template bytes and current pin coverage.
- `issues/config.yaml` and `issues/.scripts/lifecycle.ts` - parsed grounding and lifecycle configuration.

## Doc/Code Tensions

- **Operator-invariants classification (resolved).** The planning synthesis grouped `operator-invariants.ts` with framework-written state surfaces, but the configured vocabulary and live contract define `INV-N.md` as operator-authored markdown frontmatter, and the live parser's fence-less fallback loads the entire document as YAML — accidental permissiveness. Resolution: strict frontmatter contract with `INV_INVALID_DECLARATION` on missing fence; the input narrowing is sanctioned here and gated on the B5 sweep. (`.claude/docs/llm-context.md`; `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/schemas/operator-invariant.schema.yaml`; `.claude/hooks/infrastructure/operator-invariants.ts`)
- **Planning Fork 3's "validators thread the helper-formatted message into their aggregated warning results" undersold the lane split.** Live `index.ts:validateWarnings` prints validator warnings via `console.warn` (stderr) from bespoke return shapes (`warnings: string[]`, `warning?: string`) with no `RuleResult`; `emit('WARN')` writes stdout. The helper is therefore a pure constructor with two delivery forms, and `pushWarn` applies only where a `RuleResult` already exists. (`.claude/hooks/index.ts`; `.claude/hooks/infrastructure/hook-logger.ts`)
- **Planning's B-item "convert `posttool-agent.ts:parseStateContext` to typed reads via `extractFrontmatter`" is superseded.** Converting the parse would still read the same state twice; `readEffectivePhaseSnapshot()` already returns the typed snapshot, so the double parse is deleted, not modernized. Planning's intent (one typed interpretation of state content) is met more completely. (`.claude/hooks/infrastructure/phase-actor.ts`; `.claude/hooks/posttool/posttool-agent.ts`)

## Addendum Log

- 2026-07-23: Scaffolded at import; awaits planning approval.
- 2026-07-23: Implementation synthesis — merged both independent positions and rebuttals. Adopted jointly: single-fence utility with `extractFrontmatter` delegating to `splitFrontmatter`; pure warning constructor with per-lane delivery; snapshot-derived posttool context with field-coverage gate; strict operator-invariant declarations with sanctioned-narrowing sweep; order-matched atomic gate registration; consumer-owned regression homes; A→D ordering. Resolved the one residual fork (lexical no-fence observability) for warning at both SKILL.md-gated lexical sites through their existing validator lanes, additive only.
- 2026-07-23: Implementation and degraded QA pass completed; refreshed the execution checklist, regression evidence, and advisory Quality Self-Check after full hook verification.
