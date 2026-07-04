# Position

The implementation plan should be synthesized before execution; the current `implementation/plan.md` is still a scaffold, while the lifecycle state is already `I-draft` and the planning decision is complete. The execution contract should therefore be built directly from the synthesized planning brief, not from the placeholder implementation brief.

The safe implementation shape is a freeze-map-first prose polish. The executor should not start rewriting `.claude/workflow/**/*.md` until it has produced a live token map from the hook, validator, test, and contract-verifier surfaces that match workflow prose. Operator control tokens are literal regex surfaces in `.claude/hooks/userprompt/userprompt-controls.ts`; gate names are live constants in `.claude/hooks/infrastructure/gates.ts`; `handoff-v1`, `subroutines`, and ownership/invariant checks are enforced by `.claude/hooks/validation/validate-handoff-schema.ts`; and `PARALLEL_EXECUTION_MANDATE_VIOLATION` plus `options.parallel_override` are enforced by `.claude/hooks/validation/validate-parallel-execution.ts`.

The edit inventory should be procedural, not count-authored. A current full inventory is produced by `git ls-files .claude/workflow | findstr /R "\.md$"` or `rg --files --hidden .claude/workflow --glob "*.md"`; the live repository currently partitions to 46 tracked markdown files, 9 excluded transcript fixtures, 3 `.spec-template` scaffolds, and 34 prose-editable workflow files. The glob form `git ls-files '.claude/workflow/**/*.md'` is not the safest implementation command in this shell because it misses root-level workflow markdown.

Implementation should treat `.claude/workflow/fixtures/tamdoma-merge-issue/**` as out of scope and `.claude/workflow/.spec-template/**` as frozen scaffolding unless the implementation synthesis names a specific machine-safe cosmetic lane. This follows the planning decision and avoids turning prose polish into fixture or template behavior changes.

# Recommended Direction

Rewrite `implementation/plan.md` into an execution-grade plan before any code/prose edits. The synthesis should make the first workstream a generated freeze map, the second workstream a file classification and polish pass, and the third workstream verification plus escalation capture.

For the actual implementation, use this order:

1. Baseline inventory and verification.
2. Generate the freeze map from live code and tests.
3. Classify the 34 editable files by shape: root overview, how-to runbook, reference contract, template, guide, or protocol.
4. Edit the least behavior-sensitive files first, leaving `orchestrator.md`, `skill-shape-contract.md`, and heavy contract runbooks for late passes.
5. Normalize only provably drifted shared prose cores, especially around the canonical spawn lane, while preserving local trailing instructions in files such as `.claude/workflow/orchestrator/mini-blueprint-plan.md`.
6. Record an escalation batch instead of silently resolving contradictions in batching thresholds, checkpoint mandatory/optional wording, trigger-map reachability, or orphaned severity-table semantics.
7. Run the required gates and inspect diffs for frozen-token drift.

The implementation should use the planning decision's "parity note per changed file" requirement as the executor's review ledger. Each parity note should name the changed file, the contract tokens preserved, why behavior is unchanged, and which gate protects that file class.

# Risks

The largest risk is accidental contract drift hidden inside readability edits. The canonical spawn-lane sentence appears in many workflow files and is coupled to `.claude/hooks/infrastructure/enforcement/normalize.ts`, `.claude/hooks/infrastructure/enforcement/engine.ts`, and regression tests such as `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`; changing the shared sentence without checking those surfaces can make the prose lie about the runtime lane.

The second risk is using a stale or incomplete inventory command. The implementation should prefer the hidden-inclusive command and then explicitly subtract fixtures and `.spec-template` files, because root-level workflow markdown and hidden template scaffolds both matter to the partition.

The third risk is solving contradictions under the label of polish. The batching document contains a live >70K versus >30K threshold tension, and interaction checkpoints contain mandatory-vs-optional checkpoint language; those are behavior questions, not prose polish, unless the implementation synthesis explicitly routes them through an escalation bucket.

The fourth risk is over-deduplication. Some repeated text is a safety rail because the orchestrator may load one runbook without loading its sibling. Deduplication should happen only when the standalone-load gate passes or when the implementation can prove the canonical source is loaded in the same decision path.

# Simpler Alternative

If implementation synthesis needs to reduce blast radius, keep the first executable slice to a freeze-map artifact plus a small cosmetic pass over low-risk guides and protocols. Do not touch `orchestrator.md`, `skill-shape-contract.md`, `handoff-schema.md`, `parallel.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `batching.md`, or `interaction-checkpoints.md` in that smaller slice.

This alternative is safer but incomplete: it would prove the method and lower risk, while leaving the densest contract prose for a follow-up implementation pass inside the same leaf.

# Checklist

- [ ] Rewrite `implementation/plan.md` out of scaffold form before execution, carrying forward the synthesized planning decision.
- [ ] Record implementation `## Grounding Anchors` and `## Doc/Code Tensions`, including the command-level inventory caution around the `git ls-files` glob.
- [ ] Run hidden-inclusive workflow inventory and record the 46 / 9 / 3 / 34 partition from the live repository.
- [ ] Build a frozen-token map from `.claude/hooks/userprompt/userprompt-controls.ts`, `.claude/hooks/infrastructure/gates.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/validation/validate-parallel-execution.ts`, `.claude/hooks/infrastructure/enforcement/engine.ts`, `.claude/hooks/infrastructure/enforcement/normalize.ts`, `.claude/hooks/tests/test-workflow-forbidden-phrases.ts`, `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`, `.claude/hooks/tests/test-parallel-execution-mandate.ts`, `.claude/workflow/scripts/contracts-verify.ts`, and `package.json`.
- [ ] Exclude `.claude/workflow/fixtures/tamdoma-merge-issue/**` from edits.
- [ ] Freeze `.claude/workflow/.spec-template/**` unless synthesis names a safe cosmetic-only lane.
- [ ] Classify each editable workflow file before editing and choose rewrite depth from that class.
- [ ] Preserve `handoff-v1`, `subroutines`, `workflow_state`, operator control tokens, gate names, halt codes, rule IDs, priority references, schema keys, frontmatter fields, and tested forbidden phrases byte-for-byte.
- [ ] Diff-review every canonical spawn-lane occurrence; normalize only drifted shared cores and keep local trailing clauses when they are deliberate.
- [ ] Apply the standalone-load dedup gate before replacing repeated safety text with references.
- [ ] Keep a parity note per changed file.
- [ ] File the escalation batch for behavioral contradictions rather than silently polishing them.
- [ ] Run `bun run contracts:verify`, targeted hook tests for the touched contract surfaces, and `bun run framework:verify` before marking the implementation ready.
- [ ] Confirm no fixture or `.spec-template` path changed in `git --no-pager diff --name-only`.

## Rebuttal Addendum

Claude's implementation position is directionally right: the execution plan should become a concrete staged plan before workflow prose edits start, and the stage order should be baseline, freeze map, batched polish, escalation capture, and closure verification. The live scripts support the gate split Claude describes: `contracts:verify` is a single workflow verifier, `hooks:selftest` is a long hook regression chain, and `framework:verify` wraps hooks plus broader framework and docs checks. `package.json`

I would adopt Claude's concrete `freeze-map.md` and `parity-notes.md` proposal only through the synthesis plan, not as an independent side contract. The planning brief requires a frozen-token map artifact and a parity note per changed file; a single `implementation/parity-notes.md` can satisfy that only if it has one explicit section per changed workflow file and does not replace the per-file reasoning requirement. `issues/open/polish-framework-quality/03-prose-config-bridges/13p-polish-workflow-prose/planning/plan.md`

I also agree with Claude's baseline-first rule, but I would soften the "one commit per batch" requirement unless the synthesized implementation plan or the implement-issue workflow explicitly asks for batch commits. The important invariant is bisectable evidence: each batch should have a bounded diff, cheap gates, and recorded parity before the next batch. Whether that evidence is represented as commits, checkpoints, or a clean working-tree diff is execution mechanics, not the behavior-preservation contract.

Claude's inventory command is acceptable in this shell when it includes both root and recursive pathspecs: `git ls-files '.claude/workflow/*.md' '.claude/workflow/**/*.md'` returns the same 46 / 9 / 3 / 34 partition as the safer `git ls-files .claude/workflow | findstr /R "\.md$"` style. The synthesis should still name the procedural invariant rather than one brittle command: include root-level workflow markdown, include hidden `.spec-template` paths, exclude fixtures, and classify `.spec-template` as frozen. `.claude/workflow/`

The strongest addition from Claude is the reminder that full matched strings matter, not just isolated tokens. `test-workflow-forbidden-phrases.ts` can fail on surrounding prose, and `normalize.ts` plus the Agent-to-Task regression tests protect the canonical spawn-lane wording as a coordinated runtime/prose/test contract. `.claude/hooks/tests/test-workflow-forbidden-phrases.ts`; `.claude/hooks/infrastructure/enforcement/normalize.ts`; `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`

My remaining concern is worktree/control-root wording. Consult artifacts and lifecycle state belong in the control root, while actual workflow prose edits belong in the implementation root when implementation runs. Any generated map or parity artifact should be located wherever the final implementation plan says reviewers will find it, and the merge/check path must prove those artifacts are not stranded outside the issue's reviewed work product. `.claude/docs/llm-context.md`

Net recommendation: synthesize Claude's concrete staged execution plan, keep Codex's synthesis-first and no-overcommit constraints, make full matched-string freeze capture explicit, and avoid mandating batch commits as part of the prose-polish contract.

## Addendum Log

- Codex independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, configured grounding docs, and live code/test surfaces; peer implementation file intentionally not read.
- Codex implementation rebuttal written against Claude's independent implementation position, with Claude's rebuttal addendum intentionally not read.
