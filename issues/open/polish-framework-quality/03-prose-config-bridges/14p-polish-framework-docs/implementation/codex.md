# Position

Codex's independent implementation position is: do not execute doc edits from the current `implementation/plan.md` scaffold. Use this I-draft pass to synthesize a concrete execution plan from the completed planning decision, then run the docs polish in a preservation-first order.

The implementation plan should treat live measurements as inputs, not inherited prose constants: this pass measured 29 files under `.claude/docs/`, with `quality-standards.md` exempt by the planning decision, a 511-line `reference-index.md`, and a 169-line `llm-context.md`. The existing implementation scaffold's older count wording should not be copied into the execution contract.

The core execution invariant is behavior preservation before prose improvement. `issues/config.yaml` binds `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, and `.claude/docs/framework-overview.md` as grounding entry points, so implementation must treat those paths as rename-frozen while polishing their prose. `issues/config.yaml`

The `reference-index.md` table is polishable only inside the prose cells: the drift auditor selects backticked path-cell rows, extracts the first cell as the normalized path, and stores the raw row, so table row shape and path cells are structural while Purpose and Related Docs wording can be edited carefully. `issues/.scripts/audit-reference-index-drift.ts`

`canonical-data-sources.md` needs the same structural freeze even though it lives inside the docs scope: the design composition fixture asserts that the `county-grouped-cities` row documents the `default` and `<service-slug>` variants, so table formatting around that contract is verifier-coupled. `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`

`llm-context.md` should be edited last and minimally because it is compact agent context, holds the Issue Lifecycle Vocabulary, and carries the canonical spawn-lane wording used by agents during issue work. `.claude/docs/llm-context.md`

# Recommended Direction

Synthesize the implementation plan into four ordered workstreams:

1. Build preservation artifacts before editing: a 28-target shape ledger, a frozen-structure-and-token ledger, live counts, and baseline gate output.
2. Polish docs by shape, not by filename order: austere references first, how-to docs second, teaching/explanation docs last.
3. Run a separate index pass after individual docs settle, keeping the table grammar and path cells byte-stable while normalizing Purpose-cell density.
4. Run `llm-context.md` last with a minimal-diff posture and no vocabulary changes.

Verified stale-fact candidates should be handled as implementation-time checks, not pre-authorized rewrites. The implementation plan should require each correction to name the live source used for verification, the exact doc sentence changed, and a parity note proving the correction preserved the contract. `framework-overview.md` currently contains the candidate `SvelteKit apps` wording in its skill-category example, and `analytics-tracking.md` still contains the 23-versus-22 goal-count divergence named by planning. `.claude/docs/framework-overview.md`; `.claude/docs/analytics-tracking.md`

For generated implementation artifacts, use plain Markdown sidecars or sections in the existing implementation plan only if synthesis calls for them; do not add a new tooling layer. The repo already exposes the relevant verification through existing package scripts: `docs:audit-drift`, `framework:verify`, and `hooks:selftest`. `package.json`

# Risks

The largest risk is accidental contract drift disguised as polish. Some docs are normal prose, but others are machine-adjacent: the reference index feeds drift auditing, `canonical-data-sources.md` feeds verifier fixtures, and the configured grounding docs feed issue-lifecycle behavior. `issues/.scripts/audit-reference-index-drift.ts`; `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`; `issues/config.yaml`

The second risk is letting stale count text become an implementation target. Counts already differ between the scaffold, the planning brief, and the live tree measured in this pass, so counts should be remeasured in the implementation plan and treated as verification metadata, not stable user-facing facts.

The third risk is over-trimming teaching docs. `framework-overview.md` intentionally uses long-form explanation and diagrams; the polish should improve clarity while preserving that teaching register. `.claude/docs/framework-overview.md`

The fourth risk is cross-leaf bleed. Spawn-lane deduplication, batched-delivery token figures, and larger doc consistency cleanup are explicitly deferred outside this leaf, so this implementation should align duplicated wording where required but not collapse ownership across leaves.

# Simpler Alternative

The simplest safe alternative is a narrow implementation plan that only prepares the preservation ledger, fixes verified stale-fact candidates, normalizes the reference index, and leaves broader prose polish for a later pass. I do not recommend that as the primary path because the planning decision already authorizes shape-batched Part II polish across the docs scope, but it is the right fallback if the frozen-ledger baseline shows too many contract-coupled sentences to edit confidently. `.claude/docs/quality-standards.md`

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis before any docs edits; do not execute from the current scaffold.
- [ ] Recompute live inventory: `.claude/docs/` file count, target count excluding `quality-standards.md`, line counts for `reference-index.md` and `llm-context.md`, and the 28-row shape ledger.
- [ ] Build the frozen-structure-and-token ledger before editing; include config-bound paths, reference-index row grammar, `canonical-data-sources.md` verifier-coupled rows, `llm-context.md` vocabulary, spawn-lane wording, commands, HALT codes, schema keys, and examples matched by tests.
- [ ] Run baseline gates before editing: `bun run docs:audit-drift`, `bun run framework:verify`, and the smallest relevant hook/prose tests the implementation plan names.
- [ ] Polish reference docs first against Part II: remove ambiguity, expiring words, and shape mixing without changing facts or contracts.
- [ ] Polish how-to docs second: make actions sequence-first and keep explanatory digressions out of procedural sections.
- [ ] Polish teaching/explanation docs last: preserve diagrams and teaching voice, especially in `framework-overview.md`.
- [ ] Verify each stale-fact candidate against the live source before changing text; record shipped fixes and deferred items separately.
- [ ] Normalize `reference-index.md` Purpose cells to the one-to-three-sentence rule while preserving path cells and table row grammar.
- [ ] Edit `llm-context.md` last; do not change Issue Lifecycle Vocabulary or canonical spawn-lane semantics.
- [ ] Produce a parity note per changed file that states what changed, what was intentionally preserved, and which contract-sensitive text remained byte-identical.
- [ ] Run final gates: `bun run docs:audit-drift`, `bun run framework:verify`, and any targeted tests named by changed machine-adjacent surfaces.
- [ ] Record deferred findings without implementing them in this leaf: leaf-18 spawn-lane deduplication, leaf-13 batched-delivery token figures, index Agents-section fill, and any rename requiring operator approval.

## Rebuttal Addendum

Claude's implementation position is mostly additive to mine, and I would adopt three refinements during synthesis.

First, Claude is right to make gate cadence mechanical instead of leaving it as "run the gates." `docs:audit-drift` already includes `--self-test`, and `framework:verify` already includes `docs:audit-drift`, canonical section coherence, canonical data sources, and the prose-matching hook lane through `hooks:verify`, so the synthesized plan should name the exact package scripts instead of inventing extra flag variants. `package.json`

Second, I accept Claude's batch-level `framework:verify` cadence with targeted gates on parser-coupled edits. It preserves my baseline-first requirement while avoiding twenty-eight full composite runs. The condition is that parser-coupled surfaces still get immediate targeted proof: `reference-index.md` after the index pass via `bun run docs:audit-drift`, and `canonical-data-sources.md` through the framework verifier lane that exercises the coherence fixture and canonical data-source fixture. `issues/.scripts/audit-reference-index-drift.ts`; `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`; `package.json`

Third, Claude's single `implementation/parity-notes.md` proposal fits the series precedent better than leaving note placement implicit. Prior leaves already use a single implementation parity artifact, including `implementation/parity-notes.md` in sibling polish leaves, so synthesis should use one review surface with one section per changed doc rather than scattered notes. That file can carry the frozen ledger, classification table, stale-fact verdicts, and per-file parity sections without adding anything under `.claude/docs/`.

The one point I would tighten is Claude's inherited-red handling. A Step-0 red baseline is useful evidence, but this leaf's planning acceptance says all gates green; the implementation plan should stop and escalate a red baseline instead of proceeding on a softer "no new red" standard. The only exception would need explicit operator approval in synthesis because otherwise the issue's done condition quietly changes from "all gates green" to "not worse than before."

I also want synthesis to keep live counts procedural. Claude did not dispute the stale count problem, but any implementation plan should remeasure `.claude/docs/`, `reference-index.md`, and `llm-context.md` at execution start and store the measured inventory in the parity artifact. The current live tree is 29 docs, a 511-line reference index, and a 169-line quick-reference file, while the implementation scaffold still carries older inherited count wording. `.claude/docs/reference-index.md`; `.claude/docs/llm-context.md`

Net: adopt Claude's exact script naming, batch cadence, and single parity artifact; preserve Codex's stricter gate-green closeout, procedural inventory counts, and verification-gated stale-fact lane.

## Addendum Log

- Scaffold created at series materialization; no consultant pass had run yet.
- Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, configured grounding, and live codebase context only; peer implementation file was not read.
- Codex rebuttal written against Claude's independent implementation position only; Claude's rebuttal addendum was not read.
