# Position

The implementation phase should not execute from the current `implementation/plan.md` scaffold. Codex's position is that synthesis must first rewrite it into an execution-grade contract that inherits the planning decision, corrects the live technical-SEO severity-classification path, and makes the parity gates explicit before any skill file changes begin. The binding execution shape is already in `planning/plan.md`: inventory first, prose polish second, script polish third, verification last.

The controlling rule is behavior preservation. Part III freezes any machine-parsed text, fixture expectation, schema value, gate name, path, halt code, threshold, and exported behavior unless the issue explicitly says to change it; this leaf says to preserve verdicts and report shapes, so implementation must record behavior defects as deferred findings instead of repairing them. `.claude/docs/quality-standards.md`

The runner map should remain four leaf runners plus `framework:verify`. `framework:verify` gives useful broad coverage, but it does not include `test:audit-pbn-network` or `test:proper-noun-consistency`, so the four named family runners cannot be collapsed into the framework command. `package.json`

The highest-risk surface is `audit-core.ts`, but the risk is manageable only if the split is staged around parity. The plan should require a baseline PBN fixture run, then a small three-module extraction sequence with `bun run test:audit-pbn-network` after each step, preserving `runNamedCheck` pass-shaped fallthrough, the `INSUFFICIENT_SITES` skipped output shape, the sentinel threshold behavior, and heuristic engines exactly. `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`, `.claude/skills/test-audit-pbn-network/test/run-fixtures.ts`

# Recommended Direction

Write the implementation synthesis as four ordered workstreams with an explicit "gate zero" before them:

Gate zero: rewrite `implementation/plan.md` from scaffold to contract. Carry over the inherited intent, add `## Grounding Anchors` and `## Doc/Code Tensions`, correct the planning anchor from `.claude/skills/test-audit-technical-seo/subroutines/severity-classification.md` to `.claude/skills/test-audit-technical-seo/libraries/severity-classification.md`, and state that implementation cannot start until the ledger and frozen map exist. `.claude/skills/test-audit-technical-seo/libraries/severity-classification.md`

Workstream A: inventory before edits. Build the verdict-vocabulary ledger, frozen map, cross-leaf coupling map, runner-backed/prose-only classification, and review-code-vs-quality-standards criteria inventory. This is the safety rail for every later grep-diff and parity note. `.claude/docs/reference-index.md`, `.claude/docs/quality-standards.md`

Workstream B: prose polish. Start with lower-risk dispatch and criteria prose, then move through technical SEO and backlink portfolio, then deliverable verdict-table consolidation, and leave fixture-matched anti-AI smell surfaces last. Consolidate `test-audit-deliverable` verdict tables only after proving the three load surfaces still expose the same verdict contract; otherwise keep the local copy frozen and log the reason. `.claude/skills/test-audit-deliverable/SKILL.md`, `.claude/skills/test-audit-deliverable/subroutines/reporting/qa-report.md`, `.claude/skills/test-audit-deliverable/kit/qa-report.md`

Workstream C: script polish. Treat `audit-core.ts` as the default decomposition target, but keep Codex's abort rule: stop the split at the first noisy parity step, keep only proven cleanup, and defer the remainder. Remaining TypeScript should get Part I cleanup without semantic edits, including preserving `CONTENT_DEPTH_FLOORS`, advisory-only content-depth behavior, proper-noun source-key behavior, Ahrefs competitor failure recording, and existing `walkMarkdown` locality. `.claude/skills/test-content-quality/scripts/content-depth-core.ts`, `.claude/skills/test-content-quality/scripts/content-quality-core.ts`, `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`, `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`

Workstream D: verification and handoff. Run the four family runners, then full `bun run framework:verify`, then frozen-token grep-diff against the ledger, then write deferred findings for leaf 18. The implementation is not complete until the parity notes and deferred-findings handoff exist alongside green gates. `package.json`, `.claude/docs/quality-standards.md`

# Risks

- The current implementation brief is a scaffold; if synthesis treats it as sufficient, implementation will lack concrete file order, escalation boundaries, and frozen-token proof obligations.
- The planning brief's grounding anchor for technical-SEO severity classification points at `subroutines/`, while the live file is under `libraries/`; implementation synthesis should correct that path before the implementer follows it. `.claude/skills/test-audit-technical-seo/libraries/severity-classification.md`
- `test-audit-deliverable` has three verdict/report surfaces plus a separate `finalize/check-merge.md` verdict system, so consolidation can accidentally remove instructions from one load path. `.claude/skills/test-audit-deliverable/subroutines/finalize/check-merge.md`
- `audit-core.ts` imports across hooks and workspaces, so file movement must preserve import boundaries and avoid touching leaves 01 or 15. `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`
- Technical-SEO severity prose contains frozen inconsistencies such as `High > 3` ordering and `5+` versus `> 5`; implementation must escalate or defer, not silently choose a meaning. `.claude/skills/test-audit-technical-seo/libraries/severity-classification.md`

# Simpler Alternative

The simpler alternative is to avoid the `audit-core.ts` split and perform prose plus local TypeScript cleanup only. I do not recommend it as the default, because the planning synthesis already approved decomposition as a deliverable; however, it is the correct fallback inside the implementation plan if parity proof becomes noisy. `.claude/docs/quality-standards.md`, `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`

# Checklist

- [ ] Rewrite `implementation/plan.md` into an execution-grade contract before code edits.
- [ ] Correct the technical-SEO severity-classification path in implementation grounding.
- [ ] Build the verdict ledger, frozen map, cross-leaf coupling map, and runner classification.
- [ ] Baseline `bun run test:audit-design-impeccable`, `bun run test:audit-pbn-network`, `bun run test:content-quality`, and `bun run test:proper-noun-consistency`.
- [ ] Polish prose in the planned order, with deliverable table consolidation gated by load-path proof.
- [ ] Split `audit-core.ts` stepwise, rerunning `test:audit-pbn-network` after each extraction.
- [ ] Preserve `runNamedCheck` fallthrough, `INSUFFICIENT_SITES` output shape, sentinels, heuristics, verdict tokens, severities, thresholds, schemas, and HALT strings.
- [ ] Run all four family runners plus `bun run framework:verify`.
- [ ] Run frozen-token grep-diff against the ledger and frozen map.
- [ ] Record deferred findings for leaf 18, including vocabulary inconsistencies, preserved behavior defects, path corrections, and any aborted split remainder.

## Rebuttal Addendum

Claude's implementation position is useful because it turns several planning decisions into concrete execution mechanics, and synthesis should adopt a number of those mechanics. The strongest addition is keeping `audit-core.ts` as the stable entry module while extracting internal modules behind it: the live PBN skill has 21 import references to `audit-core`, so preserving those imports minimizes churn while still satisfying the approved split. `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`, `.claude/skills/test-audit-pbn-network/test/run-fixtures.ts`

I also agree that the implementation contract should name the companion inventory artifact. `implementation/ledger.md` is a reasonable home for the verdict ledger, frozen map, parity notes, baselines, and deferred-findings handoff, provided `implementation/plan.md` remains the judge file and references the ledger as a deliverable rather than becoming subordinate to it. This fits the consult file model because the bulk inventory is an implementation artifact, while the phase decision still lives in `plan.md`. `issues/config.yaml`

The main point I would not adopt as written is Claude's default A -> escalations -> C -> B -> D order. Planning synthesis already settled Workstream B before Workstream C, and the implementation synthesis should not silently invert that durable decision. The better merge is narrower: keep the canonical plan order as A -> B -> C -> D, but add a conditional lane that lets the implementer raise the technical-SEO escalations immediately after A and then work on `audit-core.ts` while waiting for operator answers. That captures Claude's latency benefit without turning an execution optimization into a new phase contract. `.claude/skills/test-audit-technical-seo/libraries/severity-classification.md`

Claude's Stage 0 baseline is worth adopting with one correction: it belongs after the plan is synthesized, not before "gate zero." The current implementation plan is still a scaffold, so no runner baseline should be treated as implementation work until `implementation/plan.md` names the exact gates, artifact locations, and frozen-token proof obligations. After synthesis, adding a pre-edit `framework:verify` baseline is sensible because `framework:verify` spans sibling surfaces and can distinguish pre-existing red from leaf regressions, while the four family runners remain non-collapsible because `framework:verify` omits `test:audit-pbn-network` and `test:proper-noun-consistency`. `package.json`, `.claude/docs/framework-overview.md`

I would also soften Claude's "halt on pre-existing red" language. A red baseline should block edits when it touches this leaf's owned gates or obscures parity proof, but a red from unrelated sibling churn should be recorded and routed as a baseline discriminator rather than automatically stopping this leaf. That preserves the purpose of the baseline without giving unrelated framework-wide failures veto power over a scoped polish pass. `package.json`, `.claude/docs/quality-standards.md`

Synthesis should therefore merge the two positions this way: use Codex's gate-zero insistence and canonical A -> B -> C -> D structure; adopt Claude's `audit-core.ts` facade, three extraction module names, `hooks:typecheck` gate, `implementation/ledger.md` artifact, early escalation option, and pre-edit `framework:verify` baseline; and keep the bounded abort path exactly as the shared fallback for any noisy split step. `.claude/docs/quality-standards.md`, `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`, `package.json`

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live codebase grounding; peer implementation file was not read.
- Codex implementation rebuttal written against Claude's independent implementation position only; Claude's rebuttal addendum was not read.
