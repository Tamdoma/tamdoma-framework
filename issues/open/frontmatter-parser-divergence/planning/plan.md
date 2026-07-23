# Planning Brief

Seed: `issues/open/frontmatter-parser-divergence.md`

## User Intent Snapshot

- Requested change: Repair the frontmatter-parsing contract so every hook resolves frontmatter identically regardless of line endings, make the sanctioned-parser convention self-enforcing, and replace silent parse-failure fallbacks with observable diagnostics.
- Outcome sought: An operator directive written to a framework-owned configuration surface is either honored or observably rejected — never silently discarded.
- Why this matters now: On a default Windows checkout, the framework's own bootstrap produces a CRLF `config.md` that its own severity-resolution hook cannot parse, so an authorized validation-profile downgrade was accepted and silently ignored, restoring stricter enforcement than the operator selected.
- Constraints and exclusions: No changes to operator-local version-control configuration; do not revert the one-off local line-ending conversion before the parser repair lands; do not merge with the skill-contract issues; do not audit validation severity policy itself.
- Decision trigger: All planning forks are resolved in this synthesis; planning advances when the operator approves this brief for implementation planning.

## Observed Symptom

A framework-owned configuration surface carrying a valid operator directive is read by a hook, fails to parse, and the hook returns its hardcoded default with no error, warning, or diagnostic. The failure is line-ending dependent: the same content parses under LF and fails under CRLF, because bypassing call sites match a fence pattern anchored on a bare newline against un-normalized file bytes. Confirmed live: `.claude/workflow/.spec-template/config.md` materializes with CRLF on disk, and `validation-profile.ts:117` matches `/^---\n/` against raw content, falling through to the default profile.

## Expected Behavior

1. Frontmatter parsing is line-ending agnostic across every consumer. The shared utility `.claude/hooks/infrastructure/frontmatter-utils.ts` already normalizes BOM, CRCRLF, CRLF, and CR before matching, and its header instructs all hooks to import from it.
2. A configuration directive that cannot be honored fails observably. A surface that exists but cannot be parsed is distinguishable from a surface that is absent.
3. Exactly one module declares the frontmatter fence; a registered check fails when a second declaration appears anywhere in production hook sources.

## Scope

The execution contract is the acceptance criterion's closure set — every production fence declaration outside the sanctioned utility — not the import-time six-site count. Both consultants converged on this after independent live scans. The full inventory, classified by conversion shape:

**Behavioral bypasses (parse wrong on some byte forms today):**

- `.claude/hooks/infrastructure/validation-profile.ts:117` — raw fence match on `config.md`, silent fallback to default profile. The primary defect site.
- `.claude/hooks/validation/validate-tool-budget.ts:61-65` — module-level raw `FRONTMATTER_PATTERN`, no normalization.
- `.claude/hooks/infrastructure/paths.ts:270-277` — inline CRLF-only normalization (no BOM/CR/CRCRLF) before a raw fence match; workspace sentinel resolution.
- `.claude/hooks/posttool/posttool-agent.ts:130` — raw fence match on runtime state content.
- `.claude/hooks/infrastructure/operator-invariants.ts:78-79` — `parseFrontmatter` replaces CRLF only (no BOM/CRCRLF/CR) before a local fence match. Reclassified from the import-time "confirmed correct" listing after live re-verification by both consultants.

**Behaviorally correct but violating single ownership (normalize, then match a local fence):**

- `.claude/hooks/validation/skill-naming.ts:109` — CR-tolerant local `FRONTMATTER_BLOCK_PATTERN` in `extractSkillName`.
- `.claude/hooks/validation/validate-phase-sequence.ts:163-164` — local fence constant in its own `extractFrontmatter`.
- `.claude/hooks/validation/validate-state-transition.ts:70-71` — local fence constant in `extractWorkflowState`.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts:59` — `syncPendingCheckpointToStateMd` normalizes, matches a local fence, and reassembles the document around a preserved frontmatter block (rewrite-shaped).

**Rewrite/strip sites needing new utility operations:**

- `.claude/hooks/infrastructure/ensure-spec-exists.ts:188` — `migrateLegacyRootMode`, CR-aware capture-group fence feeding a source-preserving replacement.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts:320` — `advancePhaseFromSnapshot` matches a fence then rewrites frontmatter fields and writes the file back. Observed callers normalize first, so converting it to the utility rewrite operation resolves the import-time "partially traced" criterion by construction.
- `.claude/hooks/validation/validate-paragraph-rhythm.ts:63` — strip-side `FRONTMATTER_PATTERN` used to remove frontmatter before paragraph analysis.

Also in scope: the silent-default behavior itself, independent of line endings.

## Non-Goals

- Changing operator-local git configuration (`core.autocrlf` guidance, docs telling operators to convert files).
- Reverting the situational LF conversion applied to one `config.md` during diagnosis (must not happen before the parser repair lands).
- The mutually-unsatisfiable-skill-contracts issues (separate subsystem).
- Auditing or redesigning the validation-profile system's severity policy. This explicitly excludes warning on a *recognized-but-unsupported* profile name: that value parses successfully and is rejected by policy lookup, which is a severity-policy behavior, not a parse failure. Recorded as a possible follow-up issue, deliberately not smuggled in here.
- Repo-wide line-ending renormalization; the `.gitattributes` pin covers future materialization only.

## Deliverables

1. `frontmatter-utils.ts` becomes the only lexical fence owner, exposing four operations: typed extraction (existing `extractFrontmatter`), a lexical split returning the normalized frontmatter body plus remainder, a source-preserving lexical rewrite (transform the fence body as text — never YAML reserialization), and frontmatter removal for the strip site.
2. Every production fence declaration in the closure inventory above is removed and routed through the utility.
3. Non-blocking, session-visible warning wherever a configuration surface exists but cannot be parsed, at every call site this issue touches; the hook proceeds on its default but the discard is observable and distinguishable from an absent surface. One shared helper in `hook-logger.ts` owns the stable warning code and wording; delivery flows through each runtime's established lane.
4. A self-enforcing closure gate, sibling to `.claude/hooks/tests/test-effective-phase-closure.ts`, with fixture-proven detection and no exemption list, registered in `hooks:selftest` with the matching `BASELINE_TARGETS` inventory update in `test-hooks-selftest-sandbox-wiring.ts`.
5. `.gitattributes` pinning for hook-parsed shipped template surfaces (`.claude/workflow/.spec-template/*.md text eol=lf`), labeled defense in depth.

## Inputs Reviewed

- Seed report `issues/open/frontmatter-parser-divergence.md` (import source; `seed_path` in `state.yaml`).
- Both consultant independent positions and both rebuttal addendums (`planning/claude.md`, `planning/codex.md`).
- Live surfaces listed under `## Grounding Anchors`.

## Findings

- The sanctioned utility's header is an instruction with no enforcement; adoption is majority but decaying per call site.
- The shipped template `config.md` is CRLF on a normalizing checkout; `.gitattributes` pins only `issues/.scripts/*.ts`.
- The enforcement precedent exists and is registered: `test-effective-phase-closure.ts` prevents phase reasoning from regressing to raw frontmatter parsing; registration flows through `package.json` `hooks:selftest` into `hooks:verify` and `framework:verify`, and the selftest chain's target inventory is itself asserted by `test-hooks-selftest-sandbox-wiring.ts:BASELINE_TARGETS`.
- `validation-profile.ts` falls back to the default profile on any parse miss with no diagnostic; fallback direction is stricter than the operator's selection — enforcement-relevant, not cosmetic.
- The same workspace state content is already parsed two ways in production: `phase-actor.ts:parseWorkspaceStateSnapshot` reads it typed through `extractFrontmatter`, while `posttool-agent.ts:parseStateContext` re-parses it with loose field regexes — an existing internal parser divergence, the exact systemic contract this issue removes.
- A regex-literal-only gate detector is provably insufficient: `validate-paragraph-rhythm.ts:72` carries a legitimate horizontal-rule pattern `/^---+$/`, and production modules contain template literals that *write* `---\n` blocks; the detector needs synthetic positive and negative fixtures.
- Caching affects warning cardinality: `validation-profile.ts` re-resolves on a 5-second TTL and `paths.ts:activeWorkspace` caches even null results; cardinality must be asserted in focused tests, not left accidental.

## Judge Synthesis

Both consultants converged independently on the load-bearing structure: full-closure migration (not the six-site list), a utility-owned lexical rewrite (never YAML reserialization), a fixture-proven closure gate registered through the existing selftest chain plus its sandbox-wiring inventory, template pinning as defense in depth alongside the parser repair, and non-blocking caller-visible warnings honoring the grill decisions. Four real forks remained; resolutions follow.

**Fork 1 — closure count.** Resolved before synthesis: Claude's rebuttal adopted Codex's live-scan inventory. The brief's Scope section above is the merged contract. No residual disagreement.

**Fork 2 — typed field reads vs preserved field-regex semantics at converted sites.** Resolved by surface class, making Codex's "where practical" boundary explicit as Claude demanded:

- *Framework-written state surfaces* (`posttool-agent.ts:parseStateContext`, `paths.ts:activeWorkspace`, `operator-invariants.ts:parseFrontmatter`) convert to typed reads via `extractFrontmatter`. Evidence decides this: the framework writes these files itself in LF YAML, and `parseWorkspaceStateSnapshot` already reads the same content typed — keeping the loose re-parse would preserve a live internal divergence, not avoid a hypothetical one. Each conversion ships with a focused test proving current accepted inputs still resolve.
- *Skill-authored surfaces* (`validate-tool-budget.ts:parseSkillMcpTools`, `skill-naming.ts:extractSkillName`) keep their existing field extraction, operating on the normalized fence body returned by the utility's split operation. These surfaces today tolerate frontmatter that strict `js-yaml` may reject; changing accepted inputs is a validation-policy change outside this issue's intent. Typed upgrade remains a permitted follow-up only with regression tests over real skill frontmatter.
- `validation-profile.ts` and the already-typed consumers (`validate-phase-sequence`, `validate-state-transition`) use `extractFrontmatter` — both consultants agreed.

**Fork 3 — warning ownership.** Merged from both halves: the parser utility stays pure and returns discriminated outcomes (`null` = absent/no fence, `_error` = exists-but-unparseable) — Codex's purity point, conceded by Claude. One shared helper beside `emit` in `hook-logger.ts` owns the stable code (`frontmatter-parse-failed`-class), wording, and structured fields — Claude's single-owner point, addressing the decay pattern. Delivery uses each runtime's established lane: validators thread the helper-formatted message into their aggregated warning results (`index.ts:validateWarnings`), direct adapters and infrastructure call `emit('WARN', ...)` through the helper. No process-global dedupe state — Codex's cardinality argument wins on evidence (hooks are short-lived; hidden global state can suppress a legitimately repeated failure); instead each converted consumer's focused test asserts warning cardinality explicitly, including the validation-profile 5-second-TTL case.

**Fork 4 — unrecognized profile names.** Codex is right that warning on a recognized-but-unsupported profile value is severity-policy observability, not parse repair, and the non-goals exclude the severity-policy audit. Excluded from this issue and recorded explicitly under Non-Goals as a candidate follow-up. Claude's underlying concern (a directive silently ignored) is still met for the defect class this issue owns: parse failure now warns.

## Decision

Extend `frontmatter-utils.ts` with split, rewrite, and removal operations; add one warning-formatting helper to `hook-logger.ts`; convert the full closure inventory (typed reads at framework-written surfaces, preserved lexical field extraction at skill-authored surfaces); land the fixture-proven closure gate with both registration updates; pin the template directory in `.gitattributes`. Order: utility helpers with byte-variant unit tests → site conversions with focused per-site tests → closure gate (can only pass once all local patterns are gone) → `.gitattributes` pin.

## Detailed Checklist

### Workstream A — Utility operations

- [ ] Add a lexical split operation to `frontmatter-utils.ts` returning the normalized frontmatter body and the remainder (`null` when no fence), for field-regex consumers and reassembly sites.
- [ ] Add a source-preserving rewrite operation: normalize, match, apply a caller-supplied text transform to the fence body, reassemble; lexical only, never YAML reserialization.
- [ ] Add a frontmatter-removal operation for strip-side consumers.
- [ ] Table-driven unit tests for all utility operations across LF, CRLF, CRCRLF, CR, and BOM-prefixed inputs, including malformed YAML and no-fence cases.
- [ ] Add the shared warning helper to `hook-logger.ts` beside `emit`: stable code, uniform wording, structured `{ path, reason }` fields; pure formatting plus an emit wrapper — no global dedupe state.

### Workstream B — Close the parsing divergence (full inventory)

- [ ] Convert `validation-profile.ts:getProfileName` to `extractFrontmatter`; distinguish `null` (absent → current silent default) from `_error` (warn, then default); delete the local fence regex and the bare `catch` swallow around the config read.
- [ ] Convert `posttool-agent.ts:parseStateContext` to typed reads via `extractFrontmatter`, aligning it with `phase-actor.ts:parseWorkspaceStateSnapshot`; focused test proves current accepted state files still resolve; warn on exists-but-unparseable.
- [ ] Convert `paths.ts:activeWorkspace` to a typed read via `extractFrontmatter`; delete the inline `\r\n`-only replace; warn on exists-but-unparseable; focused test asserts warning cardinality under the null-result cache.
- [ ] Convert `operator-invariants.ts:parseFrontmatter` to the utility (typed read); delete the CRLF-only replace and local fence.
- [ ] Convert `validate-tool-budget.ts:parseSkillMcpTools` to the utility split operation, keeping its `mcp_tools:` line-walk over the normalized body; delete `FRONTMATTER_PATTERN`; thread the warning into the validator's aggregated warning result.
- [ ] Convert `skill-naming.ts:extractSkillName` to the split operation, keeping its field extraction; delete `FRONTMATTER_BLOCK_PATTERN`.
- [ ] Convert `validate-phase-sequence.ts` and `validate-state-transition.ts` to `extractFrontmatter`; delete both local fence constants (no behavior change expected — assert via existing tests).
- [ ] Convert `ensure-spec-exists.ts:migrateLegacyRootMode` and `hook-state-checkpoint.ts:advancePhaseFromSnapshot` to the rewrite operation; delete both local patterns.
- [ ] Convert `hook-state-checkpoint.ts:syncPendingCheckpointToStateMd` to the split operation for its match-and-reassemble shape; delete the local fence.
- [ ] Convert `validate-paragraph-rhythm.ts` frontmatter stripping to the removal operation; delete its `FRONTMATTER_PATTERN` (the horizontal-rule pattern at line 72 is not a fence declaration and stays).
- [ ] At every converted read site, distinguish absent surface from exists-but-unparseable; on the latter emit the shared warning through the site's established lane while proceeding on the default.

### Workstream C — Make the convention self-enforcing

- [ ] Write `test-frontmatter-fence-closure.ts` on the `test-effective-phase-closure.ts` model: recursive production-source walk excluding `tests/`, fence ownership permitted only in `frontmatter-utils.ts`, violation-list assertion naming every offending path.
- [ ] Detector fixtures: synthetic positives covering all removed legacy shapes (raw regex literal, named pattern constant, CR-tolerant variant, constructed pattern) and synthetic negatives (horizontal-rule `/^---+$/`, template literals that write `---\n` blocks, test-harness builders).
- [ ] Register the gate in `package.json:hooks:selftest` and update `test-hooks-selftest-sandbox-wiring.ts:BASELINE_TARGETS` to match, so `hooks:verify` and `framework:verify` carry it.

### Workstream D — Defense in depth

- [ ] Append `.claude/workflow/.spec-template/*.md text eol=lf` to `.gitattributes`; no repo-wide renormalization in this issue.
- [ ] Rollout note: existing checkouts keep CRLF template bytes until next materialization; acceptable because the parser repair, not the pin, is the fix.

### Verification and regression

- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- [ ] Fence handling resolves identically for CRLF, CRCRLF, CR, LF, and BOM-prefixed inputs at each converted site.
- [ ] End-to-end: a CRLF `config.md` with `validation_profile` set is honored on a default Windows checkout without git or line-ending intervention.
- [ ] Skill-authored surfaces: focused tests prove `validate-tool-budget` and `skill-naming` accept the same inputs before and after conversion.
- [ ] Framework-written surfaces: focused tests prove current state files resolve identically through the typed reads.
- [ ] Rewrite sites: state rewrite and legacy migration preserve body content and field semantics across newline variants; whole-file LF normalization on write matches the already-shipping primary-path behavior.
- [ ] Warning cardinality asserted per consumer, including the validation-profile 5s-TTL and `activeWorkspace` null-cache cases.
- [ ] The closure gate passes on the repaired tree and fails on a synthetic reintroduced fence.

## Acceptance Criteria

- Frontmatter extraction across the hook tree resolves identically for CRLF, CRCRLF, CR, LF, and BOM-prefixed inputs, verified against the behavioral-bypass sites.
- No frontmatter fence pattern is declared outside the sanctioned utility — the full Scope inventory is converted, including rewrite and strip sites, absorbed by the new utility operations; a fixture-proven check with no exemption list fails when one is reintroduced, and its registration includes the sandbox-wiring inventory update.
- A configuration surface that exists but cannot be parsed produces a non-blocking, session-visible warning at every repaired call site — one shared code and wording, delivered through each runtime's established lane — and is distinguishable from an absent surface.
- An operator-set validation profile in a template-derived `config.md` is honored on a default Windows installation without operator-side git or line-ending intervention.
- Skill-authored surfaces accept the same frontmatter inputs after conversion; framework-written surfaces resolve current state files identically through typed reads.

## Done Means

Every hook parses frontmatter through one normalizing owner, a registered check blocks regressions, and a directive the framework cannot read is loudly distinguishable from a directive never written.

## Grounding Anchors

- `.claude/docs/reference-index.md` - grounding index; Hooks/Schemas rows consulted (read, partial: Skills section pages beyond row coverage omitted — only frontmatter/gitattributes/closure-gate rows needed).
- `.claude/hooks/infrastructure/frontmatter-utils.ts` - sanctioned utility; normalization, `null` vs `_error` contract, and mandatory-path header confirmed live.
- `.claude/hooks/infrastructure/validation-profile.ts` - primary defect site; raw fence, silent default, and 5s cache TTL confirmed live.
- `.claude/hooks/infrastructure/paths.ts` - workspace sentinel site; partial CRLF-only normalization and null-result caching confirmed at `activeWorkspace`.
- `.claude/hooks/validation/validate-tool-budget.ts` - bypassing site; module-level raw pattern and `mcp_tools:` line-walk confirmed.
- `.claude/hooks/posttool/posttool-agent.ts` - bypassing site; loose field-regex re-parse of state content confirmed at `parseStateContext`.
- `.claude/hooks/infrastructure/phase-actor.ts` - typed parse of the same state content confirmed at `parseWorkspaceStateSnapshot` (synthesis pass).
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` - two rewrite-shaped fence sites confirmed: `syncPendingCheckpointToStateMd` (normalize-then-local-fence, synthesis pass) and `advancePhaseFromSnapshot`.
- `.claude/hooks/infrastructure/operator-invariants.ts` - behavioral partial bypass confirmed at `parseFrontmatter` (CRLF-only replace).
- `.claude/hooks/validation/validate-paragraph-rhythm.ts` - strip-side fence pattern and legitimate horizontal-rule pattern confirmed.
- `.claude/hooks/validation/validate-state-transition.ts` - correct-but-local-fence consumer confirmed at `extractWorkflowState`.
- `.claude/hooks/validation/validate-phase-sequence.ts` - correct-but-local-fence consumer confirmed at its `extractFrontmatter`.
- `.claude/hooks/validation/skill-naming.ts` - CR-tolerant local pattern confirmed at `extractSkillName`.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` - CR-aware match-for-rewrite site confirmed at `migrateLegacyRootMode`.
- `.claude/hooks/infrastructure/hook-logger.ts` - `emit` WARN channel and `writeHookSpecificOutput` protocol carrier confirmed.
- `.claude/hooks/index.ts` - validator warning aggregation lane (`validateWarnings`) cited by both consultants.
- `.claude/hooks/tests/test-effective-phase-closure.ts` - closure-gate precedent; production walk and detector self-check confirmed.
- `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts` - `BASELINE_TARGETS` selftest inventory confirmed as co-registration surface.
- `package.json` - `hooks:selftest` chain and its flow into `hooks:verify`/`framework:verify` confirmed.
- `.claude/workflow/.spec-template/config.md` - CRLF on disk confirmed byte-level.
- `.gitattributes` - pins only `issues/.scripts/*.ts`; template unpinned, confirmed.
- `issues/config.yaml` - grounding configuration (read via lifecycle parser).

## Doc/Code Tensions

- **Seed anchor `.claude/hooks/posttool/posttool-task.ts` resolves to nothing.** The live raw-fence post-tool site is `.claude/hooks/posttool/posttool-agent.ts:130`. Corrected at import; the seed file is left untouched.
- **Seed describes `paths.ts` as matching "un-normalized content"; live code partially normalizes.** `paths.ts:270` strips CRLF inline but not BOM/CR/CRCRLF — a partial bypass, not a fully raw match.
- **Sanctioned-parser instruction is documentation, not enforcement** (`frontmatter-utils.ts:7-8` header vs. live bypasses; no check detects violation). Confirmed; this issue adds the enforcement.
- **Reference index documents `.gitattributes` as pinning byte-sensitive surfaces, but only the lifecycle scripts are pinned**; the hook-parsed template `config.md` is unpinned. The index row is accurate about current state; the application is incomplete.
- **The import-time six-site deliverable count was narrower than the no-exemption acceptance criterion.** Resolved in this synthesis: the Scope inventory now carries the full closure set found by both consultants' live scans.
- **`operator-invariants.ts` was incorrectly classified as a confirmed-correct consumer at import.** Its parser replaces CRLF only (line 78); reclassified as a behavioral partial bypass. Resolved in Scope.
- **The same workspace state content is parsed two ways in production** (`phase-actor.ts:parseWorkspaceStateSnapshot` typed vs `posttool-agent.ts:parseStateContext` loose regexes) — recorded during synthesis; resolved by the Fork 2 decision converting the loose site to the typed path.

## Addendum Log

- 2026-07-23: Imported from portable seed `issues/open/frontmatter-parser-divergence.md`; anchors re-resolved live; posttool anchor corrected; paths.ts characterization refined; two additional local fence patterns recorded.
- 2026-07-23: Grill round 1 — operator accepted all four recommended options (non-blocking in-session warning; full fence-pattern ban with utility rewrite helper; unparseable-vs-absent distinction at all touched sites; .gitattributes template pinning included).
- 2026-07-23: Codex planning pass reconciled the six-site deliverable count with the broader no-exemption closure criterion after a live production-source scan.
- 2026-07-23: Planning synthesis — merged both positions and rebuttals; resolved four forks (full closure inventory; typed reads at framework-written surfaces with preserved lexical extraction at skill-authored surfaces; single-owner warning helper delivered through established lanes without global dedupe; unrecognized-profile-name warning excluded as severity policy); added `syncPendingCheckpointToStateMd` and the phase-actor dual-parse divergence from live verification.
