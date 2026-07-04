# Position

Codex recommends approving the planning brief's direction with one tightening: implementation should treat this as a documentation-preservation pass first and a prose-quality pass second. The brief correctly keeps `.claude/docs/**` as the only owned surface, excludes `.claude/docs/quality-standards.md` from rewrite pressure, and makes Part II document shape the review lens for every changed doc. `.claude/docs/quality-standards.md`

The implementation plan should require a per-file classification ledger before edits begin: each doc should be labeled tutorial, how-to, reference, explanation, or context file, with `quality-standards.md` marked as exempt source authority. The live docs set contains 29 files under `.claude/docs/`, which matches the brief's 28 polish targets plus the exempt quality standard. `.claude/docs/reference-index.md`

The most important invariant is byte preservation for machine-adjacent or contract-bearing text. The reference index is not just reader prose: the drift auditor parses table rows whose first cell starts with a backticked path, and uses the first cell as the normalized indexed path. `issues/.scripts/audit-reference-index-drift.ts`

The second invariant is token economy for always-loaded context. `llm-context.md` is a compact agent-facing framework context with issue lifecycle vocabulary and canonical spawn-lane wording, so it should be tightened only where wording can be improved without expanding the quick-reference role. `.claude/docs/llm-context.md`

The third invariant is voice preservation. `framework-overview.md` is a teaching/explanation surface with diagrams and beginner-facing narrative, so it should be polished in that register instead of forced into the austere style expected of references. `.claude/docs/framework-overview.md`

# Recommended Direction

Proceed with the current leaf as planned, but make the eventual implementation plan explicit about four lanes:

1. Build a doc inventory and frozen-token ledger.
2. Classify every non-exempt doc by Diataxis shape and context-file role where applicable.
3. Polish within each document's shape while preserving facts, paths, schema keys, command names, halt codes, and any text matched by tests or scripts.
4. Verify with docs/index gates plus a changed-file parity note for every edited document.

The reference-index pass should normalize row density without changing the table schema. The target should be concise, factual `Purpose` cells that retain every contract-bearing detail and keep `Related Docs` as lookup links, because the drift auditor depends on row path parsing and the index itself is the configured grounding lookup surface. `.claude/docs/reference-index.md`; `issues/.scripts/audit-reference-index-drift.ts`

The implementation should not try to solve cross-leaf duplication. The planning brief already defers the triplicated canonical-spawn-lane wording to leaf 18, and the docs themselves carry that concept as a current framework contract rather than obvious dead prose. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`

# Risks

- Over-polishing reference rows can silently delete contract detail. Treat row shortening as safe only when the removed words are redundant with another retained sentence or a linked source.
- Applying one voice across all docs would violate the brief. Teaching/explanation docs need flow and diagrams; reference docs need neutral lookup density. `.claude/docs/quality-standards.md`
- `llm-context.md` can get worse if it grows. Its role is compact operational memory, so additions need a stronger burden of proof than edits in longer teaching docs. `.claude/docs/llm-context.md`
- Index edits can break maintenance tooling even when Markdown still renders. The parser's row rule is simple, so implementation must preserve backticked path cells and the three-column table shape. `issues/.scripts/audit-reference-index-drift.ts`
- A deletion or merge decision is too risky for this leaf unless zero-reference evidence is produced first. The brief should keep deletion as an evidence-gated decision, not a polish default.

# Simpler Alternative

The simpler alternative is a narrow index-only polish: normalize `.claude/docs/reference-index.md` row density, verify paths, and leave the other docs untouched. That would reduce risk, but it would miss the user's stated intent to bring the whole docs set up to Part II quality while preserving teaching voice and contracts.

# Checklist

- [ ] Preserve the current planning scope: `.claude/docs/**` only, with `.claude/docs/quality-standards.md` treated as the standard source rather than a rewrite target.
- [ ] Inventory all `.claude/docs/` files before editing and record the 28 polish targets plus the exempt quality standard.
- [ ] Classify each polish target by document shape: tutorial, how-to, reference, explanation, or context file.
- [ ] Build a frozen-token ledger before prose edits: paths, commands, schema keys, halt codes, table headers, index path cells, examples that tests match, and canonical vocabulary.
- [ ] For `.claude/docs/reference-index.md`, preserve the `Path | Purpose | Related Docs` table schema and every backticked first-cell path.
- [ ] For `.claude/docs/reference-index.md`, normalize `Purpose` cells toward concise factual summaries without dropping contract-bearing details.
- [ ] For `.claude/docs/llm-context.md`, keep the quick-reference role and avoid expanding durable context beyond what agents cannot infer from code.
- [ ] For teaching/explanation docs such as `.claude/docs/framework-overview.md`, preserve diagrams and beginner-facing voice while removing ambiguity and stale phrasing.
- [ ] For reference docs, prefer austere lookup prose, stable terms, and explicit cross-links over embedded teaching digressions.
- [ ] For every changed file, write a parity note explaining why the edit preserves observable behavior and documented contracts.
- [ ] Verify every index `Path` exists or record evidence for any intentional absence.
- [ ] Run `bun run docs:audit-drift`.
- [ ] Run `bun run framework:verify` unless the implementation plan explicitly narrows verification with a justified lower-cost gate.
- [ ] Keep cross-leaf canonical-spawn-lane dedup out of this leaf except for recording findings for leaf 18.

## Rebuttal Addendum

Codex accepts Claude's main refinement: the implementation plan should name hidden machine-coupled doc structures, not only the obvious `reference-index.md` table. The peer's `canonical-data-sources.md` example is valid because the canonical-section coherence verifier regexes that doc for the `county-grouped-cities` row and required variants, so a table cleanup there can break a framework gate even though it looks like ordinary reference prose. `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`; `.claude/docs/canonical-data-sources.md`

This strengthens, rather than replaces, the Codex position. My original "frozen-token ledger" should be expanded into a "frozen-structure and frozen-token ledger": preserve parsed table shapes, parsed path cells, config-bound file paths, vocabulary anchors, and any prose matched by tests or verifier scripts before doing Part II polish. The reference-index auditor still confirms the narrow index rule: it parses rows that start with `| \`` and extracts the first cell path, while `Purpose` and `Related Docs` remain prose-polishable as long as the three-column row structure and path cell stay intact. `issues/.scripts/audit-reference-index-drift.ts`; `.claude/docs/reference-index.md`

Codex does not adopt every proposed stale-fact fix as an implementation-plan requirement yet. Claude's list is useful, but several items require live-source confirmation at implementation time before changing words, especially count mismatches and cross-leaf token-budget numbers. The synthesis should therefore include a stale-fact verification lane, not bake each candidate correction in as pre-approved content. This preserves the brief's "same facts and contracts" constraint and avoids converting an unverified documentation suspicion into a new contract change. `.claude/docs/quality-standards.md`

Codex also keeps the `llm-context.md` posture stricter than Claude's optional trim framing. The file is under the always-loaded context budget and carries issue-lifecycle vocabulary plus canonical spawn-lane wording; trimming duplicated inventory may be worth recording as a deferred option, but the planning decision should not authorize shrinking it unless implementation proves the removed text is not needed for zero-lookup agent operation. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`

Recommended synthesis adjustment: approve the full docs polish, but require Workstream A to produce a machine-coupling ledger before edits. That ledger should include at minimum the reference-index row grammar, config-grounded docs paths, `canonical-data-sources.md` verifier-matched table rows, `llm-context.md` vocabulary, and contract-bearing examples matched by tests. Then the rest of the plan can proceed in the original shape-batched order with Claude's useful evidence folded in as implementation-time checks, not as a license for unverified semantic rewrites.

## Addendum Log

- Codex independent planning position written from `planning/plan.md` and grounded live repo/docs context; peer consultant file not read.
- Codex rebuttal addendum written against Claude's independent planning position only; Claude rebuttal addendum was not read.
