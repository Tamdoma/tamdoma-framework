# Position

The approved planning synthesis leaves no design forks open; the implementation question is sequencing, API shape, and where the live codebase imposes constraints the planning brief only summarizes. My position: execute in four strictly ordered workstreams (utility → conversions → gate → pin) with the gate landing last because it can only pass once every local fence is gone, and shape the three new utility operations so that every converted site is a deletion-plus-one-call change, never a reimplementation.

Three implementation-level facts from this pass sharpen the plan beyond the planning brief:

1. **The warning helper must compose with `pushWarn`, not parallel it.** `hook-logger.ts` already owns the emit-and-aggregate pattern: `pushWarn(result, code, message, meta)` emits `WARN` and pushes a `DiagnosticEntry` into the validator's `RuleResult.warnings` in one call (`.claude/hooks/infrastructure/hook-logger.ts:260-263`). The shared frontmatter-warning helper should therefore be a pure formatter returning `{ code, message, meta }` with the stable code, which validator sites spread into `pushWarn` and infrastructure sites spread into `emit('WARN', ...)`. Adding a second emit-and-aggregate wrapper would duplicate the existing primitive (`.claude/hooks/infrastructure/hook-logger.ts:239-271`).
2. **Gate registration is order-sensitive, not just membership-sensitive.** `test-hooks-selftest-sandbox-wiring.ts` asserts the `hooks:selftest` chain equals `[...BASELINE_TARGETS, ...SANCTIONED_ADDITIONS]` by exact `JSON.stringify` comparison (`.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts:139-143`). The new gate must be inserted at the same index in both `package.json:hooks:selftest` and `BASELINE_TARGETS` — I recommend immediately after `test-effective-phase-closure.ts` in both, keeping the two closure gates adjacent (`.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts:9-15`, `package.json:hooks:selftest`).
3. **"Exists but unparseable" splits by operation kind.** Only the typed read can observe a YAML parse failure — `extractFrontmatter` returns `{ _error }` from the `yaml.load` catch (`.claude/hooks/infrastructure/frontmatter-utils.ts:31-42`). The lexical split/rewrite/remove operations never parse YAML, so at lexical sites the observable failure classes are *file absent* vs *file exists but no fence matched* (split returns `null` on real content). The per-site warning items in Workstream B must be specified against the class each site can actually observe, or the acceptance criterion "distinguishable from an absent surface" is untestable at lexical sites.

# Recommended Direction

**Workstream A — utility surface (first, with tests before any conversion).**

Extend `frontmatter-utils.ts` with three exported operations, all built on the existing `normalizeNewlines` and the single fence regex at `frontmatter-utils.ts:33` (which remains the only fence literal in production):

- `splitFrontmatter(content): { frontmatter: string; body: string } | null` — normalize, match, return the raw fence body text and the normalized remainder after the closing fence; `null` when no fence. Serves the field-regex consumers (`validate-tool-budget`, `skill-naming`), and `syncPendingCheckpointToStateMd`'s match-and-reassemble shape.
- `rewriteFrontmatter(content, transform: (frontmatter: string) => string): string | null` — normalize, match, apply the caller's text transform to the fence body, reassemble the whole document; `null` when no fence; lexical only, never YAML reserialization. Serves `migrateLegacyRootMode` and `advancePhaseFromSnapshot`. Output is whole-document LF, which matches the already-shipping write behavior at those sites per the planning brief.
- `removeFrontmatter(content): string` — normalized content with the fence stripped when present, normalized content unchanged otherwise. Serves `validate-paragraph-rhythm`.

Add `frontmatterParseWarning(path: string, reason: string)` to `hook-logger.ts` beside `emit`: a pure formatter returning the stable code (`frontmatter-parse-failed`), uniform message, and `{ path, reason }` meta. No emit inside, no state — call sites choose `pushWarn` or `emit('WARN', ...)` per their runtime lane (`.claude/hooks/infrastructure/hook-logger.ts:41-46,260-263`).

**Workstream B — conversions, behavioral bypasses first.**

Order inside B by risk-of-regression and acceptance leverage:

1. `validation-profile.ts:getProfileName` — the primary defect; converting it plus its warning delivers the end-to-end acceptance criterion (CRLF `config.md` honored). Convert first so the E2E check is available early as a canary.
2. Remaining behavioral bypasses: `posttool-agent.ts:parseStateContext` (typed, aligned with `phase-actor.ts:parseWorkspaceStateSnapshot`), `paths.ts:activeWorkspace` (typed), `operator-invariants.ts:parseFrontmatter` (typed), `validate-tool-budget.ts:parseSkillMcpTools` (split).
3. Ownership-only conversions with no expected behavior change: `skill-naming.ts` (split), `validate-phase-sequence.ts` and `validate-state-transition.ts` (typed — they already normalize).
4. Rewrite/strip sites last within B, since they depend on the newest utility operations and touch write paths: `ensure-spec-exists.ts:migrateLegacyRootMode` (rewrite), `hook-state-checkpoint.ts:advancePhaseFromSnapshot` (rewrite), `hook-state-checkpoint.ts:syncPendingCheckpointToStateMd` (split), `validate-paragraph-rhythm.ts` (remove; the horizontal-rule pattern at line 72 stays).

Each conversion is one commit-sized unit: delete the local pattern, call the utility, wire the warning through the site's lane, land the site's focused test.

**Workstream C — the gate, modeled byte-for-byte on the precedent.**

`test-frontmatter-fence-closure.ts` copies the `test-effective-phase-closure.ts` structure: recursive production walk excluding `tests/` (`.claude/hooks/tests/test-effective-phase-closure.ts:8-16`), a detector function local to the test file, `frontmatter-utils.ts` as the sole approved owner, a violation-list assertion naming offending paths, and in-file synthetic self-check tests exactly like the precedent's `legacySource` fixture test (`.claude/hooks/tests/test-effective-phase-closure.ts:45-52`). Fixtures: positives for each removed legacy shape (raw literal, named constant, CR-tolerant variant, `new RegExp` construction); negatives for `/^---+$/` and template literals writing `---\n`. Register per the order-sensitive rule in Position point 2.

**Workstream D — the pin.** Append `.claude/workflow/.spec-template/*.md text eol=lf` to `.gitattributes` (currently pins only `issues/.scripts/*.ts`), plus the rollout note. Trivial and independent; last.

**Warning semantics per site class** (resolving Position point 3):

- Typed-read sites warn on `isFrontmatterError(fm)` (`frontmatter-utils.ts:44-46`) — true exists-but-unparseable.
- `validation-profile.ts` additionally distinguishes file-absent (silent default, current behavior) from read-succeeded-but-error/no-fence (warn, then default), replacing the bare `catch` swallow.
- Lexical sites (`validate-tool-budget`, `skill-naming`) warn when content was read but `splitFrontmatter` returns `null` — the "exists but no fence" class, which is what those validators can observe and what today silently no-ops.

# Risks

- **Typed-read conversions can narrow accepted inputs at framework-written surfaces.** `extractFrontmatter` runs strict `js-yaml` (`frontmatter-utils.ts:37-41`); a state file that today satisfies a loose field regex but fails strict YAML would change behavior. Planning already bounds this: framework-written files are framework-emitted LF YAML. Mitigation is the mandated focused test per conversion proving current accepted inputs still resolve.
- **Rewrite-operation normalization is a whole-file side effect.** `rewriteFrontmatter` returns fully normalized documents; a CRLF state file becomes LF on the next rewrite. Planning accepts this as matching shipping primary-path behavior — the per-site regression items must actually assert body-content preservation across newline variants, not just field values.
- **Detector precision.** Too-narrow misses reintroductions (the named-constant and `new RegExp` shapes); too-broad flags the horizontal-rule pattern or template-literal writers. The in-file fixture tests are the control; both fixture classes must land with the gate, not after.
- **Warning cardinality under caches.** `validation-profile.ts` re-resolves on a 5s TTL and `paths.ts:activeWorkspace` caches null results — warn-per-resolve is the intended semantic (no dedupe state), and the focused tests must pin the observed counts so cache changes can't silently multiply or suppress warnings.
- **Registration drift.** Any mismatch between the `hooks:selftest` insertion index and the `BASELINE_TARGETS` index fails `test-hooks-selftest-sandbox-wiring.ts` — run `bun run hooks:selftest` immediately after registration, before proceeding.

# Simpler Alternative

Convert only the five behavioral-bypass sites and gate with an exemption list for the seven ownership-only sites. Rejected: the grill locked a full fence-pattern ban with no exemption list, and an exemption list is exactly the decay vector the closure gate exists to prevent — the precedent gate carries no exemption list either (`.claude/hooks/tests/test-effective-phase-closure.ts:32-43`). The genuinely simpler concession already inside my direction is keeping lexical field extraction at skill-authored surfaces instead of forcing typed reads everywhere, per the Fork 2 resolution.

# Checklist

Ordered execution steps; each step verifiable before the next begins.

**A. Utility and helper (blocks everything else)**

- [ ] A1. Add `splitFrontmatter`, `rewriteFrontmatter`, `removeFrontmatter` to `frontmatter-utils.ts`, all routed through `normalizeNewlines` and the single existing fence regex.
- [ ] A2. Table-driven unit tests: LF/CRLF/CRCRLF/CR/BOM inputs × {valid fence, malformed YAML, no fence, fence-only, empty} for all four operations, including reassembly fidelity for split and rewrite.
- [ ] A3. Add `frontmatterParseWarning` pure formatter to `hook-logger.ts` beside `emit`; unit-assert stable code and field shape.
- [ ] A4. `bun run hooks:typecheck` passes.

**B. Conversions (each: delete local pattern → call utility → wire warning → focused test)**

- [ ] B1. `validation-profile.ts:getProfileName`: typed read; absent → silent default; `_error` or no-fence-on-existing-content → warn via `emit('WARN', frontmatterParseWarning(...))`, then default; delete local fence and bare `catch`. Focused test asserts warning cardinality across the 5s TTL.
- [ ] B2. E2E canary: CRLF `config.md` with `validation_profile` set resolves the operator's profile on Windows bytes.
- [ ] B3. `posttool-agent.ts:parseStateContext`: typed read aligned with `parseWorkspaceStateSnapshot`; warn on `_error`; focused test over current accepted state files.
- [ ] B4. `paths.ts:activeWorkspace`: typed read; delete inline `\r\n` replace; warn on `_error`; test asserts cardinality under null-result cache.
- [ ] B5. `operator-invariants.ts:parseFrontmatter`: typed read; delete CRLF-only replace and local fence.
- [ ] B6. `validate-tool-budget.ts:parseSkillMcpTools`: split operation, keep `mcp_tools:` line-walk; warn (no fence on existing content) via `pushWarn` into the validator lane; delete `FRONTMATTER_PATTERN`; before/after input-acceptance test.
- [ ] B7. `skill-naming.ts:extractSkillName`: split operation, keep field extraction; delete `FRONTMATTER_BLOCK_PATTERN`; before/after input-acceptance test.
- [ ] B8. `validate-phase-sequence.ts` + `validate-state-transition.ts`: typed reads; delete both fence constants; existing tests assert no behavior change.
- [ ] B9. `ensure-spec-exists.ts:migrateLegacyRootMode` + `hook-state-checkpoint.ts:advancePhaseFromSnapshot`: rewrite operation; regression tests assert body preservation and field semantics across newline variants.
- [ ] B10. `hook-state-checkpoint.ts:syncPendingCheckpointToStateMd`: split operation for match-and-reassemble; delete local fence.
- [ ] B11. `validate-paragraph-rhythm.ts`: removal operation; delete `FRONTMATTER_PATTERN`; horizontal-rule pattern untouched.
- [ ] B12. Sweep: no fence-shaped pattern remains outside `frontmatter-utils.ts` in production sources (manual grep pre-gate).

**C. Closure gate**

- [ ] C1. Write `test-frontmatter-fence-closure.ts` on the precedent's structure: production walk excluding `tests/`, single approved owner, violation-list assertion.
- [ ] C2. In-file fixture self-checks: four positive shapes, two negative shapes; all pass.
- [ ] C3. Insert into `package.json:hooks:selftest` immediately after `test-effective-phase-closure.ts` and into `BASELINE_TARGETS` at the matching index; `bun run hooks:selftest` passes.
- [ ] C4. Negative proof: temporarily reintroduce a synthetic fence in a scratch production file → gate fails naming the path → revert.

**D. Pin and closeout**

- [ ] D1. Append `.claude/workflow/.spec-template/*.md text eol=lf` to `.gitattributes`; rollout note recorded (existing checkouts keep CRLF template bytes until next materialization; parser repair is the fix).
- [ ] D2. `bun run hooks:verify` passes end to end.

## Rebuttal Addendum

Written against Codex's independent implementation position. I verified Codex's three load-bearing factual claims against live surfaces this pass; all three hold, and two of them correct my own position.

**Conceded — validator warning lane (Codex's Risk 3 corrects my Position point 1).** My independent position routed validator-side warnings through `pushWarn` into `RuleResult.warnings`. That is the wrong lane for the two skill-surface validators this issue touches: live `index.ts:validateWarnings` prints `validateToolBudget(...).warnings` and `validateSkillNaming(...).warning` via `console.warn` (stderr) directly from the validators' own return shapes — no `RuleResult` is involved (`.claude/hooks/index.ts:95-123`). Meanwhile `emit('WARN', ...)` writes to stdout (`.claude/hooks/infrastructure/hook-logger.ts:41-46`), so the two lanes genuinely differ by stream and format. Converged shape: the `hook-logger.ts` helper is a pure diagnostic constructor (stable code, message, `{ path, reason }`) plus a formatted-string form for the `console.warn` lane and an emit wrapper for direct adapters — Codex's constructor-plus-wrapper is the right composition, and my `pushWarn` suggestion applies only at sites where `RuleResult` is actually the carrier.

**Accepted — `extractFrontmatter` should consume `splitFrontmatter`.** My position left the existing fence regex in place with new operations built beside it; Codex's shape has the typed read delegate to the split, leaving exactly one fence declaration even inside the utility (`.claude/hooks/infrastructure/frontmatter-utils.ts:31-42`). Strictly better: it makes the gate's single-owner assertion true at the expression level, not just the file level, and costs nothing.

**Accepted with a landing condition — operator-invariants reclassification.** Codex is right and the planning brief's Fork 2 classification is wrong for this site: `parseFrontmatter` falls back to loading the *entire document* as YAML when no fence matches (`const raw = match ? match[1] : normalized`, `.claude/hooks/infrastructure/operator-invariants.ts:77-86`), and the artifact is an operator-authored declaration whose schema declares frontmatter (`.claude/schemas/operator-invariant.schema.yaml`). The fallback is accidental permissiveness; rejecting missing-fence through the existing `INV_INVALID_DECLARATION` throw family is the correct observable-failure shape for this site — it already throws loudly on invalid input, so no warning lane is needed here. Landing condition: this narrows accepted inputs, which planning's "current accepted inputs still resolve" constraint was written to prevent, so the conversion must ship with (a) a sweep proving no shipped or fixture `INV-*.md` relies on fence-less parsing, and (b) an explicit line in the synthesized `implementation/plan.md` recording the sanctioned narrowing so check-issue doesn't flag it as regression.

**Agreed in direction, verification gate added — posttool-agent derives from the snapshot.** Codex's proposal is deeper than mine and better: `processAgentProgression` already calls `readEffectivePhaseSnapshot()` and then hands the raw content to `parseStateContext` for a second fence parse (`.claude/hooks/posttool/posttool-agent.ts:343-344`) — my "convert `parseStateContext` to `extractFrontmatter`" would still parse the same content twice, merely correctly. Deriving mode/blueprint/phase from the typed snapshot deletes the divergence instead of aligning it. Gate: verify `WorkspaceStateSnapshot` actually exposes every field `parseStateContext` extracts; any missing field is added to `phase-actor.ts:parseWorkspaceStateSnapshot` (the sanctioned owner), never recovered via a local re-parse. The `parallel_execution` task-list scan stays a body-level lexical read over the snapshot content, as Codex specifies.

**Held — silence at lexical no-fence sites recreates the defect shape.** Codex would keep `null` (no fence) silent at the skill-surface lexical sites. I hold that a skill file whose frontmatter fence exists in intent but fails to match (malformed fence, not absent header) silently loses its `mcp_tools` budget check — content-present-but-no-fence at `validate-tool-budget.ts:parseSkillMcpTools` is precisely the "directive written but silently discarded" class this issue exists to eliminate, and at a lexical site it is the *only* observable failure class (`.claude/hooks/validation/validate-tool-budget.ts:61-65`). The cost is bounded: skill files legitimately without frontmatter would warn only at sites that require frontmatter to act. If synthesis judges the false-positive surface too broad for `skill-naming.ts`, the minimum holding is warn-at-`validate-tool-budget` where a budget directive can be lost. This is the one residual fork for synthesis.

**Agreed without friction:** folding site regressions into the existing consumer-owned test files (`test-migrate-mode-source.ts`, `test-workspace-paths.ts`, `test-phase-actor.ts`, `test-validate-handoff-schema-invariants.ts`) instead of parallel new files; package-registration and `BASELINE_TARGETS` as one atomic change; the closure-gate shape and fixtures; the `.gitattributes` line; overall A→D ordering.

## Addendum Log

- 2026-07-23: Scaffolded at import.
- 2026-07-23: Independent implementation position written from the approved planning synthesis and a live grounding pass over `frontmatter-utils.ts`, `hook-logger.ts`, `test-effective-phase-closure.ts`, `test-hooks-selftest-sandbox-wiring.ts`, and `package.json`.
- 2026-07-23: Rebuttal addendum written against Codex's independent position; conceded the validator warning lane after live verification of `index.ts:validateWarnings`, accepted the operator-invariants reclassification with a landing condition, accepted snapshot-derived posttool parsing with a field-coverage gate, held the lexical no-fence warning as the residual synthesis fork.
