# Implementation Brief

Issue: `issues/open/draft-spec-write/`
Status: Synthesized — awaiting execution approval. Two named deviations from planning wording are ratified by approving this brief (see Rollout Notes).

## Inherited Intent Snapshot

- **Requested change**: Invert the `.spec/` write gate to default-allow with a protected core. Unmatched consumer paths become writable with honest advisory steering; blocking shrinks to traversal, cross-workspace writes, and high-confidence structured near-misses — including malformed paths inside framework-owned namespaces.
- **Execution outcome sought**: The incident path class `.spec/<category>/<project>/<doc>.md` round-trips through Write/Edit with no per-file ceremony. The protected core does not weaken. Every advisory and block message derives from the live pattern catalog. Literal Bash writes get identical answers through the shared chokepoint.
- **Why this implementation matters now**: A legitimate consumer edit was hard-blocked and completed through an unaudited Bash stdin-interpreter seam. Over-blocking trains bypasses; the operator confirmed the mess is permanent and superseded the blocking posture.
- **Constraints and exclusions**: Protected core must not weaken. Reads stay ungated. No declaration registry, no allowlist expansion, no consumer-repo cleanup. Drift in consumer space is an accepted cost.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Operator approves this synthesis (`I-synth → I-ready`), which ratifies the two named deviations in Rollout Notes.

## Implementation Scope

- `.claude/hooks/validation/validate-spec-path.ts` — catalog metadata, `renderLaneCatalog`, `protectedCoreViolation`, fallthrough inversion, `advisory` field on `SpecPathResult`, deletion of both `expectedPatterns` arrays.
- `.claude/hooks/index.ts` — structured advisory emission on allowed writes carrying an advisory (`preWriteValidation` → entrypoint).
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — Tier 1 interpreter-seam closure only (stdin/heredoc/pipe/`-`); literal parity needs zero changes (inherited through `decideTarget`).
- `.claude/hooks/tests/test-write-lane-reachability.ts` — all new fixtures; no parallel suite.
- `.claude/docs/validation.md` (§ Write-Lane Enforcement) and `.claude/docs/reference-index.md` (four Hooks rows) — rewritten last against final behavior.

## Non-Goals

- No weakening of the protected core; traversal, cross-workspace, structured near-misses, and reserved framework-family near-misses keep blocking unconditionally.
- No `shouldBlock('spec-path')` wiring — protected-core blocks stay outside profile severity (resolved fork; see Judge Synthesis).
- No script-file interpreter-operand closure — Tier 2 is out of scope unless the operator orders it (named deviation; see Rollout Notes).
- No declaration registry, no per-file authorization, no expansion of `MUTATION_COMMANDS` into creation commands (`touch`, `New-Item`, …).
- No changes to `validate-write-lane-reachability.ts` decision logic, the placeholder/content validators, or read gating.
- No new module, no new abstraction type — all path-policy changes live in the existing validator file.

## Deliverables

- Inverted `decideSpecPath`: unmatched paths that trip no protected-core rule return `{ allowed: true, advisory }` with catalog-derived steering text.
- Named `protectedCoreViolation` evaluator covering cross-workspace (null workspace included), bucket near-misses, typo-map hits, category-first layout, and framework-owned family near-misses.
- Mandatory `displayPattern`/`scope`/`family` metadata on every `SpecPatternDef`; both `expectedPatterns` arrays deleted; one `renderLaneCatalog` renderer.
- Structured advisory delivery via `writeHookSpecificOutput('PreToolUse', { additionalContext }, systemMessage)` on allowed writes.
- Tier 1 interpreter-seam closure with pipe-connectivity precision; script-file boundary documented.
- Full fixture matrix in `test-write-lane-reachability.ts`; docs rewritten against final behavior.

## Inputs Reviewed

- `implementation/claude.md` and `implementation/codex.md` — independent positions plus one rebuttal round each.
- `planning/plan.md` — approved default-allow-with-protected-core decision contract.
- Live surfaces re-verified during this synthesis pass: `validate-spec-path.ts`, `index.ts`, `validate-orchestrator-work.ts`, `classify-spec-bash-mutation.ts`, `validation-profile.ts`, `hook-logger.ts`, `test-write-lane-reachability.ts`; suite baseline re-run: 18 passed, 0 failed.

## Findings

- **Gate order is load-bearing for fixtures.** `preWriteValidation` calls `validateOrchestratorWork('Write', …)` first for both Write and Edit — the tool name is hardcoded at `index.ts:146` — and that validator blocks bucket shapes (`deliverables`/`qa`/`logs`/browser-automation) on its own authority via `decideSkillOutputPath`. A bucket near-miss probed at pipeline or spawned-hook level passes for the wrong reason; near-miss classes must probe `decideSpecPath` directly (`.claude/hooks/index.ts`, preWriteValidation; `.claude/hooks/validation/validate-orchestrator-work.ts`, decideSkillOutputPath).
- **Reserved-family blocking is a requirement, not an enhancement.** `isOrchestratorAllowedPath` passes the entire `orchestrator/` prefix (`validate-orchestrator-work.ts:122`) and `decideSkillOutputPath` does not block orchestrator paths, so `.spec/workspaces/website/orchestrator/foo.md` reaches `decideSpecPath` and today blocks only via the fallthrough. The suite pins that block (`test-write-lane-reachability.ts:72`), and the same path is the canonical invalid destination across the ~30-command Bash block matrix. A bucket/typo/layout-only protected core would flip the whole matrix green-to-broken.
- **The success path surfaces nothing.** On allow, the entrypoint calls `exitAllow()` immediately (`index.ts:248`); a `console.warn` advisory would die unseen. The structured non-blocking mechanism exists with live precedent (`hook-logger.ts:168`, writeHookSpecificOutput; `pretool-web-surface.ts:26`).
- **Parity is one chokepoint.** `decideTarget` delegates to `decideSpecPath` then `decideSkillOutputPath` (`classify-spec-bash-mutation.ts:445,447`); literal Bash writes inherit the inversion with zero classifier changes.
- **Five deliberate ALLOW fixtures pin script-file interpreter forms** mentioning `.spec/` at both classifier and spawned-hook levels (`test-write-lane-reachability.ts:361-367, 398-404`) — a `.spec/` token after a script operand is a data argument the classifier cannot distinguish from a write target.
- **The dead profile entry is real but its planned consumer dissolved.** All three profiles declare `spec-path: BLOCK`, safety category (`validation-profile.ts:30,49,68,86`); `index.ts:80-82` hard-gates without consulting it. Under the final design, advisories are allows — severity wiring could only make protected-core blocks profile-sensitive.
- **Raw material for the predicate exists**: `getSpecSegments`, `suggestPathTypos`, `suggestWorkspaceLayout`, `suggestAgentCorrection` (`validate-spec-path.ts:50,395,416,382`); the hand-maintained `expectedPatterns` arrays sit at the fallthrough (`validate-spec-path.ts:467-490`).

## Judge Synthesis

Both consultants converged after one rebuttal round on the mechanism core: one ordered decision pipeline inside `decideSpecPath`, catalog-derived messaging with mandatory metadata, unconditional protected core, structured advisory transport, `decideTarget` parity, near-miss probes at the decision level with one gate-order pin, no test-only exports, docs last. Codex's reserved-family protection and structured-output transport were adopted by Claude; Claude's gate-order, null-workspace, and script-file-fixture findings were adopted by Codex. Four forks needed judging:

1. **`shouldBlock('spec-path')` wiring** — resolved to **Codex: do not wire**. The planning brief listed the wiring as optional cleanup on the theory that the advisory fallthrough was its natural consumer; under the final design the advisory is an *allow* delivered through structured output, so severity wiring never touches it. The only remaining effect of wiring would be to make protected-core blocks profile-sensitive, which contradicts the inherited constraint that the protected core must not weaken. Claude's three-profile pinning fixture mitigates accidental drift but not the category change from unconditional decision to configuration. The dead profile entry stays as documented residue (Doc/Code Tensions, item 3).
2. **Script-file interpreter closure** — resolved to **Tier 1 only** (both consultants' final positions agree; Codex conceded in rebuttal). Stdin-fed forms — `-` operand, heredoc into an interpreter, pipe-connected interpreter — close unconditionally: the payload is invisible, so opacity is honest. Script-file operand forms stay allowed: the classifier sees only command text and cannot distinguish a write target from a read argument (`python analyze.py .spec/user/data.json` is a read), five fixtures pin the allows deliberately, and flipping them recreates the over-blocking failure mode this issue removes. This narrows the planning wording ("stdin/script … script-file operand") — a deviation the operator ratifies at approval (Rollout Notes).
3. **Result shape** — resolved to **Claude's `advisory?: string` field** on `SpecPathResult`. It carries the identical discriminant as a three-state kind (advisory present ⇔ advisory allow; `allowed: false` ⇔ block) with the smaller type change, leaving every existing `allowed`/`message` consumer in `index.ts` and `decideTarget` untouched.
4. **Advisory rendering granularity** — resolved to **Codex: filter, don't collapse**. Scope- and family-relevance filtering keeps the message short (a root path shows root families plus `user/`; a workspace path shows workspace families plus `user/`), while distinct `displayPattern` lines render with deduplication. Collapsing to one line per family would make manifest/gitkeep/per-page/handoff variants unrepresentable — the exact omission class the planning contract retired. Claude's noise concern is answered by the relevance filter, not by erasure.

## Ordered Execution Structure

Order: **A+B (one commit) → D → E Tier 1 → C → Verification.** A and B are atomic because the advisory only becomes reachable with the inversion and deleting `expectedPatterns` without the derived renderer leaves the block message empty. Docs land last so the interpreter-coverage sentence is written once against final behavior (both consultants; deviates from the planning-internal ordering that placed docs third).

### Workstream A — Catalog metadata and derived messages (`validate-spec-path.ts`)

- [ ] Extend `SpecPatternDef` with mandatory `displayPattern: string`, `scope: 'root' | 'workspace'`, and a closed-union `family` that marks framework-owned families (orchestrator/control-plane, learnings, root control files, browser-automation runtime) distinct from consumer-structured (deliverables, logs, qa, context) and freeform (`user/`); annotate every definition in `buildValidSpecPatterns`.
- [ ] Add pure `renderLaneCatalog(patterns, context)` in the same file: scope/family relevance filtering, distinct `displayPattern` lines deduplicated, the applicable `user/` lane always rendered and recommended for freeform material.
- [ ] Delete both `expectedPatterns` arrays (`validate-spec-path.ts:467-490`); near-miss block text renders from the catalog plus the matched-signal suggestion.
- [ ] No test-only exports; metadata completeness is compile-enforced (`hooks:typecheck`), rendering asserted through public `decideSpecPath` output.

### Workstream B — Inversion, protected core, advisory transport (`validate-spec-path.ts`, `index.ts`)

- [ ] Add `advisory?: string` to `SpecPathResult`; advisory present ⇔ advisory allow.
- [ ] Add named `protectedCoreViolation(normalized, workspace)` between the pattern loop and the fallthrough, evaluating in order: cross-workspace (`.spec/workspaces/<name>/` where `<name> !== workspace`, **including `workspace === null`, which blocks every workspace-runtime path**); framework-owned family near-miss (path enters a family marked framework-owned without an exact pattern match); known bucket name (`deliverables|logs|qa|context`) in the first two `getSpecSegments` segments without a full match; typo-map hit; category-first workspace layout. Each block renders catalog text plus the existing suggester output.
- [ ] Keep the traversal check first and the in-loop unknown-agent block byte-identical in behavior.
- [ ] Fallthrough returns `{ allowed: true, advisory: renderLaneCatalog(...) + similarity suggestions }`; Levenshtein-only agent/category similarity appears only inside advisory text, never as a block.
- [ ] In the entrypoint: after `preWriteValidation` allows, find a `spec-path` result carrying `advisory` and emit `writeHookSpecificOutput('PreToolUse', { additionalContext }, systemMessage)` before `exitAllow()` (`index.ts:248`; mechanism `hook-logger.ts:168`; precedent `pretool-web-surface.ts:26`). Exact structured matches stay silent. Protected-core blocks remain unconditional — no `shouldBlock` consultation.
- [ ] Framework-owned exact patterns (orchestrator state/decisions/resume-state/hook-state/handoffs, checksums, config.md, schema.md, learnings, partner.yaml, git-config) — zero behavior change.

### Workstream D — Regression fixtures (`test-write-lane-reachability.ts`)

- [ ] Allow probes via `decideSpecPath`: incident class `.spec/design/homepage/wireframe.md`; novel arbitrary `.spec/misc/notes.txt`; Levenshtein-near `.spec/designs/anything.md` (allows, suggestion present in advisory); own-runtime freeform `.spec/workspaces/<active>/scratch.md`.
- [ ] Block probes via `decideSpecPath`: `..` traversal; `.spec/workspaces/other-ws/notes.md` with active workspace; `.spec/workspaces/any/notes.md` with `null` workspace; `.spec/workspaces/<active>/orchestrator/foo.md` (reserved-family near-miss — preserves the line-72 contract); `.spec/development/deliverables/x.md` (bucket near-miss); `.spec/deliverable/foo.md` (typo map); category-first workspace layout; unknown agent on a matched structured pattern.
- [ ] Advisory content assertions on `decideSpecPath` results: `user/` present; relevant family lanes present; agent-distance suggestion present for the near-name probe; root vs workspace rendering both exercised.
- [ ] One `preWriteValidation`-level fixture pinning gate order for a bucket path (orchestrator-work answers first with its own message).
- [ ] One spawned Write/Edit hook fixture asserting the advisory arrives as structured `additionalContext` stdout before exit.
- [ ] Bash parity probes via `classifySpecBashMutation`: incident-class literal redirect allows; each protected-core class blocks with `spec-bash-write-blocked`; the existing ~30-command block matrix on `orchestrator/foo.md` stays green via reserved-family blocking.
- [ ] Preservation: all 18 existing tests pass unmodified except expectations this contract deliberately changes (the blanket unmatched-block class); five script-file interpreter ALLOW fixtures, quoted/non-executed mentions, payload-reconstruction heredocs, and canonical log-ownership fixtures stay byte-identical.

### Workstream E — Interpreter seam, Tier 1 only (`classify-spec-bash-mutation.ts`)

- [ ] Extend `containsNestedInterpreter` (or a sibling in the same file) to stdin-fed executable forms: known interpreter with `-` operand, heredoc feeding an interpreter, and pipe-connected interpreter — deriving the separator between `splitShellSegments` substrings so only a directly pipe-connected interpreter inherits the preceding payload (`classify-spec-bash-mutation.ts:1,461`).
- [ ] Blocked forms mentioning `.spec/` return `spec-bash-write-unresolved` steering to Write/Edit.
- [ ] Negative fixtures preserved and extended: quoted/non-executed interpreter mentions, payload-reconstruction heredocs, unrelated interpreters elsewhere in compound commands.
- [ ] Script-file operand forms remain allowed; the five pinned fixtures do not flip. Land only after A+B and D are green.

### Workstream C — Docs, last (`validation.md`, `reference-index.md`)

- [ ] Rewrite `validation.md` § Write-Lane Enforcement as the three-part contract: structured lanes (exact, framework-owned), protected core (what blocks and why), everything else allowed with catalog-derived advisory; state the drift trade-off, the steering-not-containment threat model, creation-commands-unclassified-by-design, and the honest interpreter boundary (execution-flag and stdin-fed forms classified; script-file operands visible only as text and deliberately allowed).
- [ ] Update the four `reference-index.md` Hooks rows (validate-spec-path, classify-spec-bash-mutation, validate-write-lane-reachability, test-write-lane-reachability) against final live symbols; the validate-spec-path row currently claims "pure … allowlist" — diverged twice after this change.

### Verification

- [ ] `bun .claude/hooks/tests/test-write-lane-reachability.ts` green (baseline before implementation: 18 passed, 0 failed).
- [ ] `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify` green.
- [ ] Manual round-trip: Edit to `.spec/<category>/<project>/<doc>.md` succeeds with no ceremony; advisory visible as structured PreToolUse output.
- [ ] Every protected-core class blocks with correction suggestions; no framework-owned exact pattern changed behavior.

## Regression Checklist

- [ ] Existing suite: 18/18 baseline preserved except deliberately flipped unmatched-block expectations; every flip enumerated in the commit message.
- [ ] `orchestrator/foo.md` blocks in both lanes (path fixture line 72 and the full Bash block matrix) via the framework-owned family rule.
- [ ] Null-workspace isolation pinned: all `.spec/workspaces/<name>/…` writes block when no workspace is active.
- [ ] Five script-file interpreter ALLOW fixtures unchanged (`:361-367`, `:398-404`).
- [ ] Unknown-agent in-loop block and traversal-first check behavior-identical.
- [ ] Canonical log-ownership contract fixtures unchanged.
- [ ] Skill-output registry scan stays green.

## Rollout Notes

Two deviations from approved planning wording are ratified by approving this synthesis:

1. **Interpreter seam narrowed to Tier 1.** Planning's Decision and acceptance wording included "script-file operand" closure. Both consultants independently concluded (Codex conceding in rebuttal) that script-file closure flips five deliberate ALLOW fixtures and blocks legitimate read-only invocations — the over-blocking failure mode the operator superseded planning to remove. This brief closes stdin/heredoc/pipe/`-` forms and documents the script-file boundary. If the operator wants Tier 2 anyway, the cost is explicit: flip the five fixtures at `test-write-lane-reachability.ts:361-367/398-404` and accept data-argument false positives.
2. **`shouldBlock('spec-path')` wiring declined.** Planning listed it as optional cleanup; the synthesis declines it because its only remaining effect would be making protected-core blocks profile-sensitive. The dead profile entry stays, documented in Doc/Code Tensions item 3 and in the Workstream C docs pass.

Rollback posture: A+B is one commit and revertible in isolation (fixtures in D reference only public functions); E and C are independent follow-on commits.

## Review Addendum

Pending — populated by the first check pass.

## Done Means

Agents write anything under `.spec/` except traversal, other workspaces' runtime, structured near-misses, and malformed framework-namespace paths; allowed-but-unmatched writes carry a catalog-derived structured advisory the agent actually receives; literal Bash writes get identical answers through `decideTarget`; stdin-fed interpreter execution blocks while script-file reads stay allowed; and the regression suite pins every class of the contract.

## Grounding Anchors

- `.claude/hooks/validation/validate-spec-path.ts` — decision function, `SpecPatternDef`, `buildValidSpecPatterns`, suggesters, `expectedPatterns` fallthrough; behavior truth for Workstreams A/B.
- `.claude/hooks/index.ts` — `preWriteValidation` gate order (orchestrator-work first, hardcoded `'Write'`), hard spec-path gate, silent `exitAllow()` success path; grounds the transport and gate-order decisions.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — `isOrchestratorAllowedPath` prefix acceptance and `decideSkillOutputPath` bucket blocking; grounds the reserved-family requirement and gate-order fixture.
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — `decideTarget` parity chokepoint, `containsNestedInterpreter`, `splitShellSegments` usage; grounds parity and Workstream E.
- `.claude/hooks/infrastructure/hook-logger.ts` — `writeHookSpecificOutput`; the advisory transport mechanism.
- `.claude/hooks/pretool/pretool-web-surface.ts` — live non-blocking PreToolUse structured-output precedent.
- `.claude/hooks/infrastructure/validation-profile.ts` — three `spec-path: BLOCK` declarations, safety category; grounds the declined-wiring decision.
- `.claude/hooks/tests/test-write-lane-reachability.ts` — line-72 reserved-path pin, Bash block matrix, five script-file ALLOW pins, public-only imports; regression home; baseline 18/0 re-run during synthesis.
- `issues/.scripts/lifecycle.ts` — phase derivation and transition.

## Doc/Code Tensions

1. **Confirmed (carried from planning, re-scoped)**: `validation.md` § Write-Lane Enforcement claims nested-interpreter closure ahead of live coverage; live `containsNestedInterpreter` recognizes only execution-flag shapes. Resolution: Workstream E closes stdin-fed forms; Workstream C states the script-file boundary honestly (deliberately open, five fixtures pin it).
2. **Confirmed this pass**: the fallthrough diagnostic renders from hand-maintained `expectedPatterns` arrays (`validate-spec-path.ts:467-490`) that omit accepted lanes. Resolution: Workstream A derivation.
3. **Confirmed this pass, disposition changed**: all three profiles declare `spec-path: BLOCK` (safety) while `index.ts:80-82` hard-gates without `shouldBlock('spec-path')`. Planning framed the wiring as optional cleanup with the advisory as its consumer; the final design routes advisories outside severity entirely, so the entry stays deliberately dead and documented — not wired.
4. **Diverged (carried)**: the `reference-index.md` row for `validate-spec-path.ts` claims a pure allowlist; the validator reads `orchestrator.md` via `getKnownAgents` and becomes default-allow after this change. Workstream C updates the four affected rows.
5. **Planning-text deviation recorded**: planning's seam wording included script-file operands; both consultants' evidence narrows closure to stdin-fed forms. Ratified at the approval gate (Rollout Notes item 1).

## Addendum Log

- 2026-07-16: Scaffold created during portable seed import; content pending planning approval.
- 2026-07-16: Implementation synthesis — merged both consultant positions and rebuttals into this execution brief. Consensus core adopted (single pipeline, catalog metadata, unconditional protected core with reserved-family blocking, structured advisory transport, decideTarget parity, decision-level near-miss probes plus gate-order pin, docs last). Forks resolved: shouldBlock wiring declined (Codex), interpreter seam narrowed to Tier 1 (convergent, ratified at approval), advisory field over three-state result (Claude), filter-not-collapse rendering (Codex). Baseline re-verified at 18 passed, 0 failed.
