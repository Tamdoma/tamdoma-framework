# Planning Brief

Issue: `issues/open/draft-spec-write/`
Seed: `issues/open/draft-spec-write.md`

## User Intent Snapshot

- **Requested change**: Invert the `.spec/` write gate to **default-allow with a protected core**. `.spec/` is a permanently messy consumer surface — different formats and structures will always be present — so agents must be able to write any path under it. Blocking shrinks to the cases that protect real invariants: path traversal, high-confidence near-misses of structured framework shapes, and cross-workspace writes. Steering moves from enforcement to honest advisory text.
- **Outcome sought**: Legitimate consumer files — pre-convention, new, or arbitrarily shaped — are writable through the sanctioned Write/Edit path with no per-file ceremony. Framework state topology stays protected only where skills actually depend on it. Every block or advisory message derives from the live pattern definitions and tells the truth about accepted and recommended lanes.
- **Why this matters now**: A real consumer edit to `.spec/<category>/<project>/<doc>.md` was hard-blocked and completed via a Bash stdin-interpreter seam. Hard-blocking legitimate work does not stop the write; it trains bypasses through unaudited lanes. The operator has confirmed the mess is permanent, which invalidates any finite-legacy-set mechanism.
- **Constraints and exclusions**: The protected core must not weaken. Reads are already ungated (only Write/Edit route through validation) and stay that way. No declaration registry, no allowlist expansion, no consumer-repo cleanup. Enforced topology for consumer space is consciously given up — structure survives by convention and advisory steering.
- **Decision trigger**: Settled. The operator superseded the earlier blocking posture after reviewing the first synthesis; this brief is the reworked decision contract awaiting approval.

## Scope

- The `.spec/` path decision function (`decideSpecPath` in `.claude/hooks/validation/validate-spec-path.ts`): fallthrough inversion (unmatched → allow with advisory), the protected-core predicate, the pattern table (`SpecPatternDef`, `buildValidSpecPatterns`) as the derivation source for all message text, and the existing suggesters (typo map, workspace prefix/layout, agent-name distance).
- The hook pipeline wiring in `.claude/hooks/index.ts` insofar as advisory (non-blocking) output needs surfacing.
- The Bash `.spec/` mutation classifier (`.claude/hooks/validation/classify-spec-bash-mutation.ts`): parity inheritance through `decideTarget`, and the stdin/script interpreter seam closure sequenced last.
- The validation documentation (`.claude/docs/validation.md`, Write-Lane Enforcement section) and the affected Hooks rows in `.claude/docs/reference-index.md`.
- The write-lane reachability check (`.claude/hooks/validation/validate-write-lane-reachability.ts` and `.claude/hooks/tests/test-write-lane-reachability.ts`) as the regression home for the new allow/block contract.

## Non-Goals

- No weakening of the protected core: traversal, structured near-misses, and cross-workspace writes keep blocking.
- No declaration registry (`spec_write_lanes` is retired with the superseded synthesis) and no other per-file or per-category authorization mechanism.
- No expansion of the Bash classifier into a general inventory of file-creation commands (`touch`, `New-Item`, …); separate breadth decision.
- No enforced topology for consumer-owned space: drift is an accepted cost of default-allow; the framework steers by advisory text only.
- No changes to the placeholder/content validators.
- No consumer-repo migration or cleanup of legacy documents.
- No read gating — reads were never gated and stay ungated.

## Deliverables

- `decideSpecPath` inverted: unmatched `.spec/` paths return **allowed** with an advisory message derived from the live pattern catalog (structured lanes relevant to the path's shape, plus the `user/` recommendation for freeform material).
- A named protected-core predicate producing BLOCK for: traversal segments, cross-workspace writes, and high-confidence structured near-misses (known bucket name in the shape without a full match, known typo-map hits, category-first workspace layout, unknown agent on a matched structured pattern) — each with the existing correction suggestions.
- Mandatory display metadata on every `SpecPatternDef` and deletion of the hand-maintained `expectedPatterns` arrays; advisory and block text render from one source of definitions.
- Updated `validation.md` Write-Lane Enforcement contract: structured lanes (exact, framework-owned), protected core (what still blocks and why), everything else allowed with advisory; explicit statement of the drift trade-off and the steering-not-containment threat model.
- Regression fixtures in the reachability suite covering the allow class, every block class, and advisory content derivation.
- The stdin/script interpreter seam in the classifier closed as the final step (kept in scope per the earlier operator lock; urgency reduced by default-allow).

## Inputs Reviewed

- Seed report: `issues/open/draft-spec-write.md` (imported; recorded as `seed_path` in `state.yaml`).
- `planning/claude.md` and `planning/codex.md` — independent positions plus two rebuttal rounds each (historical record; their shared premise superseded).
- Operator direction (2026-07-16, post-synthesis review): `.spec/` is permanently messy; default-allow with protected core confirmed.
- `.claude/hooks/validation/validate-spec-path.ts` — full read during synthesis.
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — full read; key symbols re-confirmed during synthesis.
- `.claude/hooks/index.ts` — Write/Edit-only routing confirmed.
- `.claude/hooks/validation/validate-write-lane-reachability.ts` — contract surface (types, violation codes, evaluator injection).
- `.claude/docs/validation.md` — Write-Lane Enforcement section.
- `.claude/docs/reference-index.md` — Hooks rows for the validator surfaces (partial read).

## Findings

- **Only writes are gated.** The hook pipeline routes exclusively `Write` and `Edit` through validation (`index.ts` returns early for every other tool), so "agents must see everything" is already satisfied; this issue concerns writes only.
- **The observed block is structural, not incidental.** Root-scoped patterns require `deliverables|logs|qa|context` as the bucket segment; `.spec/<category>/<project>/<doc>.md` matches nothing and falls through to the hard BLOCK (`validate-spec-path.ts`, `decideSpecPath` fallthrough).
- **The diagnostic drifted because it is hand-maintained.** The fallthrough message renders from separate `expectedPatterns` arrays that omit `user/`, `config.md`, `schema.md`, `checksums.json`, resume-state, hook-state, handoffs, git-config, partner.yaml, gitkeeps, and manifests (`validate-spec-path.ts`).
- **Correction machinery already exists.** The validator carries a typo map (`deliverable/` → `deliverables/`), a workspace-prefix suggester, a category-first workspace-layout suggester, and a Levenshtein agent-name suggester over `getKnownAgents()` — the raw material for the near-miss predicate and for advisory suggestions (`validate-spec-path.ts`, `suggestCorrection`).
- **A closed category vocabulary exists.** `PREFIX_TO_CATEGORY` maps the nine skill prefixes to category names; `loadKnownAgents` memoizes those values plus `orchestrator`/`learnings`/`user` from `orchestrator.md` (`validate-spec-path.ts`). Relevant to near-miss similarity suggestions; deliberately *not* used to block, since legitimate messy names can sit within edit distance of category names.
- **The stdin-script classifier seam is confirmed.** `containsNestedInterpreter` recognizes interpreters only via execution flags (`INTERPRETER_EXECUTION_FLAGS`); stdin-fed or script-file invocations mentioning `.spec/` pass unclassified, so `validation.md`'s documented closure is ahead of coverage (`classify-spec-bash-mutation.ts`).
- **File creation is unclassified in the Bash gate.** `MUTATION_COMMANDS` is `tee`/`cp`/`mv`; `touch` and peers classify ALLOW (`classify-spec-bash-mutation.ts`). Under default-allow this stops mattering as a bypass vector for consumer paths and is recorded for threat-model honesty only.
- **Parity is inherited at one chokepoint.** The classifier's `decideTarget` delegates every resolved literal mutation destination to `decideSpecPath`, so the inversion automatically applies to literal Bash writes with zero classifier changes (`classify-spec-bash-mutation.ts`).
- **The gap-class regression home exists.** `validate-write-lane-reachability.ts` refuses non-materializable or rejected declared outputs (`DECLARATION_UNMATERIALIZABLE`, `PATH_ALLOWLIST_REJECTED`), uses typed `WriteLaneEvaluator` injection, and its suite runs under `hooks:selftest`/`hooks:verify`/`framework:verify`.

## Judge Synthesis

The consultant debate ran two full rounds and converged on a mechanism — exact-file declarations in `.spec/config.md` plus an existing-regular-file requirement — that was internally sound and is preserved in the consultant files and addendum history. Both positions, however, shared one premise: that unrecognized `.spec/` files are a *finite legacy set* to be individually authorized (the then-locked Fork 2). After reviewing that synthesis, the operator supplied ground truth that invalidates the premise: the mess is permanent; new unrecognized shapes will always appear. Under that fact, any per-file or per-shape authorization mechanism — declarations and residency predicates alike — regenerates this issue on every new file and keeps the bypass-training pressure the incident demonstrated. Both consultants' Fork 1 mechanisms are therefore retired *with* their premise, not on their merits.

What survives from the debate, because it is premise-independent:

- **The single-chokepoint rule** (both consultants): the decision changes inside `decideSpecPath`, so Write/Edit and literal Bash writes inherit identical answers through `decideTarget`.
- **Catalog-derived messaging** (Codex's design, adopted by Claude): mandatory display metadata on every pattern definition, hand-maintained message arrays deleted, so no lane can exist without being representable in advisory/block text.
- **Fixture discipline** (Codex): every allow and block class proven with paired positive/negative fixtures through injected evaluators.
- **Docs honesty** (both): the documented contract must match live coverage, including the classifier's text-visibility boundary and the steering-not-containment threat model.
- **The advisory-tier wiring observation** (Claude): `index.ts` hard-gates without consulting `shouldBlock('spec-path')`, so the profile declaration is dead configuration — directly relevant now that the fallthrough becomes advisory.

Lens pass on the new shape: the protected core preserves the checks with real failure consequences — traversal (safety), cross-workspace writes (isolation), structured near-misses (a mis-addressed deliverable is silently lost to every skill that looks it up) (QA/Systems/Security). Default-allow eliminates the incentive to route work through unaudited shell seams, which the incident proved is the actual failure mode of over-blocking (Intent). The accepted trade is drift: consumer space keeps no enforced topology, and advisory text is the only steering force — the operator chose this consciously (Scale/Intent). Near-miss blocking is bounded to high-confidence signals (bucket names, typo map, layout shape, unknown agent on a structured match); Levenshtein-only similarity is demoted to a suggestion inside the allow message because legitimate messy names can sit within edit distance of category names — blocking on similarity would recreate the over-blocking this rework removes (QA/DRY).

## Decision

- **Fallthrough inversion (the core change).** In `decideSpecPath`, an unmatched `.spec/` path that trips no protected-core rule returns **allowed**, with an advisory message rendered from the pattern catalog: the structured lanes relevant to the path's shape, the `user/` lane as the recommended freeform home, and any similarity suggestions (agent-name distance, near-category hints) as advice, not enforcement.
- **Protected core (still BLOCK, each with the existing correction suggestions):**
  1. **Traversal**: any `..` segment (existing first check, unchanged).
  2. **Cross-workspace writes**: a path under `.spec/workspaces/<name>/...` where `<name>` is not the active workspace.
  3. **Structured near-misses** (high-confidence structured intent that fails its exact pattern): a known bucket name (`deliverables`, `logs`, `qa`, `context`) in the first two spec-relative segments without a full pattern match; known typo-map hits (`deliverable/`, `deliverabes/`); category-first workspace layout (`suggestWorkspaceLayout` shape); and the existing in-loop block for an unknown agent extracted from a matched structured pattern.
  - Levenshtein-only first-segment similarity does **not** block — it renders as a suggestion inside the advisory allow message.
- **Message derivation.** Extend `SpecPatternDef` with mandatory `displayPattern`, `scope`, and `family` metadata; render both advisory and near-miss text from the `buildValidSpecPatterns` result; delete the hardcoded `expectedPatterns` arrays. The `user/` lane always appears in advisory text.
- **Advisory surfacing.** The fallthrough result carries `allowed: true` plus the advisory message; how the hook pipeline surfaces non-blocking notices is an implementation-planning detail. Optional cleanup in scope: route the decision through the existing `shouldBlock('spec-path')` profile wiring so the dead configuration becomes live (Doc/Code Tension 4).
- **Bash parity.** Inherited through `decideTarget` with zero classifier changes for this lane; fixtures prove an unmatched messy path allows and each protected-core class blocks identically in both lanes.
- **Interpreter seam (Fork 4 lock kept; urgency reduced).** The stdin/script executable interpreter forms close last, as previously locked: a known interpreter fed by heredoc/pipe/`-`/script-file operand in a segment mentioning `.spec/` blocks as `spec-bash-write-unresolved`, with negative fixtures preserving quoted/non-executed mentions and payload-reconstruction heredocs. Under default-allow this protects only the shrunken core; descoping it entirely is a cheap follow-up call that belongs to the operator, not this brief.
- **Ordering**: catalog metadata + derived messages → fallthrough inversion + protected-core predicate → docs contract → regression fixtures → seam closure → full verification.

## Detailed Checklist

### Workstream A — Catalog metadata and derived messages

- [ ] Extend `SpecPatternDef` in `validate-spec-path.ts` with mandatory `displayPattern`, `scope`, and `family` metadata; add metadata to every existing definition (root, workspace, runtime, browser-automation, `user/`).
- [ ] Render advisory (allow) and near-miss (block) message text from the `buildValidSpecPatterns` result; delete the hardcoded `expectedPatterns` arrays.
- [ ] Advisory text: relevant structured lanes by path shape, always the applicable `user/` lane, similarity suggestions as advice.
- [ ] Near-miss text: the matched near-miss signal, the corrected structured shape, and the existing typo/agent/workspace suggestions.
- [ ] Verify message rendering in root and workspace modes.

### Workstream B — Fallthrough inversion and protected core

- [ ] Implement the protected-core predicate as a named single-purpose function: traversal (keep first), cross-workspace inequality, bucket-name-in-first-two-segments without full match, typo-map hits, category-first workspace layout.
- [ ] Keep the existing in-loop unknown-agent block for matched structured patterns.
- [ ] Invert the fallthrough: no pattern match and no protected-core hit → `allowed: true` with the advisory message.
- [ ] Demote Levenshtein-only similarity from any blocking path to advisory suggestion content.
- [ ] Confirm framework-owned exact patterns (orchestrator, checksums, config, schema, learnings, partner.yaml) behave exactly as today.
- [ ] Optional cleanup: consult `shouldBlock('spec-path')` in the pipeline so profile wiring is live rather than dead configuration.

### Workstream C — Docs contract

- [ ] Rewrite `validation.md` Write-Lane Enforcement around the new three-part contract: structured lanes (exact, framework-owned, unchanged), protected core (what blocks and why), everything else allowed with advisory steering toward structured lanes and `user/`.
- [ ] State the accepted drift trade-off and the threat model plainly: steering with honest messages, not containment; creation commands remain unclassified by design.
- [ ] Reconcile the nested-interpreter overclaim: final state has code and prose aligned; if not atomic, the doc states actual coverage until the code catches up.
- [ ] Update the affected Hooks rows in `reference-index.md` (validator is default-allow with protected core, not a pure allowlist; classifier coverage; reachability scope) and spot-check rows against final live symbols.

### Workstream D — Regression fixtures

- [ ] Allow-class probes: the incident shape `.spec/<category>/<project>/<doc>.md`; a novel arbitrary shape (e.g. `.spec/misc/notes.txt`); a Levenshtein-near name (e.g. `.spec/designs/...`) — all allowed, advisory content asserted (includes `user/`, derived lane list).
- [ ] Block-class probes: traversal; `.spec/workspaces/<other>/...` with an active workspace; `deliverables` bucket near-miss without full match; `deliverable/` typo; category-first workspace layout; unknown agent on a matched structured pattern.
- [ ] Parity probes: same allow/block answers through `classifySpecBashMutation`'s literal-destination path.
- [ ] Derivation-completeness assertion: every catalog entry renders in the appropriate message context; `user/` always present in advisory text.
- [ ] Keep the existing skill-output registry scan green; all fixtures land in `test-write-lane-reachability.ts`, no parallel suite.

### Workstream E — Interpreter seam closure (last)

- [ ] Add stdin-fed, heredoc-fed, piped, and script-file interpreter fixtures that currently expose the seam.
- [ ] Extend `containsNestedInterpreter` to those executable forms; blocked segments mentioning `.spec/` return `spec-bash-write-unresolved` steering to Write/Edit.
- [ ] Preserve quoted/non-executed interpreter mentions and payload-reconstruction heredocs with explicit negative fixtures; preserve schema-bound copy/move and unresolved-destination blocks.
- [ ] Land only after Workstreams A–D are green.

### Verification

- [ ] `bun .claude/hooks/tests/test-write-lane-reachability.ts` green.
- [ ] `bun run hooks:verify` green.
- [ ] `bun run framework:verify` green.
- [ ] Confirm the original incident path round-trips through Edit with no declaration, no ceremony.
- [ ] Confirm every protected-core class still blocks with correction suggestions.
- [ ] Confirm no framework-owned exact pattern changed behavior.

## Acceptance Criteria

- [ ] Any consumer path under `.spec/` that trips no protected-core rule is writable through Write/Edit with no per-file authorization; the incident path class round-trips.
- [ ] The allow response carries an advisory message derived from the live pattern definitions, always including the `user/` lane and the structured lanes relevant to the path's shape; no hand-maintained message list remains.
- [ ] Traversal, cross-workspace writes, bucket near-misses, typo-map hits, category-first workspace layout, and unknown agents on structured matches still block, each with correction suggestions; Levenshtein-only similarity does not block.
- [ ] Literal Bash mutations receive identical decisions through the shared chokepoint; the stdin/script interpreter seam is closed as the final step with positive and negative fixtures.
- [ ] `validation.md` states the default-allow contract, the protected core, the drift trade-off, and the classifier's honest coverage boundary; `reference-index.md` rows match final live symbols.
- [ ] Regression fixtures cover every allow and block class plus advisory derivation; a catalog entry that cannot render, or a block class that stops blocking, fails verification.

## Done Means

Agents write anything under `.spec/` except the protected core — traversal, structured near-misses, and other workspaces' runtime — every message (advisory or block) derives from the live pattern definitions and tells the truth, Bash writes get identical answers at the shared chokepoint, and a regression suite pins the whole contract.

## Grounding Anchors

- `.claude/hooks/validation/validate-spec-path.ts` — live decision function, pattern table, suggesters, `PREFIX_TO_CATEGORY`, memoized agent loader, fallthrough diagnostic; behavior truth for the inversion design.
- `.claude/hooks/index.ts` — Write/Edit-only validation routing and the `validateSpecPath` hard gate; grounds the reads-ungated finding and the advisory-surfacing work.
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — live Bash mutation classifier; parity via `decideTarget`, unclassified creation commands, interpreter seam.
- `.claude/hooks/validation/validate-write-lane-reachability.ts` — reachability check and `WriteLaneEvaluator` injection; regression home.
- `.claude/hooks/infrastructure/validation-profile.ts` — `spec-path` severity declarations; grounds the dead-configuration tension and the optional `shouldBlock` cleanup.
- `.claude/docs/validation.md` — Write-Lane Enforcement section; documented-contract truth.
- `.claude/docs/reference-index.md` — lookup map; Hooks rows for the validator surfaces (partial read).
- `issues/.scripts/lifecycle.ts` — lifecycle phase derivation and transitions.

## Doc/Code Tensions

1. **Confirmed**: `validation.md` (Write-Lane Enforcement) states nested interpreters that mention `.spec/` block as `spec-bash-write-unresolved`; live `containsNestedInterpreter` recognizes only execution-flag shapes, so stdin-script/script-file interpreter invocations pass — the documented closure is ahead of actual coverage.
2. **Confirmed**: `decideSpecPath` accepts the `user/.+` lane, but the current BLOCK diagnostic's hand-maintained list omits it and several other accepted lanes. Resolved by this brief: all message text derives from the pattern definitions.
3. **Confirmed historical**: `orchestrator/resume-state.md` has a dedicated pattern — the seed's claim that the earlier gap was fixed one-path-at-a-time holds. The default-allow decision retires the per-instance patching pattern for consumer paths entirely.
4. **Confirmed**: `validation-profile.ts` declares a `spec-path` severity in all three profiles, but `index.ts` hard-gates `validateSpecPath` without consulting `shouldBlock('spec-path')` — dead configuration. Now directly relevant: the advisory fallthrough is the natural consumer of that wiring (optional cleanup in Workstream B).
5. **Observed during planning, re-confirmed during synthesis**: the reference index describes `validate-spec-path.ts` as a pure allowlist; live `decideSpecPath` reads `orchestrator.md` via `getKnownAgents`, and after this issue the validator is a default-allow gate with a protected core. Workstream C updates the row.

## Addendum Log

- 2026-07-16: Imported from portable seed `issues/open/draft-spec-write.md`; all three seed-asserted doc/code tensions re-confirmed against live validator sources.
- 2026-07-16: Planning grill round 1 — operator locked Fork 2 (existing-residents-only guarantee), Fork 3 (derived, relevance-filtered diagnostic), Fork 4 (seam closure in scope, sequenced last); Fork 1 left to consultant weighing.
- 2026-07-16: Planning synthesis — both consultants' round-2 rebuttals converged on exact declaration plus existing-regular-file residency; Fork 1 resolved to that mechanism (superseded, see next entry).
- 2026-07-16: Operator superseded the blocking posture after synthesis review: `.spec/` is a permanently messy consumer surface and agents must write all of it. Planning synthesis reworked around default-allow with a protected core (traversal, structured near-misses, cross-workspace writes); the declaration mechanism, the residency predicate, and the Fork 2 existing-residents lock are retired; Fork 3's derived-messaging lock carries forward as advisory/block text derivation; Fork 4's seam-closure lock carries forward at reduced urgency.
