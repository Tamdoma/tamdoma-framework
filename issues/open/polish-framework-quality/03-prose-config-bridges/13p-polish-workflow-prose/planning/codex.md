# Position

Codex's independent planning position is that this leaf should proceed as a behavior-preserving prose polish, but only after the implementer builds a frozen-token map from the exact tests, scripts, and runbooks that treat workflow prose as contract. The scoped edit set is `.claude/workflow/**/*.md`, and a live markdown-file discovery currently returns 43 files, so the implementation baseline should be the live glob rather than the older materialized count in the brief. `.claude/workflow/`

The workflow prose is runtime-adjacent, not decorative. `orchestrator.md` defines the dispatch model, `invoke-contract.md` defines the canonical skill invocation procedure, `handoff-schema.md` defines handoff fields, `parallel.md` defines the parallel execution lane, `verification.md` defines post-spawn verification, and `skill-shape-contract.md` defines the durable skill/subroutine dispatch contract. `.claude/workflow/orchestrator.md`; `.claude/workflow/orchestrator/invoke-contract.md`; `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/workflow/orchestrator/parallel.md`; `.claude/workflow/orchestrator/verification.md`; `.claude/workflow/skill-shape-contract.md`

The plan's main shape is right: apply Quality Standards Part II to make runbooks more procedural, more direct, and less duplicative, while applying Part III so matched strings, halt codes, schema keys, anchors, template blocks, and verification contracts stay byte-stable. `.claude/docs/quality-standards.md`

# Recommended Direction

Use a freeze-map-first plan, then polish by document shape.

First, enumerate frozen strings and contract surfaces before editing. The freeze map must include the forbidden phrase scan over every workflow markdown file, the canonical spawn-lane and `Agent`/`Task` normalization wording, `SPAWN_LANE_UNAVAILABLE`, `PARALLEL_EXECUTION_MANDATE_VIOLATION`, `handoff-v1`, `subroutines`, `options.parallel_override`, `Phase Contracts` terms, and the citation anchors in `skill-shape-contract.md`. `.claude/hooks/tests/test-workflow-forbidden-phrases.ts`; `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`; `.claude/workflow/scripts/contracts-verify.ts`; `.claude/workflow/skill-shape-contract.md`

Second, classify each workflow file by shape before rewriting it. Dispatcher and lookup files should stay reference-like; runbooks such as `invoke-contract.md`, `parallel.md`, and `verification.md` should become tighter how-to procedures with conditions before actions; templates and transcript fixtures should be frozen unless a targeted parity reason exists. `.claude/docs/quality-standards.md`; `.claude/workflow/orchestrator.md`; `.claude/workflow/orchestrator/invoke-contract.md`; `.claude/workflow/orchestrator/parallel.md`; `.claude/workflow/orchestrator/verification.md`

Third, deduplicate only where the duplicate is in-leaf, non-tested, and safer as a reference than a restatement. The canonical spawn-lane wording appears in multiple workflow runbooks because those files are read independently before risky actions; keep local repetition where it prevents inline execution, native `Skill` fallback, or parallel-mandate drift. `.claude/workflow/orchestrator.md`; `.claude/workflow/orchestrator/invoke-contract.md`; `.claude/workflow/orchestrator/halt.md`; `.claude/workflow/orchestrator/parallel.md`

Fourth, require a parity note per changed file. Each note should name the preserved contract tokens, state why the prose move cannot change orchestration behavior, and name the verification command that protects that file class. `.claude/docs/quality-standards.md`; `package.json`

# Risks

The highest risk is accidental semantic drift disguised as cleaner wording. A polished sentence that weakens "inline execution is never a fallback" or the `Agent`/`Task` equivalence would alter the spawn contract even if no TypeScript changed. `.claude/workflow/orchestrator.md`; `.claude/workflow/orchestrator/invoke-contract.md`

The second risk is over-deduplication. Part II discourages duplicated sources of truth, but Part III freezes machine-parsed and safety-critical text; this leaf should accept some repeated wording when the local runbook is the reader's immediate safety surface. `.claude/docs/quality-standards.md`

The third risk is missing fixtures. The live markdown inventory includes transcript fixtures under `.claude/workflow/fixtures/`; the implementation should either freeze them as fixtures or justify each touched fixture with parity evidence. `.claude/workflow/fixtures/tamdoma-merge-issue/`

# Simpler Alternative

The simpler safe alternative is to polish only the high-traffic runbooks named in the trigger map: `orchestrator.md`, `invoke-contract.md`, `handoff-schema.md`, `parallel.md`, `verification.md`, `halt.md`, `state-and-modes.md`, and `skill-shape-contract.md`. This would reduce blast radius, but it would not satisfy the leaf's stated goal of bringing all workflow prose under the Part II pass. `.claude/workflow/orchestrator.md`; `.claude/docs/quality-standards.md`

# Checklist

- [ ] Build a frozen-token map from `test-workflow-forbidden-phrases.ts`, `test-normalize-agent-canonicalization.ts`, `contracts-verify.ts`, package scripts, and the core workflow runbooks.
- [ ] Capture the live `.claude/workflow/**/*.md` inventory and treat the 43-file result as the implementation baseline unless the file set changes before execution.
- [ ] Classify files as reference, how-to runbook, template, guide, or fixture before editing.
- [ ] Rewrite only free prose; preserve halt codes, schema keys, selected-target field names, anchor ids, command names, template examples, and contract tables unless the implementation plan explicitly authorizes a parity-proven edit.
- [ ] For each changed file, add or record a parity note that names the unchanged runtime contract.
- [ ] Run targeted gates after the first risky file and again at the end: `bun .claude/hooks/tests/test-workflow-forbidden-phrases.ts`, `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts`, `bun run contracts:verify`, and the smallest practical `framework:verify` slice available during implementation.
- [ ] Record deferred findings instead of fixing adjacent code, hook behavior, schema design, or cross-leaf docs duplication.

## Rebuttal Addendum

Claude's position is directionally right and usefully sharper than the current brief on three points: it treats workflow prose as contract-adjacent, it sequences low-density files before high-risk dispatcher and schema runbooks, and it names concrete escalation candidates that should not be silently polished. The batching threshold conflict, checkpoint mandatory/optional tension, partitioning-guide discoverability question, and orphaned severity table all belong in the implementation plan as escalations or deferred findings before any prose edit tries to "fix" them. `.claude/workflow/orchestrator/batching.md`; `.claude/workflow/orchestrator/interaction-checkpoints.md`; `.claude/workflow/guides/skill-partitioning-migration.md`

I would narrow Claude's recommendation in three places.

First, the live leaf baseline is still the repo glob, not Claude's measured subset. `rg --files .claude/workflow --glob "*.md"` returns 43 markdown files, including transcript fixtures under `.claude/workflow/fixtures/`; those fixtures are inside the leaf's stated glob and should be frozen unless the implementation plan explicitly authorizes fixture prose edits with parity evidence. `.claude/workflow/fixtures/tamdoma-merge-issue/`

Second, "normalize all spawn-lane copies byte-for-byte" is too strong as a default. The canonical spawn-lane sentence appears across independently read runbooks, and Part III freezes machine-parsed text while Part II allows strategic repetition for fragile operations. The safer synthesis is: classify each occurrence, preserve local safety repetition, normalize only proven drift where the surrounding runbook context does not add a deliberate local constraint, and record every unnormalized variant as either intentional local context or deferred cross-leaf cleanup. `.claude/docs/quality-standards.md`; `.claude/workflow/orchestrator.md`; `.claude/workflow/orchestrator/invoke-contract.md`; `.claude/workflow/orchestrator/mini-blueprint-plan.md`

Third, every reference-instead-of-restatement candidate needs a standalone-load proof. Claude's four dedup clusters are plausible, but replacing a local rule with a pointer changes what an agent sees when only that runbook is loaded. The implementation contract should require either guaranteed same-pass loading, a one-hop related-runbook link that the orchestrator already follows, or retention of the local wording with a parity note. `.claude/workflow/orchestrator.md`; `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/workflow/orchestrator/input-resolution.md`; `.claude/workflow/orchestrator/parallel.md`

With those limits, I would adopt most of Claude's additions into synthesis: density-ordered execution, an expanded frozen-token map that includes hook validators and user-prompt controls, `handoff-schema.md` structural navigation without touching JSON examples, and explicit escalation handling for live contradictions. The final plan should not authorize trigger-map additions, threshold corrections, checkpoint semantic changes, or fixture rewrites as ordinary polish work. `.claude/hooks/tests/test-workflow-forbidden-phrases.ts`; `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`; `.claude/workflow/scripts/contracts-verify.ts`; `package.json`

### Second-Layer Response

Claude's rebuttal improves the planning shape in two places and needs correction in two others.

First, I accept the expanded freeze-map source set, but the final plan should describe it as a live-code discovery procedure rather than copying Claude's path list verbatim. The operator-control hook exists at `.claude/hooks/userprompt/userprompt-controls.ts`, not `.claude/hooks/pretool/userprompt-controls.ts`, and it does contain the exact `PROCEED`, `A`/`APPROVE`, `CHECKPOINT OVERRIDE: SKIP`, `SPAWN OVERRIDE: NO PROCEED`, and `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` regexes Claude is protecting. The synthesis should require a current `rg` pass over hook validators, userprompt controls, enforcement rules, and workflow tests before editing, then freeze every matched token from the live files. `.claude/hooks/userprompt/userprompt-controls.ts`; `.claude/hooks/infrastructure/gates.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/validation/validate-parallel-execution.ts`

Second, Claude is right that the file inventory should be procedural, not numeric. Plain `rg --files .claude/workflow --glob "*.md"` returns 43 because it omits hidden `.spec-template` markdown, while `rg --files --hidden .claude/workflow --glob "*.md"` returns 46. The implementation plan should enumerate workflow markdown with hidden files included, subtract `fixtures/**` because the phase brief excludes fixtures, classify `.spec-template/**` template scaffolds explicitly, and record the final inventory in parity notes instead of hard-coding 43 or 46. `.claude/workflow/.spec-template/config.md`; `.claude/workflow/.spec-template/orchestrator/state.md`; `.claude/workflow/.spec-template/learnings/corrections.md`; `.claude/workflow/fixtures/tamdoma-merge-issue/`

Third, I withdraw the earlier "justify each touched fixture" lane. Claude's reading of the brief is stricter and better: transcript fixtures are out of scope for this leaf and should not be edited under ordinary prose polish. If a later implementation discovers fixture drift, that is an escalation or a separate issue, not a parity-evidence exception inside this leaf. `planning/plan.md`; `.claude/workflow/fixtures/tamdoma-merge-issue/`

Fourth, I still would not turn "normalize divergent spawn-lane copies" into an automatic rewrite rule. The live mini-blueprint lines already carry the same spawn-lane precondition text used by `invoke-contract.md`; one occurrence then appends a local action sentence for spawning one worker per handoff. That local sentence is runbook context, not proven drift. The synthesis should require diff-review of every occurrence, normalize only the shared sentence core when it truly diverges, and preserve local trailing instructions unless they contradict the canonical spawn contract. `.claude/workflow/orchestrator/mini-blueprint-plan.md`; `.claude/workflow/orchestrator/invoke-contract.md`

Fifth, Claude's escalation-lane criticism should be adopted. The implementation plan needs a named "escalate with evidence" bucket, separate from cross-leaf deferred findings, for in-scope behavioral contradictions that prose polish is forbidden to resolve. The current plan already names the batching threshold and checkpoint mandatory/optional tensions; synthesis should make that bucket explicit and keep threshold corrections, checkpoint semantic changes, trigger-map additions, and fixture edits outside ordinary polish. `.claude/workflow/orchestrator/batching.md`; `.claude/workflow/orchestrator/interaction-checkpoints.md`

## Addendum Log

- Codex independent planning position written from `planning/plan.md` and live codebase grounding only; peer consultant file not read.
- Codex rebuttal written against Claude's independent planning position; Claude's rebuttal addendum not read.
- Codex second-layer response written against Claude's rebuttal addendum at the operator's explicit request.
